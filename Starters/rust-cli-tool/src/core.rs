//! Pure logic: no printing, no process exit. Everything here is unit-testable.

use std::collections::HashMap;
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};

use rayon::prelude::*;
use serde::Serialize;
use walkdir::WalkDir;

use crate::config::Config;
use crate::error::DupesError;

const PREFIX_BYTES: usize = 16 * 1024;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct DuplicateGroup {
    pub size: u64,
    pub hash: String,
    pub paths: Vec<PathBuf>,
}

#[derive(Debug, Default, Serialize)]
pub struct Report {
    pub files_scanned: u64,
    pub bytes_scanned: u64,
    pub groups: Vec<DuplicateGroup>,
    /// Bytes you would free by keeping one file per group.
    pub wasted_bytes: u64,
    /// Files that could not be read (permissions, vanished). Reported, not fatal.
    pub skipped: Vec<String>,
}

/// Progress callback so the binary can drive a progress bar without the core knowing about terminals.
pub trait Progress: Sync {
    fn files_found(&self, _n: u64) {}
    fn hashed(&self, _n: u64) {}
}

pub struct NoProgress;
impl Progress for NoProgress {}

pub fn find_duplicates(roots: &[PathBuf], cfg: &Config, progress: &dyn Progress) -> Result<Report, DupesError> {
    for r in roots {
        if !r.exists() {
            return Err(DupesError::MissingPath(r.clone()));
        }
    }
    let mut report = Report::default();

    // 1. Walk and group by size (cheap: metadata only).
    let mut by_size: HashMap<u64, Vec<PathBuf>> = HashMap::new();
    for root in roots {
        let walker = WalkDir::new(root)
            .follow_links(cfg.follow_links)
            .into_iter()
            .filter_entry(|e| !(e.file_type().is_dir() && cfg.skip_dirs.iter().any(|s| e.file_name() == s.as_str())));
        for entry in walker {
            let entry = match entry {
                Ok(e) => e,
                Err(e) => {
                    report.skipped.push(e.to_string());
                    continue;
                }
            };
            if !entry.file_type().is_file() {
                continue;
            }
            let len = match entry.metadata() {
                Ok(m) => m.len(),
                Err(e) => {
                    report.skipped.push(e.to_string());
                    continue;
                }
            };
            report.files_scanned += 1;
            report.bytes_scanned += len;
            if report.files_scanned % 1000 == 0 {
                progress.files_found(report.files_scanned);
            }
            if len >= cfg.min_size {
                by_size.entry(len).or_default().push(entry.into_path());
            }
        }
    }

    // 2. For same-size candidates: prefix hash, then full hash, in parallel.
    let candidates: Vec<(u64, Vec<PathBuf>)> = by_size.into_iter().filter(|(_, v)| v.len() > 1).collect();
    let results: Vec<(Vec<DuplicateGroup>, Vec<String>)> = candidates
        .into_par_iter()
        .map(|(size, paths)| {
            let mut skipped = Vec::new();
            let by_prefix = group_by(&paths, |p| hash_file(p, Some(PREFIX_BYTES)), &mut skipped);
            let mut groups = Vec::new();
            for same_prefix in by_prefix.into_values().filter(|v| v.len() > 1) {
                let full = if size as usize <= PREFIX_BYTES {
                    // The prefix hash already covered the whole file.
                    let h = hash_file(&same_prefix[0], Some(PREFIX_BYTES)).unwrap_or_default();
                    HashMap::from([(h, same_prefix)])
                } else {
                    group_by(&same_prefix, |p| hash_file(p, None), &mut skipped)
                };
                for (hash, mut paths) in full.into_iter().filter(|(_, v)| v.len() > 1) {
                    paths.sort();
                    groups.push(DuplicateGroup { size, hash, paths });
                }
            }
            progress.hashed(paths.len() as u64);
            (groups, skipped)
        })
        .collect();

    for (groups, skipped) in results {
        report.groups.extend(groups);
        report.skipped.extend(skipped);
    }
    // Deterministic output: biggest waste first, then by first path.
    report.groups.sort_by(|a, b| {
        let wa = a.size * (a.paths.len() as u64 - 1);
        let wb = b.size * (b.paths.len() as u64 - 1);
        wb.cmp(&wa).then_with(|| a.paths[0].cmp(&b.paths[0]))
    });
    report.wasted_bytes = report.groups.iter().map(|g| g.size * (g.paths.len() as u64 - 1)).sum();
    Ok(report)
}

fn group_by(
    paths: &[PathBuf],
    key: impl Fn(&Path) -> Result<String, DupesError>,
    skipped: &mut Vec<String>,
) -> HashMap<String, Vec<PathBuf>> {
    let mut map: HashMap<String, Vec<PathBuf>> = HashMap::new();
    for p in paths {
        match key(p) {
            Ok(k) => map.entry(k).or_default().push(p.clone()),
            Err(e) => skipped.push(e.to_string()),
        }
    }
    map
}

/// BLAKE3 of the first `limit` bytes (or the whole file when `limit` is None), as hex.
fn hash_file(path: &Path, limit: Option<usize>) -> Result<String, DupesError> {
    let read_err = |source| DupesError::Read { path: path.to_path_buf(), source };
    let file = File::open(path).map_err(read_err)?;
    let mut hasher = blake3::Hasher::new();
    match limit {
        Some(n) => {
            let mut buf = Vec::with_capacity(n);
            file.take(n as u64).read_to_end(&mut buf).map_err(read_err)?;
            hasher.update(&buf);
        }
        None => {
            // update_reader streams with an internal buffer (blake3 "std" feature, on by default).
            hasher.update_reader(file).map_err(read_err)?;
        }
    }
    Ok(hasher.finalize().to_hex().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn write(dir: &Path, name: &str, content: &[u8]) -> PathBuf {
        let p = dir.join(name);
        fs::write(&p, content).unwrap();
        p
    }

    #[test]
    fn finds_identical_files_only() {
        let dir = tempfile::tempdir().unwrap();
        write(dir.path(), "a.txt", b"hello world");
        write(dir.path(), "b.txt", b"hello world");
        write(dir.path(), "c.txt", b"hello WORLD"); // same size, different content
        write(dir.path(), "d.txt", b"unique");

        let report = find_duplicates(&[dir.path().to_path_buf()], &Config::default(), &NoProgress).unwrap();
        assert_eq!(report.files_scanned, 4);
        assert_eq!(report.groups.len(), 1);
        assert_eq!(report.groups[0].paths.len(), 2);
        assert_eq!(report.wasted_bytes, 11);
    }

    #[test]
    fn large_files_that_differ_after_the_prefix_are_not_duplicates() {
        let dir = tempfile::tempdir().unwrap();
        let mut a = vec![0u8; PREFIX_BYTES + 10];
        let b = a.clone();
        a[PREFIX_BYTES + 5] = 1;
        write(dir.path(), "a.bin", &a);
        write(dir.path(), "b.bin", &b);
        let report = find_duplicates(&[dir.path().to_path_buf()], &Config::default(), &NoProgress).unwrap();
        assert!(report.groups.is_empty());
    }

    #[test]
    fn skips_configured_dirs_and_small_files() {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir(dir.path().join("node_modules")).unwrap();
        write(&dir.path().join("node_modules"), "x.js", b"same");
        write(dir.path(), "y.js", b"same");
        let report = find_duplicates(&[dir.path().to_path_buf()], &Config::default(), &NoProgress).unwrap();
        assert!(report.groups.is_empty());

        let cfg = Config { min_size: 100, skip_dirs: vec![], ..Config::default() };
        let report = find_duplicates(&[dir.path().to_path_buf()], &cfg, &NoProgress).unwrap();
        assert!(report.groups.is_empty());
    }

    #[test]
    fn missing_root_is_an_error() {
        let err = find_duplicates(&[PathBuf::from("definitely/not/here")], &Config::default(), &NoProgress).unwrap_err();
        assert!(matches!(err, DupesError::MissingPath(_)));
    }
}

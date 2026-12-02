use std::path::{Path, PathBuf};

use serde::Deserialize;

use crate::error::DupesError;

/// Settings from `config.toml`. Precedence: defaults < file < env < flags (the binary applies flags).
#[derive(Debug, Clone, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Config {
    /// Ignore files smaller than this many bytes.
    pub min_size: u64,
    /// Directory names to skip anywhere in the tree.
    pub skip_dirs: Vec<String>,
    /// Follow symbolic links (off by default: avoids loops and double counting).
    pub follow_links: bool,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            min_size: 1,
            skip_dirs: vec![".git".into(), "node_modules".into(), "target".into()],
            follow_links: false,
        }
    }
}

/// `%APPDATA%\Example\dupes\config\config.toml`, `~/Library/Application Support/com.Example.dupes/config.toml`,
/// or `~/.config/dupes/config.toml`.
#[must_use]
pub fn default_path() -> Option<PathBuf> {
    directories::ProjectDirs::from("com", "Example", "dupes").map(|d| d.config_dir().join("config.toml"))
}

/// Missing file = defaults. Malformed file = error (don't silently ignore a user's config).
pub fn load(path: Option<&Path>) -> Result<Config, DupesError> {
    let Some(path) = path.map(Path::to_path_buf).or_else(default_path) else {
        return Ok(Config::default());
    };
    match std::fs::read_to_string(&path) {
        Ok(text) => toml::from_str(&text).map_err(|e| DupesError::Config { path, message: e.to_string() }),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Config::default()),
        Err(source) => Err(DupesError::Read { path, source }),
    }
}

/// Parses "10MiB", "64KiB", "1GiB", "1500", "2MB" (decimal) into bytes.
pub fn parse_size(text: &str) -> Result<u64, DupesError> {
    let t = text.trim();
    let split = t.find(|c: char| !c.is_ascii_digit()).unwrap_or(t.len());
    let (num, unit) = t.split_at(split);
    let n: u64 = num.parse().map_err(|_| DupesError::BadSize(text.into()))?;
    let mult: u64 = match unit.trim().to_ascii_lowercase().as_str() {
        "" | "b" => 1,
        "kib" => 1 << 10,
        "mib" => 1 << 20,
        "gib" => 1 << 30,
        "kb" => 1_000,
        "mb" => 1_000_000,
        "gb" => 1_000_000_000,
        _ => return Err(DupesError::BadSize(text.into())),
    };
    n.checked_mul(mult).ok_or_else(|| DupesError::BadSize(text.into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sizes() {
        assert_eq!(parse_size("1500").unwrap(), 1500);
        assert_eq!(parse_size("64KiB").unwrap(), 65_536);
        assert_eq!(parse_size("2MB").unwrap(), 2_000_000);
        assert!(parse_size("ten").is_err());
        assert!(parse_size("5PB").is_err());
    }

    #[test]
    fn toml_rejects_unknown_keys() {
        let err = toml::from_str::<Config>("min_sise = 10").unwrap_err();
        assert!(err.to_string().contains("min_sise"));
    }
}

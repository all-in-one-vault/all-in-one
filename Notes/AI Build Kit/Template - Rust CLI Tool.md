---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, rust, cli, clap, cargo, anyhow, serde, rayon, github-actions]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Skeleton for a fast, single-binary command-line tool in Rust (edition 2024, Rust 1.100): clap 4.6 derive with subcommands and shell completions, a pure library core with typed errors (thiserror) and an anyhow-based binary, TOML config via directories, --json output, exit codes, rayon parallelism, unit + assert_cmd integration tests, clippy/fmt lints, release profile, cross-platform CI and release builds, and CLAUDE.md — versions checked on crates.io, code NOT compiled (no Rust toolchain on the build machine)."
use-when: ["starting a new command-line tool that should ship as one fast binary for Windows, macOS and Linux", "an AI needs a fixed Rust CLI layout before writing commands", "choosing between Rust, Go, .NET and Python for a CLI", "adding JSON output, config files, exit codes, completions and tests to a Rust CLI", "setting up CI and release builds for a Rust binary"]
stack: [rust, cargo, clap, anyhow, thiserror, serde, toml, rayon, walkdir, blake3, assert_cmd, github-actions]
level: intermediate
---

# Template - Rust CLI Tool

> [!summary] TL;DR
> - **Versions (crates.io and the Rust stable channel, 2026-12-01):** Rust **1.100.1** (stable 2026-11-25), edition **2024**; `clap` `4.6.10` (MSRV 1.85), `clap_complete` `4.6.12`, `anyhow` `1.0.105`, `thiserror` `2.0.21`, `serde` `1.0.229`, `serde_json` `1.0.154`, `toml` `1.2.3` (TOML 1.1 spec, MSRV 1.85), `directories` `6.0.0`, `walkdir` `2.5.1`, `rayon` `1.12.0`, `blake3` `1.8.9`, `indicatif` `0.18.6`; dev: `assert_cmd` `2.2.2`, `predicates` `3.1.4`, `tempfile` `3.27.0`.
> - **Build status: NOT compiled.** No Rust toolchain was installed on the machine that wrote this note (2026-12-01). The code follows each crate's documented API, but treat it as **"Not run — check before use"**: run `cargo clippy --all-targets -- -D warnings` and `cargo test` first and fix what the compiler says. API points most likely to need a touch are marked **unverified** inline.
> - **Fixed rules:** library crate (`src/lib.rs`) holds all logic and returns typed errors; binary (`src/main.rs`) only parses args, prints and maps errors to exit codes; results to **stdout**, progress and errors to **stderr**; `--json` on every command that prints data; exit codes 0 ok / 1 runtime error / 2 usage error (clap's default).
> - **Example tool:** `dupes` — finds duplicate files (group by size → hash first 16 KiB → full BLAKE3 hash), in parallel, with JSON output. Swap the core for your own logic; keep the shape.
> - Siblings: [[Template - Python CLI Package]], [[Template - .NET CLI Tool]]; language background: [[Rust for App Developers]]; CLI UX rules: [[CLI Tools Build Guide]].

## Use this note when
- The tool should be one small, fast executable with no runtime to install, on Windows, macOS and Linux.
- An AI agent is about to write a Rust CLI: give it this tree, the CLAUDE.md and the rules so it doesn't `unwrap()` everywhere, print errors to stdout or put logic in `main.rs`.
- Read instead: Python users who already have `uv` → [[Template - Python CLI Package]]; Windows-only tool with .NET libraries → [[Template - .NET CLI Tool]]; Go → [[Go for Tools and CLIs]]; a GUI → [[Template - Tauri 2 Desktop App]].

## Decision guide

| If… | Pick | Why |
|---|---|---|
| Performance-sensitive file/data work, one binary, cross-platform | **Rust (this template)** | Fast, small static-ish binaries, strong types, great CLI crates |
| Simpler concurrency, fast compile, network tools | Go | Faster builds, simpler language |
| Team is C#, needs Windows APIs | .NET CLI with Native AOT | Reuse code; AOT trims startup |
| Glue scripts, data science, quick iteration | Python + `uvx` | Fastest to write; users need Python/uv |
| Plugins in a scripting language | Rust core + Lua/Rhai, or Python | — |

### Crate choices

| Need | Crate | Alternative |
|---|---|---|
| Argument parsing | `clap` derive | `argh`, `lexopt` (tiny), `pico-args` |
| Binary error handling | `anyhow` (context chains) | `color-eyre` (pretty reports) |
| Library error types | `thiserror` | Hand-written `enum` + `impl Error` |
| Config | `serde` + `toml` + `directories` | `figment`, `config` |
| Parallelism | `rayon` | `std::thread::scope` |
| Progress bars | `indicatif` (to stderr, hidden when not a TTY) | — |
| Logging | `tracing` + `tracing-subscriber` (0.1.44 / 0.3.23) | `log` + `env_logger` |
| Async (network-heavy tools) | `tokio` + `reqwest` | Stay sync when possible |
| Testing the binary | `assert_cmd` + `predicates` + `tempfile` | `trycmd` (snapshot CLI tests) |

## File tree

```text
dupes/
├── Cargo.toml
├── Cargo.lock                 # commit it for binaries
├── rust-toolchain.toml
├── README.md
├── LICENSE-MIT / LICENSE-APACHE
├── CLAUDE.md
├── src/
│   ├── main.rs                # CLI: parse, run, print, exit codes
│   ├── cli.rs                 # clap definitions
│   ├── lib.rs                 # pub mod core; pub mod config; pub mod error;
│   ├── core.rs                # pure logic: scan + group duplicates
│   ├── config.rs              # TOML config with defaults
│   └── error.rs               # thiserror enum for the library
├── tests/
│   └── cli.rs                 # assert_cmd integration tests
└── .github/workflows/
    ├── ci.yml
    └── release.yml
```

## Create, run, test, build

```bash
cargo new dupes && cd dupes          # edition 2024 by default on current Cargo
cargo add clap --features derive
cargo add clap_complete anyhow thiserror serde --features serde/derive
cargo add serde_json toml directories walkdir rayon blake3 indicatif
cargo add --dev assert_cmd predicates tempfile

cargo fmt
cargo clippy --all-targets -- -D warnings
cargo test
cargo run -- scan . --min-size 1MiB
cargo run -- scan . --json | jq '.groups | length'
cargo build --release                # target/release/dupes(.exe)
cargo install --path .               # puts it on PATH from source
```

## Files

### Cargo.toml

```toml
[package]
name = "dupes"
version = "0.1.0"
edition = "2024"
rust-version = "1.85"
description = "Find duplicate files fast"
license = "MIT OR Apache-2.0"
repository = "https://github.com/YOUR_ORG/dupes"
readme = "README.md"
keywords = ["duplicates", "files", "cli"]
categories = ["command-line-utilities", "filesystem"]

[dependencies]
anyhow = "1.0.105"
blake3 = "1.8.9"
clap = { version = "4.6.10", features = ["derive"] }
clap_complete = "4.6.12"
directories = "6.0.0"
indicatif = "0.18.6"
rayon = "1.12.0"
serde = { version = "1.0.229", features = ["derive"] }
serde_json = "1.0.154"
thiserror = "2.0.21"
toml = "1.2.3"
walkdir = "2.5.1"

[dev-dependencies]
assert_cmd = "2.2.2"
predicates = "3.1.4"
tempfile = "3.27.0"

[profile.release]
lto = "thin"
codegen-units = 1
strip = true
panic = "abort"          # smaller binary; a CLI doesn't need unwinding

[lints.rust]
unsafe_code = "forbid"

[lints.clippy]
unwrap_used = "warn"
expect_used = "warn"
pedantic = { level = "warn", priority = -1 }
module_name_repetitions = "allow"
```

`rust-version = "1.85"` matches the highest MSRV among dependencies (clap, toml) and edition 2024's minimum. Raise it only when you use a newer language feature.

### rust-toolchain.toml

```toml
[toolchain]
channel = "1.100"
components = ["clippy", "rustfmt"]
```

Pinning the minor keeps CI and local builds identical; bump it on purpose every few releases.

### src/error.rs

```rust
use std::path::PathBuf;

/// Errors the library can return. The binary adds context with anyhow.
#[derive(Debug, thiserror::Error)]
pub enum DupesError {
    #[error("path does not exist: {0}")]
    MissingPath(PathBuf),

    #[error("could not read {path}")]
    Read {
        path: PathBuf,
        #[source]
        source: std::io::Error,
    },

    #[error("invalid config file {path}: {message}")]
    Config { path: PathBuf, message: String },

    #[error("invalid size '{0}' (examples: 512, 64KiB, 10MiB, 1GiB)")]
    BadSize(String),
}
```

### src/config.rs

```rust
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
```

`unwrap()` is fine in tests; the clippy `unwrap_used` lint is set to `warn`, and `cargo clippy --all-targets` will warn in test code too — allow it there with `#[allow(clippy::unwrap_used)]` on the test module if you keep `-D warnings` (**unverified** whether your clippy version applies it to `#[cfg(test)]` by default; some versions have `allow-unwrap-in-tests` in `clippy.toml`).

### src/core.rs

```rust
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
```

### src/lib.rs

```rust
//! dupes: find duplicate files. The binary in main.rs is a thin wrapper around this library.
pub mod config;
pub mod core;
pub mod error;
```

### src/cli.rs

```rust
use std::path::PathBuf;

use clap::{Args, Parser, Subcommand, ValueEnum};

#[derive(Debug, Parser)]
#[command(name = "dupes", version, about = "Find duplicate files fast", propagate_version = true)]
pub struct Cli {
    #[command(subcommand)]
    pub command: Command,

    /// Config file (default: the platform config directory)
    #[arg(long, global = true, env = "DUPES_CONFIG")]
    pub config: Option<PathBuf>,

    /// Print machine-readable JSON to stdout
    #[arg(long, global = true)]
    pub json: bool,

    /// Colour output
    #[arg(long, global = true, value_enum, default_value_t = ColorChoice::Auto)]
    pub color: ColorChoice,

    /// Hide progress output
    #[arg(short, long, global = true)]
    pub quiet: bool,
}

#[derive(Debug, Subcommand)]
pub enum Command {
    /// Scan folders and report duplicate files
    Scan(ScanArgs),
    /// Print a shell completion script to stdout
    Completions {
        #[arg(value_enum)]
        shell: clap_complete::Shell,
    },
}

#[derive(Debug, Args)]
pub struct ScanArgs {
    /// Folders to scan
    #[arg(required = true)]
    pub paths: Vec<PathBuf>,

    /// Ignore files smaller than this (e.g. 512, 64KiB, 10MiB)
    #[arg(long, env = "DUPES_MIN_SIZE")]
    pub min_size: Option<String>,

    /// Follow symbolic links
    #[arg(long)]
    pub follow_links: bool,

    /// Exit with code 3 when duplicates are found (for scripts and CI)
    #[arg(long)]
    pub fail_on_duplicates: bool,
}

#[derive(Debug, Clone, Copy, ValueEnum)]
pub enum ColorChoice {
    Auto,
    Always,
    Never,
}
```

`env = "…"` needs clap's `env` feature: add `features = ["derive", "env"]` to the clap dependency, or drop the `env` attributes (**unverified** — the compiler will tell you; this is the most likely first build error).

### src/main.rs

```rust
mod cli;

use std::io::{self, IsTerminal, Write};
use std::process::ExitCode;

use anyhow::Context;
use clap::{CommandFactory, Parser};
use dupes::config::{self, parse_size};
use dupes::core::{self, Progress, Report};
use indicatif::{ProgressBar, ProgressStyle};

use crate::cli::{Cli, ColorChoice, Command};

/// Exit codes: 0 ok, 1 runtime error, 2 usage error (clap), 3 duplicates found with --fail-on-duplicates.
fn main() -> ExitCode {
    let cli = Cli::parse(); // prints help/usage errors itself and exits with 2
    match run(&cli) {
        Ok(code) => code,
        Err(err) => {
            // {:#} prints the whole context chain on one line: "scan failed: could not read …: Access is denied"
            eprintln!("error: {err:#}");
            ExitCode::FAILURE
        }
    }
}

fn run(cli: &Cli) -> anyhow::Result<ExitCode> {
    match &cli.command {
        Command::Completions { shell } => {
            clap_complete::generate(*shell, &mut Cli::command(), "dupes", &mut io::stdout());
            Ok(ExitCode::SUCCESS)
        }
        Command::Scan(args) => {
            let mut cfg = config::load(cli.config.as_deref()).context("loading config")?;
            if let Some(s) = &args.min_size {
                cfg.min_size = parse_size(s)?;
            }
            if args.follow_links {
                cfg.follow_links = true;
            }

            let bar = make_spinner(cli.quiet || cli.json);
            let report = core::find_duplicates(&args.paths, &cfg, &bar).context("scan failed")?;
            bar.0.finish_and_clear();

            let mut out = io::stdout().lock();
            if cli.json {
                serde_json::to_writer_pretty(&mut out, &report)?;
                writeln!(out)?;
            } else {
                print_human(&mut out, &report, use_color(cli.color))?;
            }
            for s in &report.skipped {
                eprintln!("warning: skipped {s}");
            }
            Ok(if args.fail_on_duplicates && !report.groups.is_empty() { ExitCode::from(3) } else { ExitCode::SUCCESS })
        }
    }
}

struct Spinner(ProgressBar);

impl Progress for Spinner {
    fn files_found(&self, n: u64) {
        self.0.set_message(format!("{n} files found"));
    }
    fn hashed(&self, n: u64) {
        self.0.inc(n);
    }
}

fn make_spinner(hidden: bool) -> Spinner {
    // indicatif draws to stderr and hides itself when stderr isn't a terminal.
    let bar = if hidden { ProgressBar::hidden() } else { ProgressBar::new_spinner() };
    if let Ok(style) = ProgressStyle::with_template("{spinner} {msg} · {pos} hashed") {
        bar.set_style(style);
    }
    bar.enable_steady_tick(std::time::Duration::from_millis(120));
    Spinner(bar)
}

fn use_color(choice: ColorChoice) -> bool {
    match choice {
        ColorChoice::Always => true,
        ColorChoice::Never => false,
        ColorChoice::Auto => io::stdout().is_terminal() && std::env::var_os("NO_COLOR").is_none(),
    }
}

fn print_human(out: &mut impl Write, r: &Report, color: bool) -> io::Result<()> {
    let (bold, reset) = if color { ("\x1b[1m", "\x1b[0m") } else { ("", "") };
    for g in &r.groups {
        writeln!(out, "{bold}{} × {} bytes{reset}  {}", g.paths.len(), g.size, &g.hash[..12])?;
        for p in &g.paths {
            writeln!(out, "  {}", p.display())?;
        }
    }
    writeln!(
        out,
        "{} duplicate groups · {} files scanned · {:.1} MiB reclaimable",
        r.groups.len(),
        r.files_scanned,
        r.wasted_bytes as f64 / 1_048_576.0
    )
}
```

Notes:
- `ExitCode::from(3)` takes a `u8`; keep custom codes below 126 to avoid clashing with shell conventions.
- `print_human` uses raw ANSI codes to stay dependency-free; Windows 10+ terminals handle them. Use `anstream`/`owo-colors` if you need more.
- `Spinner` implements the library's `Progress` trait, so the core never imports `indicatif`. `ProgressBar` is `Send + Sync`, which the `Progress: Sync` bound needs for rayon (**unverified** for indicatif 0.18 — it was true in 0.17).

### tests/cli.rs

```rust
use std::fs;

use assert_cmd::Command;
use predicates::prelude::*;

fn dupes() -> Command {
    // assert_cmd 2.x: if `cargo_bin` is deprecated in your version, use the `cargo_bin_cmd!("dupes")` macro instead.
    Command::cargo_bin("dupes").expect("binary built")
}

#[test]
fn json_output_lists_groups() {
    let dir = tempfile::tempdir().unwrap();
    fs::write(dir.path().join("a"), "same bytes").unwrap();
    fs::write(dir.path().join("b"), "same bytes").unwrap();

    let out = dupes().args(["scan", "--json"]).arg(dir.path()).assert().success().get_output().stdout.clone();
    let v: serde_json::Value = serde_json::from_slice(&out).unwrap();
    assert_eq!(v["groups"].as_array().unwrap().len(), 1);
    assert_eq!(v["wasted_bytes"], 10);
}

#[test]
fn fail_on_duplicates_sets_exit_code_3() {
    let dir = tempfile::tempdir().unwrap();
    fs::write(dir.path().join("a"), "x1").unwrap();
    fs::write(dir.path().join("b"), "x1").unwrap();
    dupes().args(["scan", "--fail-on-duplicates", "--quiet"]).arg(dir.path()).assert().code(3);
}

#[test]
fn missing_path_is_a_runtime_error_on_stderr() {
    dupes()
        .args(["scan", "no/such/folder"])
        .assert()
        .code(1)
        .stdout(predicate::str::is_empty())
        .stderr(predicate::str::contains("path does not exist"));
}

#[test]
fn bad_flag_is_a_usage_error() {
    dupes().args(["scan", "--nope", "."]).assert().code(2);
}

#[test]
fn completions_print_a_script() {
    dupes().args(["completions", "powershell"]).assert().success().stdout(predicate::str::contains("dupes"));
}
```

`serde_json` is used in tests too, so it must be a normal dependency (it is) — integration tests can use the package's dependencies.

### .github/workflows/ci.yml (not run)

```yaml
name: ci
on: [push, pull_request]
env:
  CARGO_TERM_COLOR: always
jobs:
  test:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
        with: { components: "clippy, rustfmt" }
      - uses: Swatinem/rust-cache@v2
      - run: cargo fmt --all --check
      - run: cargo clippy --all-targets --locked -- -D warnings
      - run: cargo test --locked
  msrv:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@1.85
      - run: cargo check --locked
```

`rust-toolchain.toml` overrides the action's channel in the repo directory; that's intended for the main job. The MSRV job checks `rust-version` stays honest.

### .github/workflows/release.yml (not run)

```yaml
name: release
on:
  push:
    tags: ["v*"]
permissions:
  contents: write
jobs:
  build:
    strategy:
      matrix:
        include:
          - { os: ubuntu-latest, target: x86_64-unknown-linux-musl, ext: "" }
          - { os: ubuntu-24.04-arm, target: aarch64-unknown-linux-musl, ext: "" }
          - { os: windows-latest, target: x86_64-pc-windows-msvc, ext: ".exe" }
          - { os: windows-11-arm, target: aarch64-pc-windows-msvc, ext: ".exe" }
          - { os: macos-latest, target: aarch64-apple-darwin, ext: "" }
          - { os: macos-13, target: x86_64-apple-darwin, ext: "" }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
        with: { targets: "${{ matrix.target }}" }
      - if: contains(matrix.target, 'musl')
        run: sudo apt-get update && sudo apt-get install -y musl-tools
      - run: cargo build --release --locked --target ${{ matrix.target }}
      - shell: bash
        run: |
          mkdir dist
          cp target/${{ matrix.target }}/release/dupes${{ matrix.ext }} dist/dupes-${{ matrix.target }}${{ matrix.ext }}
          cd dist && sha256sum * > dupes-${{ matrix.target }}.sha256 || shasum -a 256 * > dupes-${{ matrix.target }}.sha256
      - uses: softprops/action-gh-release@v2
        with: { files: "dist/*" }
```

Runner labels (`windows-11-arm`, `ubuntu-24.04-arm`, `macos-13`) change over time — check GitHub's runner list (**unverified** 2026-12-01). Alternatives: `cargo-dist` generates release workflows, installers (shell, PowerShell, Homebrew, MSI) and checksums for you; `cross` builds Linux targets in containers. Windows binaries trigger SmartScreen until signed ([[Code Signing and SmartScreen]], [[Template - GitHub Actions Release Pipeline for a Windows App]]).

### CLAUDE.md

```markdown
# dupes — Rust CLI

## Commands
- `cargo fmt` · `cargo clippy --all-targets -- -D warnings` · `cargo test` · `cargo run -- scan . --json`

## Rules
- Logic lives in the library (`src/core.rs`, `src/config.rs`); `main.rs` only parses, prints and maps exit codes.
- Library returns `Result<_, DupesError>` (thiserror). Binary uses anyhow with `.context("…")`. No `unwrap()`/`expect()` outside tests.
- stdout = results only (human or `--json`). stderr = progress, warnings, errors. Never print progress to stdout.
- Exit codes: 0 ok, 1 runtime error, 2 usage error (clap), 3 duplicates found with --fail-on-duplicates.
- Every new command: `--json` output with a stable shape (add fields, never rename), an integration test in tests/cli.rs.
- No `unsafe`. Keep `rust-version` (MSRV) accurate; CI checks it.
- Paths: use `Path`/`PathBuf` and `display()` for printing; never assume UTF-8 file names.
- Dependencies: justify each new crate; prefer std. Commit Cargo.lock.
```

## Long-running commands, Ctrl+C and partial output
- Default Ctrl+C kills the process, which is fine for read-only scans. For tools that write files, install a handler (`ctrlc` crate, or `tokio::signal` in async tools) that sets an `AtomicBool`; check it between work items, finish the current file, print a partial summary, exit with 130.
- Write output files atomically: write to `name.tmp` then `std::fs::rename` ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).
- Long-running JSON output: either print one JSON document at the end, or offer `--jsonl` (one object per line) for streaming consumers.

## How to grow it

| Next step | Add |
|---|---|
| Delete/hard-link duplicates | A `dedupe` subcommand with `--dry-run` default, confirmation prompt (`dialoguer`), and a log of every action |
| Network features | `tokio` + `reqwest` (rustls); keep sync code sync |
| Logging | `tracing` + `tracing-subscriber` with `-v/-vv` mapped to levels, to stderr |
| Man page | `clap_mangen` in a build step |
| Packaging | `cargo-dist` (GitHub Releases, Homebrew, winget via manifests), `cargo install` from crates.io |
| Plugins | Subcommands as external executables (`dupes-foo` on PATH), like git |
| GUI later | Keep the library; add a Tauri front end ([[Template - Tauri 2 Desktop App]]) |

## Worked example 1: a game-asset audit CLI for an indie studio
Replace the duplicate finder with an asset auditor: walk `assets/`, flag textures over a size budget, duplicated audio files (the BLAKE3 grouping above, unchanged), and files not referenced by any scene (parse Godot `.tscn`/Unity `.meta` GUIDs). `--json` feeds a CI job that fails the build with exit code 3 when the budget is broken; the human output lists the worst offenders first. The same binary runs on artists' Windows machines and the Linux CI runner ([[Performance Budgets and Measurement Recipes]], [[Game Engines & Gamedev MOC]]).

## Worked example 2: a Discord-bot ops helper
A small `botctl` CLI for a Discord bot's maintainers: `botctl commands sync --guild <id>` registers slash commands from a JSON file through Discord's REST API (token read from an env var or the OS keychain via the `keyring` crate — never a flag, which leaks into shell history), `botctl logs tail` streams the bot's structured logs, and `botctl backup` exports its SQLite database with a timestamped, checksummed file. Async via `tokio`; `--json` on every read command; exit code 1 on API errors with Discord's error message in the context chain ([[Discord Bot Architecture and Scaling]], [[Backups and Disaster Recovery]]).

## What great looks like
- [ ] `cargo clippy --all-targets -- -D warnings` and `cargo test` pass on Windows, macOS and Linux in CI.
- [ ] `--help` is clear, with examples in the long help; `--version` prints the crate version.
- [ ] Results on stdout, everything else on stderr; `--json` is stable and documented.
- [ ] Exit codes documented and tested.
- [ ] No panics on bad input, unreadable files or non-UTF-8 paths; errors have context.
- [ ] Release binaries for x64 and ARM64 on all three OSes with checksums; Windows binary signed if distributed widely.
- [ ] Shell completions available (`dupes completions <shell>`).
- [ ] Startup under ~20 ms; large scans use all cores and show progress on a TTY only.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `unwrap()` on file I/O | `?` with typed errors / `.context()` |
| `println!` for progress and errors | `eprintln!` / indicatif on stderr |
| All logic in `main.rs` | Library + thin binary; test the library directly |
| `String` paths and `to_str().unwrap()` | `PathBuf`, `display()` for printing |
| `edition = "2021"` in a new project | `edition = "2024"` (Rust ≥ 1.85) |
| clap builder API soup for simple CLIs | Derive API |
| `env = "…"` without clap's `env` feature | Add the feature |
| Hashing every file fully | Size → prefix → full hash; skip unique sizes |
| Following symlinks by default | Off by default; avoids loops and double counting |
| Committing without `Cargo.lock` for a binary | Commit it; use `--locked` in CI |
| Using `std::process::exit` deep in code | Return `ExitCode` from `main` so destructors run |

## Pitfalls
- **Windows paths:** long paths (> 260 chars) can fail on older setups; `\\?\` prefixes appear in canonicalised paths — don't show `canonicalize()` output to users.
- **Antivirus:** unsigned new binaries get flagged; sign them and submit false positives ([[Antivirus False Positives]]).
- **musl and DNS/TLS:** static musl builds are portable but use `rustls` instead of OpenSSL for HTTPS.
- **Hard links** look like duplicates but share storage; compare inode/file IDs before reporting "wasted" bytes if that matters.
- **Huge directories:** `HashMap<u64, Vec<PathBuf>>` for millions of files uses real memory; stream or use a disk-backed index beyond that.
- **Locale:** don't parse human-formatted numbers from other tools' output; ask for their JSON.

## FAQ
**Why not async?** File hashing is CPU/disk-bound; rayon threads are simpler and faster. Use tokio when the tool is mostly network I/O.
**Should I publish to crates.io?** If developers are your users, yes (`cargo install dupes`), plus prebuilt binaries for everyone else.
**How big is the binary?** Typically a few MB with `strip` and `lto`; `opt-level = "z"` makes it smaller and slower (**unverified** for this exact dependency set).
**`anyhow` or `color-eyre`?** anyhow for most tools; color-eyre if you want coloured, sectioned error reports.

## Unverified / changes fast
- **The whole template was not compiled.** Most likely fixes: clap `env` feature, `assert_cmd` `cargo_bin` deprecation, clippy lint names/levels, `blake3::Hasher::update_reader` availability, indicatif trait bounds.
- GitHub runner labels for ARM builds; `cargo-dist` features.
- Crate versions are from crates.io on 2026-12-01 and move quickly; let `cargo add` pick current ones.

## Real-world references
- ripgrep, fd, bat, hyperfine (BurntSushi / sharkdp) for CLI conventions, `--json` output and release workflows; `fclones` and `czkawka` for duplicate-finding strategies — [[Reference Repos - Developer Tools, Editors and AI Apps]].
- Command Line Interface Guidelines (clig.dev) — [[CLI Tools Build Guide]].

## Sources
- crates.io API (2026-12-01): max stable versions and MSRVs for every crate listed; https://static.rust-lang.org/dist/channel-rust-stable.toml (Rust 1.100.1, 2026-11-25).
- Crate documentation knowledge (clap derive, thiserror 2, anyhow, walkdir, rayon, blake3, assert_cmd) — not re-fetched; see the unverified list.
- No local build (no Rust toolchain installed on 2026-12-01).

## Related
- [[Rust for App Developers]] · [[CLI Tools Build Guide]] · [[Template - Python CLI Package]] · [[Template - .NET CLI Tool]]
- [[Testing TypeScript, Python and Rust Code]] · [[Dependency and Supply-Chain Hygiene]] · [[Template - GitHub Actions Release Pipeline for a Windows App]] · [[AI Build Kit MOC]]

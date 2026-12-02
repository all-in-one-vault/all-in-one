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

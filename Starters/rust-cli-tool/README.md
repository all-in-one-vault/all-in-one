# Rust CLI Tool starter

Rust command-line tool with clap, config file, JSON output, error types, integration tests and a cross-platform release workflow.

- **Template note:** [[Template - Rust CLI Tool]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** rust, cargo, clap, anyhow, thiserror, serde, toml, rayon, walkdir, blake3, assert_cmd, github-actions
- **Check status:** Not built (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Rust stable via rustup (`rust-toolchain.toml` pins the channel)

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Create, run, test, build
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

## Build status

**This folder:** Not built 2026-12-02: Rust is not installed on this machine, and the note says it was never compiled either. Run `cargo clippy --all-targets -- -D warnings` and `cargo test` first. TOML/YAML files parse.

**The note's own check:** NOT compiled: no Rust toolchain on the machine that wrote the note (2026-12-01).

Details of the note's build check (dates, versions, what changed) are in [[Template - Rust CLI Tool]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `.gitignore` (the note does not give one).

## Not included

- `Cargo.lock` (generated on first build)
- `README.md` and `LICENSE-MIT` / `LICENSE-APACHE` from the note's tree (write your own)

## Files

```text
.github/workflows/ci.yml
.github/workflows/release.yml
.gitignore
CLAUDE.md
Cargo.toml
README.md
rust-toolchain.toml
src/cli.rs
src/config.rs
src/core.rs
src/error.rs
src/lib.rs
src/main.rs
tests/cli.rs
```

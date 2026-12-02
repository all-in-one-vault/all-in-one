---
created: 2026-11-27
updated: 2026-11-30
tags: [software, languages, rust]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Rust for a C# developer in 2026: when it's worth it, Windows toolchain setup, 2024 edition changes, ownership and idiom cheat sheets, common compiler errors with fixes, testing, release builds, Tauri 2 and egui apps, and calling Rust from C#."
use-when: ["deciding whether a project or component should be written in Rust", "setting up Rust on Windows with the MSVC toolchain", "fixing a borrow-checker or trait error", "building a Tauri 2 or egui desktop app", "exposing a Rust library to C# as a native DLL"]
stack: [rust, cargo, tauri, egui, windows]
level: intermediate
verified: 2026-11-28
---

# Rust for App Developers

Rust for a C# developer: what ownership really means, when Rust is worth the cost, and the two app paths, **Tauri 2** (web UI) and **egui** (immediate-mode native UI). How Tauri compares with Electron and WPF is in [[Windows Desktop Stack Picks]] and [[Web and Desktop Frameworks]].

> [!summary] TL;DR
> - Rust is worth it for a **security-critical core** (encryption, file-format parsers), a small distributable CLI, or the backend of a Tauri app. For an ordinary tray utility, C# is several times faster to build.
> - Use the **2024 edition** (stable since Rust 1.85, 2025-02-20). Install with `rustup` and the MSVC build tools. Keep `cargo clippy -- -D warnings` and `cargo fmt --check` in CI.
> - Most borrow-checker fights end with "borrow for a shorter time", "return an owned value" or "clone it". All three are fine in app code.
> - Errors are values: `anyhow` in apps, `thiserror` in libraries, `?` to propagate.
> - Expose Rust to C# through a C ABI (`cdylib` + `#[unsafe(no_mangle)] extern "C"`), with blittable types and an exported free function.

## Use this note when

- You're deciding whether a component should be Rust, C# or C++.
- You're starting a Rust crate, CLI, Tauri app or egui tool on Windows.
- `rustc` gives you an error code you don't recognise.

Read instead: C++ for overlays and DirectX hooks → [[C++ for Apps - CMake, vcpkg and When to Use It]]; Go for simple servers/CLIs → [[Go for Tools and CLIs]]; the C# side of interop → [[Native Interop - P-Invoke, C++ and Native AOT]]; crypto choices → [[Crypto Libraries - Don't Roll Your Own]].

## Is it worth it for this project?

| Situation | Rust? | Reason |
|---|---|---|
| Encryption core for a security app such as a file encryptor or 2FA authenticator (KDF, encryption, file format parser) | **Yes, worth considering** | Memory safety without a GC, no IL to decompile, good audited crypto crates. Still use vetted libraries, see [[Crypto Libraries - Don't Roll Your Own]] |
| A small CLI tool you'll distribute (single exe, instant start) | Yes | Tiny static binaries. C# native AOT and Go are the competing options |
| Parser or processor called from C# (DLL) | Maybe | Only if profiling shows C# is the bottleneck |
| Tauri app with a web UI | Yes | Rust is required for the backend part |
| Standard Windows utility with settings and a tray icon | **No** | C# + WPF/WinUI is several times faster to build |
| Game overlay / DirectX hook | Rarely | C++ has the samples and the SDKs. Rust works through the `windows` crate but you'll be on your own |
| Roblox | No | Luau only |

Budget: expect **2 to 6 weeks** before you're productive and stop fighting the borrow checker. This is an estimate, not a measurement.

## Versions (checked)

- **Rust 2024 edition** has been stable since **Rust 1.85 (20 Feb 2025)**. Set `edition = "2024"` in `Cargo.toml`. Migrate older crates with `cargo fix --edition`.
- Rust releases every 6 weeks. **1.96.0 came out on 28 May 2026** (official blog). Phoronix reports **Rust 1.100 on 12 Nov 2026**, with the never type (`!`) finally stable, parts of the Allocator API stabilised and a Cargo option to report unused dependencies. The official 1.100 blog post wasn't found, so treat this as **unverified**. Rust 1.94 (5 Mar 2026) made Cargo parse TOML 1.1 in manifests and config.
- Re-checked 2026-11-28: several secondary write-ups (Phoronix, Linuxiac, FOSSLinux) agree on **1.100.0 on 2026-11-12**: the never type `!` is stable, core parts of the Allocator API are stable, Cargo can report unused dependencies, and there is a narrow change to never-type fallback on the 2015/2018/2021 editions (test on beta first if your crate is on an old edition). One secondary source also reports a Cargo **min-publish-age** setting that skips freshly published crate versions, similar to pnpm's minimum release age (**unverified**, single source). The official blog post still wasn't seen, so the whole 1.100 entry stays **unverified on the official blog**. Update with `rustup update stable`.
- **Tauri 2.12.x**: 2.12.0 came out on 26 Sep 2026 and 2.12.6 (bug fixes) on 16 Nov 2026.
- **egui / eframe 0.36.x** (2026; 0.36.2 seen, date unknown). 0.34 changed the main entry point from `Context` to a whole-app `Ui`, so older tutorials won't compile as written.

## Toolchain setup on Windows

Not run — check before use.

```powershell
winget install --id Rustlang.Rustup                 # installs rustup; ID from memory, confirm with winget search rustup
# rustup needs the MSVC linker: install "Desktop development with C++" in Visual Studio,
# or the standalone Build Tools for Visual Studio with the same workload
rustup default stable
rustup component add clippy rustfmt rust-analyzer
rustup target add aarch64-pc-windows-msvc           # build for Windows on ARM too
rustc --version; cargo --version
```

- The default host is `x86_64-pc-windows-msvc`. Avoid the `-gnu` toolchain unless you know you need it: MSVC matches what C# and Visual Studio expect.
- Pin the toolchain per repo with `rust-toolchain.toml` (`[toolchain] channel = "1.96"` plus `components = ["clippy", "rustfmt"]`) so CI and your PC agree.
- Put `target/` in `.gitignore`. It gets big (gigabytes). `cargo clean` frees it.
- Antivirus (Defender) scanning `target/` makes builds slow. Excluding your dev folder is a **security setting change**, so decide that yourself; Windows 11 Dev Drive is the safer option.

## What the 2024 edition changed (the parts you'll notice)

| Change | Effect |
|---|---|
| `unsafe extern` blocks | `extern "C" { … }` blocks must be written `unsafe extern "C" { … }` |
| Unsafe attributes | `#[no_mangle]`, `#[export_name]` and `#[link_section]` must be written as `#[unsafe(no_mangle)]` etc. |
| `unsafe_op_in_unsafe_fn` warns | Inside an `unsafe fn`, wrap unsafe operations in their own `unsafe { }` block |
| `static mut` references | Taking `&` / `&mut` of a `static mut` is an error by default. Use atomics, `Mutex`, `OnceLock` or `LazyLock` |
| RPIT lifetime capture | `impl Trait` in return position captures all in-scope lifetimes; use `use<..>` bounds to opt out |
| `if let` temporary scope | Temporaries in `if let` conditions drop earlier, fixing some lock-held-too-long bugs |
| `gen` is reserved | Can't name things `gen` (use `r#gen`) |
| Cargo resolver 3 | Dependency resolution respects `rust-version` (MSRV-aware) |
| Prelude | `Future` and `IntoFuture` are in the prelude |

## Ownership crash course (for C# brains)

| Rule | C# analogy | Rust |
|---|---|---|
| Each value has **one owner**. When the owner goes out of scope, the value is dropped (freed) | `using` on everything, automatically | `{ let s = String::from("x"); } // freed here` |
| Assigning or passing a non-`Copy` value **moves** it. The old variable can't be used any more | No equivalent. C# copies the reference | `let a = s; println!("{s}"); // error E0382` |
| `&T` = shared borrow (read-only), any number at once | `ReadOnlySpan<T>` / `in` | `fn len(s: &String) -> usize` |
| `&mut T` = exclusive borrow, **only one at a time** and no `&T` alongside it | `ref`, but enforced by the compiler | `fn push(v: &mut Vec<i32>)` |
| References can't outlive their data (lifetimes) | The GC handles this in C# | `fn first<'a>(x: &'a str) -> &'a str` |
| Use `.clone()` for an explicit deep copy | `new List<T>(old)` | Fine in app code. Don't obsess over avoiding clones |
| Shared ownership | Any reference | `Rc<T>` (single thread), `Arc<T>` (threads) |
| Mutation through shared ownership | `lock` | `Arc<Mutex<T>>`, `RefCell<T>` (single thread) |

### Types side by side

| C# | Rust |
|---|---|
| `string` (immutable) | `String` (owned, growable) and `&str` (borrowed slice). Take `&str` in parameters |
| `List<T>` | `Vec<T>`; borrowed view `&[T]` |
| `Dictionary<K,V>` | `HashMap<K,V>` (`std::collections`), ordered `BTreeMap` |
| `T?` / `null` | `Option<T>` |
| exceptions | `Result<T, E>` + `?`; `panic!` only for bugs |
| `interface` | `trait` |
| generic constraints `where T : IFoo` | trait bounds `T: Foo` or `impl Foo` |
| `record` with value equality | `#[derive(Clone, PartialEq, Eq, Hash, Debug)] struct` |
| `enum` + `switch` | `enum` with data + `match` (exhaustive) |
| `Task<T>` / `async` | `impl Future<Output = T>` / `async fn`, needs a runtime (tokio) |
| `IDisposable` | `Drop` trait (automatic) |
| `static readonly` lazy | `static X: LazyLock<T> = LazyLock::new(...)` |

### Idiom cheat sheet

| Want | Write |
|---|---|
| Transform a list | `let names: Vec<String> = games.iter().map(\|g\| g.name.clone()).collect();` |
| Filter + count | `games.iter().filter(\|g\| g.hours_played > 50).count()` |
| Find first | `games.iter().find(\|g\| g.exe == "celeste.exe")` → `Option<&Game>` |
| Index + value | `for (i, g) in games.iter().enumerate() { … }` |
| Sum | `sizes.iter().sum::<u64>()` |
| Group into a map | `for g in games { map.entry(g.vendor).or_default().push(g); }` |
| Option default | `opt.unwrap_or(60)` · `opt.unwrap_or_default()` · `opt.unwrap_or_else(compute)` |
| Option chain | `cfg.display.as_ref().map(\|d\| d.name.as_str())` |
| Option → Result | `opt.ok_or_else(\|\| anyhow!("no display"))?` |
| Result map | `text.parse::<u32>().map_err(\|e\| format!("bad level: {e}"))` |
| Early-exit pattern | `let Some(p) = profile else { return Ok(()); };` (let-else) |
| Match with guards | `match level { 0 => off(), 1..=50 => low(), n if n > 100 => bail!("too high"), _ => high() }` |
| String building | `format!("{name} at {level}%")` · `write!(s, "…")?` with `std::fmt::Write` |
| Read a file | `std::fs::read_to_string(path)?` |
| Path join | `dir.join("settings.json")` (`PathBuf`) |
| Lazy global | `static RE: LazyLock<Regex> = LazyLock::new(\|\| Regex::new(r"^\d+$").unwrap());` |
| Struct update | `Config { theme: Theme::Dark, ..Default::default() }` |

### Traits you'll implement or derive

| Trait | Gives | How |
|---|---|---|
| `Debug` | `{:?}` printing | `#[derive(Debug)]` |
| `Clone` / `Copy` | `.clone()` / implicit copy | derive; `Copy` only for small plain data |
| `PartialEq` / `Eq` / `Hash` | `==`, map keys | derive |
| `Default` | `T::default()` | derive or impl |
| `Display` | `{}` printing, `.to_string()` | impl by hand |
| `From<X>` | `.into()` and `?` error conversion | impl, or `#[from]` with thiserror |
| `Serialize` / `Deserialize` | serde JSON/TOML | `#[derive(Serialize, Deserialize)]` |
| `Send` / `Sync` | safe to move/share across threads | automatic; the compiler tells you when missing |

### Errors you'll hit and the usual fix

| Error | Meaning | Usual fix |
|---|---|---|
| E0382 use of moved value | You gave the value away | Borrow (`&x`) instead, or `.clone()` |
| E0499 / E0502 borrow conflicts | A `&mut` overlaps another borrow | Shorten the borrow scope, split the struct, or collect first and then mutate |
| E0505 move out while borrowed | You moved a value something still references | End the borrow first, or clone |
| E0506 assign to borrowed | You changed a value something still references | Same: shorten the borrow |
| E0597 borrowed value does not live long enough | A reference outlives its data | Keep the owner alive longer, or store an owned value |
| E0106 missing lifetime specifier | A returned reference has an unclear source | Return an owned value (`String`), or add `'a` |
| E0277 trait bound not satisfied | The type is missing a trait | `#[derive(Debug, Clone, Serialize)]` or implement it |
| E0308 mismatched types | Usually `&str` vs `String`, or `Option<T>` vs `T` | `.to_string()`, `&s`, `.as_deref()`, or unwrap properly |
| E0425 / E0433 cannot find value / failed to resolve | Missing `use` or wrong module path | Add `use crate::module::Thing;` |
| E0599 no method found | Trait not in scope, or wrong type | `use std::io::Write;` etc. The error usually suggests the trait |
| E0596 cannot borrow as mutable | Variable not declared `mut` | `let mut x` or take `&mut self` |
| E0373 closure may outlive the function | A thread or task captures a borrow | `move \|\|` closure, and clone/`Arc` what it needs |
| "future is not `Send`" | You held a non-thread-safe value across `.await` | Drop it before the await, or use `Arc<Mutex>` (tokio's `Mutex` if held across awaits) |
| "cannot be shared between threads safely" (`Rc`, `RefCell`) | Single-thread type used across threads | `Arc` + `Mutex`/`RwLock` |
| LNK1181 / link.exe not found | MSVC build tools missing | Install the C++ workload or Build Tools |

### Errors are values

Not run — check before use.

```rust
use anyhow::{Context, Result};

fn load_profile(path: &std::path::Path) -> Result<Profile> {
    let text = std::fs::read_to_string(path)
        .with_context(|| format!("reading {}", path.display()))?;   // ? = early return on Err
    let p: Profile = serde_json::from_str(&text).context("parsing profile JSON")?;
    Ok(p)
}
```

`Option<T>` replaces null, `Result<T, E>` replaces exceptions, and `match` handles enums exhaustively (like the C# switch expression, but the compiler requires every case).

A library error type with thiserror:

Not run — check before use.

```rust
#[derive(Debug, thiserror::Error)]
pub enum SealError {
    #[error("encrypted file is corrupt: {0}")]
    Corrupt(String),
    #[error("wrong passphrase")]
    BadPassphrase,
    #[error(transparent)]
    Io(#[from] std::io::Error),
}
```

## Async with tokio (only when you need it)

Most desktop helpers and CLIs don't need async. Use it for many concurrent network calls, servers and Discord bots.

Not run — check before use.

```rust
#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let client = reqwest::Client::new();
    let urls = ["https://example.com/a", "https://example.com/b"];
    let tasks = urls.map(|u| { let c = client.clone(); tokio::spawn(async move { c.get(u).send().await }) });
    for t in tasks { let resp = t.await??; println!("{}", resp.status()); }
    Ok(())
}
```

| Rule | Why |
|---|---|
| Don't block inside async (`std::thread::sleep`, heavy CPU) | Stalls the runtime. Use `tokio::time::sleep` and `spawn_blocking` |
| `std::sync::Mutex` is fine if never held across `.await` | `tokio::sync::Mutex` only when you must hold it across awaits |
| Cancellation = dropping the future | Use `tokio::select!` with a shutdown signal or `CancellationToken` (tokio-util) |
| Pick features | `tokio = { version = "1", features = ["rt-multi-thread", "macros", "time", "net"] }` keeps compile time down |

## Everyday cargo commands

Not run — check before use.

```powershell
rustup update stable              # update the toolchain
cargo new seal-core --lib         # library crate (cargo new app for a binary)
cargo add serde --features derive # add a dependency
cargo add anyhow thiserror
cargo build --release
cargo test
cargo clippy -- -D warnings       # linter. Treat warnings as errors in CI
cargo fmt
cargo fix --edition               # migrate to a newer edition
```

More:

| Command | Does |
|---|---|
| `cargo check` | Type-check without producing a binary (fastest feedback) |
| `cargo run -- --input photos --width 512` | Run with arguments after `--` |
| `cargo tree -d` | Show duplicate dependency versions |
| `cargo update -p serde` | Update one dependency in `Cargo.lock` |
| `cargo doc --open` | Docs for your crate and every dependency, offline |
| `cargo install cargo-nextest cargo-audit cargo-deny` | Extra tools (or `cargo binstall` for prebuilt binaries) |
| `cargo audit` | Known vulnerabilities in `Cargo.lock` (RustSec) |
| `cargo deny check` | Licences, bans, duplicate versions, advisories |
| `cargo build --locked` | Fail if `Cargo.lock` would change (CI) |
| `cargo build --target aarch64-pc-windows-msvc` | Cross-build for Windows on ARM |

### Workspace layout for a core + apps

Not run — check before use.

```toml
# Cargo.toml at the repo root
[workspace]
members = ["crates/seal-core", "crates/seal-cli", "crates/seal-ffi"]
resolver = "3"

[workspace.package]
edition = "2024"
version = "0.4.0"

[workspace.dependencies]
serde = { version = "1", features = ["derive"] }
anyhow = "1"

[workspace.lints.clippy]
unwrap_used = "warn"
expect_used = "warn"
```

Each member then writes `serde = { workspace = true }` and `[lints] workspace = true`.

### Small Windows binaries (`Cargo.toml`)

Not run — check before use.

```toml
[profile.release]
opt-level = "z"     # optimise for size ("3" for speed)
lto = true
codegen-units = 1
strip = true
panic = "abort"     # smaller, but no unwinding on panic
```

Add `#![windows_subsystem = "windows"]` at the top of `main.rs` so a GUI app doesn't open a console window. If you use `strip = true`, keep a separate build with `debug = "line-tables-only"` and `split-debuginfo` so you still have PDBs for crash dumps (see [[Debugging Techniques]]).

## Testing

| Kind | Where | Command |
|---|---|---|
| Unit tests | `#[cfg(test)] mod tests` at the bottom of the same file | `cargo test` |
| Integration tests | `tests/*.rs` (each file is a separate crate using your public API) | `cargo test --test seal_roundtrip` |
| Doc tests | Code blocks in `///` comments run as tests | `cargo test --doc` |
| Faster runner | **cargo-nextest**: parallel per test, better output | `cargo nextest run` |
| Snapshot tests | **insta**: `insta::assert_snapshot!(output)` then review with `cargo insta review` | |
| Property tests | **proptest**: random inputs with shrinking (see [[Property-Based Testing and Fuzzing]]) | |
| Fuzzing a parser | `cargo fuzz` (needs nightly) | Ideal for a binary file-format parser |
| Benchmarks | **criterion** or divan in `benches/` | `cargo bench` |

Not run — check before use.

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_keeps_entries() {
        let doc = Container::new_for_test();
        let bytes = doc.to_bytes().unwrap();
        assert_eq!(Container::from_bytes(&bytes).unwrap(), doc);
    }

    #[test]
    fn rejects_truncated_file() {
        assert!(matches!(Container::from_bytes(&[0u8; 3]), Err(SealError::Corrupt(_))));
    }
}
```

### Clippy lints worth turning on

`clippy::unwrap_used` and `expect_used` (no panics in library code), `clippy::pedantic` as warnings in new code (then allow the noisy ones), `clippy::undocumented_unsafe_blocks` (every `unsafe` block needs a `// SAFETY:` comment), `clippy::large_enum_variant`, `clippy::needless_pass_by_value`.

## Path A: Tauri 2 (web UI + Rust backend)

Not run — check before use.

```powershell
npm create tauri-app@latest       # pick TypeScript + a framework, or vanilla
cd my-app
npm install
npm run tauri dev                 # hot-reload dev window
npm run tauri build               # installer (NSIS/MSI) in src-tauri/target/release/bundle
```

Rust command, called from the frontend:

Not run — check before use.

```rust
// src-tauri/src/lib.rs
#[tauri::command]
fn resize_image(path: String, width: u32) -> Result<String, String> {
    if !(16..=8192).contains(&width) { return Err("width out of range".into()); }
    make_thumbnail(&path, width).map_err(|e| e.to_string())   // your implementation; returns the output path
}
// register: tauri::Builder::default().invoke_handler(tauri::generate_handler![resize_image])
```

Not run — check before use.

```ts
import { invoke } from "@tauri-apps/api/core";
const out = await invoke<string>("resize_image", { path, width: 512 });
```

Tauri 2 uses **capabilities/permissions** files to decide which commands and plugins each window may call. Keep them minimal, especially for a security app. The official plugins (tray, updater, single instance, autostart, global shortcut and others) are listed in [[Tray Startup Single Instance and Hotkeys]].

Tauri notes:

- Windows uses the system **WebView2**. The installer can bootstrap it if missing; Windows 11 has it built in.
- Commands can be `async fn`; they run on Tauri's async runtime. Return `Result<T, E>` where `E: Serialize` (a `String` or a serde-able error enum).
- Shared state: `app.manage(Mutex::new(State::default()))` and take `tauri::State<'_, Mutex<State>>` in commands.
- Signing and updater keys: see [[Code Signing and SmartScreen]] and [[Secure Auto-Update and Supply-Chain Safety]]. The updater requires signed update bundles.

## Path B: egui / eframe (pure Rust, immediate mode)

Good for **internal tools, debug panels and overlay-style utilities** where looks matter less than speed of development. The UI is redrawn every frame from your state, so there's no XAML and no binding. eframe renders through wgpu by default (glow is an option).

Sketch (written in the **pre-0.34 style**, so check the current eframe docs because the entry point changed):

Not run — check before use.

```rust
struct App { volume: f32 }

impl eframe::App for App {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        egui::CentralPanel::default().show(ctx, |ui| {
            ui.heading("Volume");
            ui.add(egui::Slider::new(&mut self.volume, 0.0..=100.0));
            if ui.button("Apply").clicked() { apply(self.volume); }
        });
    }
}
```

In 0.34+ the app trait receives a top-level `Ui` for the whole window instead of a bare `Context`. The widget calls inside (`ui.heading`, `ui.add(Slider…)`, `ui.button(...).clicked()`) are the same. Copy the `main` and trait signature from the eframe template for the version in your `Cargo.lock`, not from a blog post (**exact 0.36 signature unverified**).

egui tips: it repaints only on input by default (good for idle CPU); call `ctx.request_repaint_after(Duration::from_millis(500))` for periodic updates instead of repainting every frame. Other native Rust UI options: **Slint** (declarative, designer tooling, check its licence for paid apps), **iced** (Elm-style).

## Calling Rust from C#

1. `Cargo.toml`: `[lib] crate-type = ["cdylib"]`
2. Export a C ABI. The 2024 edition requires the `unsafe(...)` attribute form:

Not run — check before use.

```rust
#[unsafe(no_mangle)]
pub extern "C" fn core_add(a: i32, b: i32) -> i32 { a + b }
```

3. C# side, with `[LibraryImport("my_core")]` (see [[Native Interop - P-Invoke, C++ and Native AOT]]). Rules: only pass blittable types or pointers across the boundary, and define who frees each buffer (export a `core_free` function).

A fuller buffer-returning pair:

Not run — check before use.

```rust
/// Returns a heap buffer the caller must release with core_free.
#[unsafe(no_mangle)]
pub extern "C" fn core_export_json(out_len: *mut usize) -> *mut u8 {
    let result = std::panic::catch_unwind(|| build_json().into_bytes().into_boxed_slice());
    match result {
        Ok(buf) => {
            // SAFETY: caller passes a valid pointer
            unsafe { *out_len = buf.len(); }
            Box::into_raw(buf) as *mut u8
        }
        Err(_) => std::ptr::null_mut(),   // never let a panic cross the FFI boundary
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn core_free(ptr: *mut u8, len: usize) {
    if ptr.is_null() { return; }
    // SAFETY: ptr/len came from core_export_json
    unsafe { drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len))); }
}
```

Generators that write the binding code for you: **csbindgen** (Rust → C# `DllImport` code from `extern "C"` functions) and **uniffi** (Mozilla, generates bindings for several languages; C# support comes from a third-party backend). Both are from general knowledge and **unverified** for current C# support, so check their READMEs. `cbindgen` writes a C header if you also have C++ callers.

## Packaging and publishing

| Target | Tool | Note |
|---|---|---|
| CLI zip/installer + GitHub Release | **cargo-dist** (`dist init`, `dist build`) | Generates CI workflows, shell/PowerShell installers. Name and commands from memory, check the docs |
| MSI | **cargo-wix** (WiX) | Classic MSI for a CLI or service |
| Tauri app | `npm run tauri build` | NSIS `.exe` and MSI bundles; sign them (see [[Packaging and Installers]]) |
| Library on crates.io | `cargo publish` (after `cargo login` with a token from crates.io) | Trusted publishing from GitHub Actions also exists for crates.io (**unverified** details). Version numbers are permanent; `cargo yank` hides but doesn't delete |
| winget | Submit a manifest pointing to your signed release | See [[Where to Sell Desktop Software]] |

Embed an icon and version info in a Windows exe with the `winresource` (or `embed-resource`) build-dependency and a `build.rs`.

## Crates you'll reach for

`serde` + `serde_json` (serialisation), `anyhow` (app errors), `thiserror` (library errors), `clap` (CLI arguments), `tokio` (async runtime), `windows` (Microsoft's Win32 bindings), `tracing` (logging). Versions weren't checked, so let `cargo add` pick the latest.

More by job:

| Job | Crates |
|---|---|
| HTTP client | `reqwest` (async + optional blocking), `ureq` (small, blocking) |
| HTTP server | `axum` (on tokio) |
| Config files | `toml`, `serde` |
| Paths to AppData | `directories` / `dirs` |
| Crypto (vetted) | RustCrypto crates (`aes-gcm`, `chacha20poly1305`, `argon2`), `ring`, `zeroize` for wiping secrets, `secrecy` for secret wrappers |
| Random | `rand`, or `getrandom` for raw OS randomness |
| Regex | `regex` (linear time, no backtracking) |
| Terminal output | `indicatif` (progress), `console`, `owo-colors` |
| Logging | `tracing` + `tracing-subscriber`, `tracing-appender` for rolling files |
| SQLite | `rusqlite` (sync) or `sqlx` (async) |
| Windows registry / Win32 | `windows` (full API), `windows-sys` (raw, faster compile), `winreg` |
| Tray icon (no Tauri) | `tray-icon` + `winit`/`tao` |
| Parallel loops | `rayon` (`.par_iter()`) |

## Performance tips

- Always measure in `--release`. Debug builds can be 10–50x slower (rough rule, not a measurement).
- Pre-allocate: `Vec::with_capacity(n)`, `String::with_capacity(n)`.
- Borrow `&str`/`&[T]` in function parameters to avoid copies; return owned values.
- `cargo build --timings` shows slow-to-compile crates. Disable unused features of heavy crates (`default-features = false`).
- For compile speed on Windows: `lld` linker via `-C link-arg=-fuse-ld=lld` (or `rust-lld`), fewer generic-heavy dependencies, a Dev Drive (details **unverified** for your setup).
- Profile native code with WPR/WPA or the Visual Studio profiler using the PDB (see [[Profiling CPU and Memory]]).

## Decision guide

| If you need… | Choose |
|---|---|
| A polished Windows UI fast | C# (not Rust) |
| A web-tech UI with a small installer and a memory-safe backend | Tauri 2 |
| A quick internal tool or debug panel | egui/eframe |
| A hardened encryption or parsing core shared by desktop, CLI and later mobile | Rust library + C ABI or uniffi |
| A single-exe CLI for users | Rust (or Go / C# native AOT) |
| A DirectX overlay | C++ |

## Quick reference

| Task | Command |
|---|---|
| New binary / library | `cargo new app` / `cargo new core --lib` |
| Add / remove dep | `cargo add x` / `cargo remove x` |
| Fast check | `cargo check` |
| Lint strictly | `cargo clippy --all-targets -- -D warnings` |
| Format check | `cargo fmt --check` |
| Tests | `cargo test` / `cargo nextest run` |
| Locked CI build | `cargo build --release --locked` |
| Security audit | `cargo audit` · `cargo deny check` |
| Edition migrate | `cargo fix --edition` |

## Checklist

- [ ] `edition = "2024"`, `rust-toolchain.toml` pinned, `Cargo.lock` committed.
- [ ] CI runs `fmt --check`, `clippy -D warnings`, tests, `cargo audit`.
- [ ] No `unwrap()` in library code; every `unsafe` has a `SAFETY:` comment.
- [ ] FFI functions catch panics and never let them unwind into C#.
- [ ] Release build keeps PDBs privately; exe is signed.
- [ ] Tauri capabilities list only the commands each window needs.

## Worked example

**Goal:** a small `seal-core` crate for a file-encryptor app (encrypt any file with a passphrase) that owns the file format and encryption, is fuzzable, and is called from a C# desktop app through a C ABI. The crypto choices follow [[Crypto Libraries - Don't Roll Your Own]]; this example shows the Rust shape, not a reviewed crypto design.

### Step 1: workspace and dependencies

Not run — check before use.

```powershell
cargo new seal --vcs none; cd seal
# turn it into a workspace (root Cargo.toml as in "Workspace layout" above), then:
cargo new crates/seal-core --lib
cargo new crates/seal-ffi --lib
cd crates/seal-core
cargo add argon2 chacha20poly1305 zeroize --features zeroize/derive
cargo add thiserror rand_core --features rand_core/getrandom
cargo add --dev proptest
```

Pin the toolchain in `rust-toolchain.toml` (`channel = "1.96"` or newer) so CI and your PC build the same thing. Crate versions are left to `cargo add`; the `rand_core` feature name for OS randomness has changed between versions, so check the crate docs if the build complains (**unverified** for the current release).

### Step 2: the header and a strict parser

The encrypted file starts with a fixed header: magic, format version, Argon2id parameters, salt and nonce. Parse it with explicit length checks and return errors, never panic.

Not run — check before use.

```rust
// crates/seal-core/src/header.rs
use crate::SealError;

pub const MAGIC: &[u8; 4] = b"SEL1";
pub const HEADER_LEN: usize = 4 + 2 + 4 + 4 + 4 + 16 + 24; // = 58

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Header {
    pub version: u16,
    pub m_cost_kib: u32,   // Argon2id memory
    pub t_cost: u32,       // iterations
    pub p_cost: u32,       // lanes
    pub salt: [u8; 16],
    pub nonce: [u8; 24],   // XChaCha20-Poly1305 nonce
}

impl Header {
    pub fn parse(bytes: &[u8]) -> Result<(Header, &[u8]), SealError> {
        if bytes.len() < HEADER_LEN { return Err(SealError::Corrupt("short header".into())); }
        let (head, body) = bytes.split_at(HEADER_LEN);
        if &head[0..4] != MAGIC { return Err(SealError::Corrupt("bad magic".into())); }
        let u16_at = |i: usize| u16::from_le_bytes([head[i], head[i + 1]]);
        let u32_at = |i: usize| u32::from_le_bytes(head[i..i + 4].try_into().unwrap()); // length checked above
        let h = Header {
            version: u16_at(4),
            m_cost_kib: u32_at(6),
            t_cost: u32_at(10),
            p_cost: u32_at(14),
            salt: head[18..34].try_into().unwrap(),
            nonce: head[34..58].try_into().unwrap(),
        };
        if h.version != 1 { return Err(SealError::Corrupt(format!("unknown version {}", h.version))); }
        // Refuse silly KDF parameters from a tampered file (memory bomb or near-zero cost).
        if !(19_456..=1_048_576).contains(&h.m_cost_kib) || !(1..=10).contains(&h.t_cost) || !(1..=8).contains(&h.p_cost) {
            return Err(SealError::Corrupt("KDF parameters out of range".into()));
        }
        Ok((h, body))
    }
}
```

The `unwrap()` calls are on slices whose length is already proven; `clippy::unwrap_used` will still flag them, so either allow it on that function with a comment or use `copy_from_slice` into zeroed arrays.

### Step 3: derive the key and decrypt

Not run — check before use.

```rust
// crates/seal-core/src/lib.rs
mod header;
pub use header::{Header, HEADER_LEN, MAGIC};

use argon2::{Algorithm, Argon2, Params, Version};
use chacha20poly1305::{aead::{Aead, KeyInit, Payload}, XChaCha20Poly1305, XNonce};
use zeroize::Zeroizing;

#[derive(Debug, thiserror::Error)]
pub enum SealError {
    #[error("encrypted file is corrupt: {0}")]
    Corrupt(String),
    #[error("wrong passphrase or tampered file")]
    BadPassphrase,
}

pub fn open(file: &[u8], passphrase: &[u8]) -> Result<Zeroizing<Vec<u8>>, SealError> {
    let (h, ciphertext) = Header::parse(file)?;
    let params = Params::new(h.m_cost_kib, h.t_cost, h.p_cost, Some(32))
        .map_err(|e| SealError::Corrupt(e.to_string()))?;
    let mut key = Zeroizing::new([0u8; 32]);
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(passphrase, &h.salt, key.as_mut())
        .map_err(|e| SealError::Corrupt(e.to_string()))?;

    let cipher = XChaCha20Poly1305::new(key.as_ref().into());
    // The header is authenticated as associated data, so editing the KDF params breaks decryption.
    let plain = cipher
        .decrypt(XNonce::from_slice(&h.nonce), Payload { msg: ciphertext, aad: &file[..HEADER_LEN] })
        .map_err(|_| SealError::BadPassphrase)?;
    Ok(Zeroizing::new(plain))
}
```

Points worth copying: the header is the AEAD associated data, the key lives in `Zeroizing` so it is wiped on drop, and a failed tag check maps to one error so the caller can't tell "wrong passphrase" from "tampered" (both mean "don't trust this file").

### Step 4: tests, including a property test

Not run — check before use.

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    #[test]
    fn short_input_is_corrupt_not_panic() {
        assert!(matches!(Header::parse(&[0u8; 10]), Err(SealError::Corrupt(_))));
    }

    proptest! {
        // Any byte soup must give Ok or Err, never a panic.
        #[test]
        fn parse_never_panics(bytes in proptest::collection::vec(any::<u8>(), 0..256)) {
            let _ = Header::parse(&bytes);
        }
    }
}
```

Run with `cargo test -p seal-core`. Later, add `cargo fuzz` on `Header::parse` and `open` (nightly); [[Fuzzing the Vault Parser]] walks through the same approach for another binary file format.

### Step 5: the C ABI for the C# app

Not run — check before use.

```rust
// crates/seal-ffi/src/lib.rs   ([lib] crate-type = ["cdylib"])
use std::panic::catch_unwind;

/// 0 = ok, 1 = corrupt, 2 = bad passphrase, 99 = internal error.
/// On success *out_ptr/*out_len hold a buffer the caller frees with seal_free.
#[unsafe(no_mangle)]
pub extern "C" fn seal_open(
    file: *const u8, file_len: usize,
    pw: *const u8, pw_len: usize,
    out_ptr: *mut *mut u8, out_len: *mut usize,
) -> i32 {
    if file.is_null() || pw.is_null() || out_ptr.is_null() || out_len.is_null() { return 99; }
    let r = catch_unwind(|| {
        // SAFETY: caller guarantees the pointers are valid for the given lengths.
        let file = unsafe { std::slice::from_raw_parts(file, file_len) };
        let pw = unsafe { std::slice::from_raw_parts(pw, pw_len) };
        seal_core::open(file, pw)
    });
    match r {
        Ok(Ok(plain)) => {
            let boxed = plain.to_vec().into_boxed_slice(); // copy out; `plain` is wiped on drop
            unsafe { *out_len = boxed.len(); *out_ptr = Box::into_raw(boxed) as *mut u8; }
            0
        }
        Ok(Err(seal_core::SealError::Corrupt(_))) => 1,
        Ok(Err(seal_core::SealError::BadPassphrase)) => 2,
        Err(_) => 99,
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn seal_free(ptr: *mut u8, len: usize) {
    if ptr.is_null() { return; }
    // SAFETY: ptr/len came from seal_open. Wipe before freeing.
    unsafe {
        let s = std::slice::from_raw_parts_mut(ptr, len);
        zeroize::Zeroize::zeroize(s);
        drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)));
    }
}
```

On the C# side, declare both with `[LibraryImport("seal_ffi")]`, pass `ReadOnlySpan<byte>` via `fixed`, copy the result into a pinned array, and call `seal_free` in a `finally` (patterns in [[Native Interop - P-Invoke, C++ and Native AOT]]). Build both targets with `cargo build -p seal-ffi --release --target x86_64-pc-windows-msvc` and `--target aarch64-pc-windows-msvc`, and ship `seal_ffi.dll` next to the app, signed.

### Step 6: CI gate

Not run — check before use.

```yaml
# .github/workflows/rust.yml (excerpt)
- run: rustup show            # installs the toolchain from rust-toolchain.toml
- run: cargo fmt --all --check
- run: cargo clippy --workspace --all-targets --locked -- -D warnings
- run: cargo test --workspace --locked
- run: cargo install cargo-audit --locked && cargo audit
```

What this gives you: a parser that can't panic on bad input, a header that can't be edited without breaking decryption, secrets wiped on drop, and an FFI layer with numbered error codes instead of unwinding into .NET.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Fighting lifetimes in structs early on | Store owned data (`String`, `Vec`) in structs; borrow in functions |
| `Rc<RefCell<T>>` everywhere | Usually a sign of C#-style object graphs. Use IDs/indices into a `Vec`, or restructure |
| Panics crossing the FFI boundary | `catch_unwind` in every exported function, or `panic = "abort"` and accept the crash |
| Following an old egui or Tauri 1 tutorial | Check the version the tutorial targets against your `Cargo.lock` |
| Async everywhere | Only use tokio where you have real concurrency |
| Huge `target/` folder and slow builds | `cargo clean` old projects, use a Dev Drive, trim features |
| Rolling your own crypto in Rust "because it's safe" | Memory safety isn't cryptographic correctness. Use audited crates |
| `static mut` globals | Error in 2024 edition; use `OnceLock`/`LazyLock`/atomics |
| Returning `Vec<u8>` of secrets with no wipe | Wrap in `zeroize::Zeroizing` or `secrecy::SecretBox`; copies made for FFI need wiping too |
| Forgetting `--locked` in CI | `Cargo.lock` silently changes and CI tests different code than you shipped |
| One giant crate for core + CLI + FFI | A workspace with `seal-core`, `seal-cli`, `seal-ffi` keeps unsafe code in one small crate |

## FAQ

**Should a Windows tray utility (clipboard history, audio switcher, focus timer) be written in Rust?**
No. The UI, tray and settings are faster to build in C# with WPF or WinUI, and Win32 APIs are easy to reach with P/Invoke. Use Rust only for a part that clearly benefits, such as an encryption or parsing core; see [[Language Picker for App Makers]].

**Is Rust 1.100 actually out, and do I need it?**
Secondary sources report it on 2026-11-12, but the official blog post wasn't confirmed as of 2026-11-28. Nothing in this note needs it: the 2024 edition (1.85+) is the real baseline, so pin whatever stable you tested with in `rust-toolchain.toml`.

**`anyhow` or `thiserror`?**
`thiserror` in libraries (callers can `match` on your error enum), `anyhow` in binaries (CLI, Tauri backend) where you only need a message and context. Mixing both in one workspace is normal.

**How do I stop fighting the borrow checker in my first month?**
Store owned data in structs, take `&str`/`&[T]` in function parameters, clone freely in non-hot code, and use indices into a `Vec` instead of object graphs. Most errors in the table above go away with those four habits.

**Tauri or egui for a small Rust GUI?**
Tauri 2 when the UI needs to look polished or you already have web skills; egui when it's an internal tool or debug panel and you want one language. For a shipped Windows product with a tray icon, C# is still the default ([[Windows Desktop Stack Picks]]).

**How do I call a Rust DLL from C# without crashes?**
Export `extern "C"` functions with blittable arguments, catch panics, return status codes, and export a free function for every buffer you hand out. The C# half is in [[Native Interop - P-Invoke, C++ and Native AOT]] and [[Cookbook - Win32 and P-Invoke for Desktop Apps]].

**Can Rust code run in a browser extension too?**
Yes, compile the same core to Wasm with wasm-bindgen; see [[WebAssembly for App Developers]]. Keep the core free of `std::fs` and threads so it compiles for both targets.

**How do I keep dependencies safe?**
Commit `Cargo.lock`, build with `--locked`, run `cargo audit` and `cargo deny check` in CI, and keep the dependency list short. Broader rules are in [[Dependency and Supply-Chain Hygiene]].

## Unverified / changes fast

- Rust 1.100 (2026-11-12) and its features come from Phoronix, not the official blog (**unverified**).
- The exact eframe 0.36 app trait signature (**unverified**); check the template.
- csbindgen/uniffi C# support, cargo-dist commands and crates.io trusted publishing details (**unverified**).
- winget package IDs are from memory.
- Cargo min-publish-age setting in 1.100 (single secondary source, **unverified**).
- The worked example's crate APIs (`argon2::Params::new`, `XChaCha20Poly1305`, `rand_core` feature names) are written from memory of recent versions; check docs.rs for the versions `cargo add` picks.

## Real-world references

- [[Reference Repos - Security and Password Apps]]: security app codebases (encryptors, authenticators, password managers) to compare file formats and key handling against.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: ripgrep, bat and fd as examples of well-structured Rust CLIs.
- [[Official Documentation Directory]]: where the Rust, Tauri and crate docs live, and which have llms.txt.
- [[Template - Tauri 2 Desktop App]]: project skeleton for Path A.
- [[Secure Coding Quick Checks by Stack]]: Rust-specific checks (unsafe, FFI, secrets).
- [[Reading List - Books for App and Game Developers]]: book picks, including security and design reading that applies to a Rust core.
- The Rust Book and std docs: https://doc.rust-lang.org/book/ and https://doc.rust-lang.org/std/
- Cargo Book: https://doc.rust-lang.org/cargo/ ; Rustonomicon (unsafe and FFI): https://doc.rust-lang.org/nomicon/

## Sources

- https://blog.rust-lang.org/2025/02/20/Rust-1.85.0/ — 2024 edition stable in 1.85 (checked 2026-11)
- https://doc.rust-lang.org/edition-guide/rust-2024/index.html — 2024 edition changes list (checked 2026-11)
- https://blog.rust-lang.org/2026/05/28/Rust-1.96.0/ — 1.96.0 release (checked 2026-11)
- https://blog.rust-lang.org/2026/03/05/Rust-1.94.0 — Cargo TOML 1.1 (checked 2026-11)
- https://phoronix.com/news/Rust-1.100-Released — 1.100 claims (secondary, checked 2026-11)
- https://v2.tauri.app/release/tauri/v2.12.0/ — Tauri 2.12.0 (checked 2026-11)
- https://v2.tauri.app/de/release/tauri/v2.12.6/ — Tauri 2.12.6 (checked 2026-11)
- https://docs.rs/crate/eframe/latest — eframe current version (checked 2026-11)
- https://newreleases.io/project/github/emilk/egui/release/0.34.0 — 0.34 entry point change (checked 2026-11)
- https://newreleases.io/project/github/emilk/egui/release/0.36.2 — 0.36.2 exists (checked 2026-11)
- https://phoronix.com/news/Rust-1.100-Released and https://www.fosslinux.com/163936/rust-1-100-never-type-stabilized.htm — 1.100 date, never type, Allocator API, Cargo unused-dependency reporting (secondary, checked 2026-11-28)
- https://smartscope.blog/en/blog/rust-1-100-0-never-type-stabilized-cargo-2026/ — Cargo min-publish-age claim (secondary, single source, checked 2026-11-28)

## Related

- [[Languages & Tooling MOC]]
- [[Native Interop - P-Invoke, C++ and Native AOT]]
- [[C++ for Apps - CMake, vcpkg and When to Use It]]
- [[Go for Tools and CLIs]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Windows Desktop Stack Picks]]
- [[Web and Desktop Frameworks]]
- [[Tray Startup Single Instance and Hotkeys]]
- [[CLI Tools Build Guide]]
- [[Package Managers and Build Tools]]
- [[Property-Based Testing and Fuzzing]]
- [[WebAssembly for App Developers]] (Rust to Wasm with wasm-bindgen and WASI components)
- [[Test Runners per Language Compared]] (cargo test, nextest, llvm-cov)

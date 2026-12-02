---
created: 2026-11-28
updated: 2026-12-01
tags: [software, languages, webassembly, wasm, wasi, rust, blazor]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "When WebAssembly is worth it and how to ship it: Rust to Wasm with wasm-bindgen and wasm-pack for web tools, C# to Wasm with Blazor, JSExport and componentize-dotnet, the WASI 0.2/0.3 component model with WIT, Wasm as a plugin sandbox in a .NET app, sizes, debugging and the common errors."
use-when: ["speeding up a CPU-heavy part of a web tool", "reusing a Rust or C# library in the browser", "deciding between Blazor WebAssembly and a TypeScript front end", "building a plugin system that runs untrusted code safely", "writing a WASI component or edge function", "fixing a .wasm file that won't load"]
stack: [webassembly, wasi, rust, wasm-bindgen, wasm-pack, csharp, blazor, dotnet, wasmtime, typescript]
level: advanced
verified: 2026-11-28
---

# WebAssembly for App Developers

WebAssembly (Wasm) is a compact binary format that browsers and standalone runtimes run at near-native speed in a sandbox. For an app maker it has three real uses: **fast code inside a web page**, **one library shared between web, desktop and server**, and **safe plugins** that can't touch the host unless you allow it. This note covers Rust and C# as source languages, because those are the two this vault uses. For Rust basics see [[Rust for App Developers]]; for web stack choice see [[Choosing a Web Stack in 2026]].

> [!summary] TL;DR
> - **Worth it** for CPU-bound, data-in/data-out work (image and audio processing, parsing, compression, diffing, simulations, codecs) and for reusing an existing Rust/C++/C# library on the web. **Not worth it** for ordinary UI, CRUD pages or code that calls the DOM all the time; TypeScript is faster to build and often just as fast.
> - **Rust → browser:** `wasm32-unknown-unknown` + **wasm-bindgen** (+ **wasm-pack** or `wasm-bindgen-cli`), then import the generated ES module from Vite. Output is tens to hundreds of KB.
> - **C# → browser:** **Blazor WebAssembly** for a whole C# UI, or the `wasmbrowser` template with `[JSExport]` to call C# from a TS app. Expect **megabytes** of download; fine for tools, poor for landing pages.
> - **Outside the browser:** the **component model** with **WIT** interfaces. **WASI 0.2** (2024) is widely supported; **WASI 0.3.0** (ratified 2026-06-11) adds native `async`, `stream<T>` and `future<T>`. Rust targets `wasm32-wasip2`; C# uses **componentize-dotnet** (still preview, 0.8.0).
> - For **plugins in a .NET desktop app**, embed a runtime (Wasmtime or Extism) and give plugins only the functions you export. That is the safest way to run third-party code ([[Plugin and Extension Architectures]]).

## Use this note when

- A web tool is slow in JavaScript and profiling shows hot computation, not network or layout.
- You have Rust or C# logic (licence-key validation, file parsing, a game rule engine) you'd like to run in the browser too.
- You want user-written plugins without giving them full access to the PC.
- **Read instead:** [[Web Performance and Core Web Vitals]] if the slowness is loading or layout; [[TypeScript Essentials for Apps]] for the JS side; [[Native Interop - P-Invoke, C++ and Native AOT]] for calling native code from a desktop C# app (faster than Wasm when you trust the code); [[Cross-Platform Desktop Frameworks Compared]] for Tauri vs Electron.

## The landscape (checked 2026-11-28)

| Piece | What it is | State |
|---|---|---|
| **Core Wasm** | The instruction set browsers run | Wasm 3.0 finished in 2025 (GC, memory64, exception handling, tail calls) per webassembly.org (**unverified** exact date). All evergreen browsers run 2.0 features |
| **wasm-bindgen** | Rust ↔ JS glue generator | Moved from the archived `rustwasm` org to its own `wasm-bindgen` GitHub org with extra maintainers (Rust blog, 2025-07-21) |
| **wasm-pack** | Wrapper that builds, runs wasm-bindgen and makes an npm package | Was not moved with wasm-bindgen; a forum post says a new maintainer took it on (**unverified**). Still works; `wasm-bindgen-cli` directly is the fallback |
| **Trunk** | Bundler for full Rust web apps (Leptos, Yew, egui web) | Active (**unverified** version) |
| **WASI 0.2** | System interface + component model, released 2024 | Supported by Wasmtime, jco, Spin, wasmCloud and others |
| **WASI 0.3** | Native async in the component model | 0.3.0 released 2026-06-11; 0.3.1 (adds `map<K, V>`) 2026-08-06. Wasmtime 46 ships it with component-model async on by default; jco supports all of 0.3 |
| **Rust targets** | `wasm32-unknown-unknown` (browser), `wasm32-wasip1` (old WASI), `wasm32-wasip2` (components) | Rust project goal for 2026 covers better wasm-component support |
| **Blazor WebAssembly** | C# UI running on .NET's Wasm runtime | Current in .NET 10 LTS and .NET 11 (`Microsoft.AspNetCore.Components.WebAssembly` 11.0.0 on NuGet) |
| **componentize-dotnet** | Builds C# into WASI components via NativeAOT-LLVM | 0.8.0-preview00011 on NuGet; needs the .NET 10+ SDK |
| **Runtimes** | Wasmtime, Wasmer, WAMR, jco (JS), browsers | Wasmtime is the reference for components |
| **Node.js 26 (checked locally 2026-11-28)** | V8 14.6 in Node 26.13.1 | `WebAssembly.Suspending` exists, so **JSPI** (JavaScript Promise Integration: let synchronous Wasm call async JS) is available without a flag in Node 26. Browser JSPI status varies (**unverified** per browser) |
| **Bun 1.4 / Deno 2.9** | Both run Wasm modules and wasm-bindgen `--target web` output | Bun's 2026-08-20 Rust rewrite and Deno 2.9 don't change the Wasm API surface as far as their release posts say (**unverified** detail) |
Update 2026-12-01: secondary reports of **Rust 1.100 (2026-11-12)** say the **`wasm32-wasip3`** target was promoted to **Tier 2** (prebuilt standard library via `rustup target add wasm32-wasip3`). The official release post wasn't retrieved, so treat it as **unverified**; `wasm32-wasip2` stays the safe choice for hosts that only speak WASI 0.2.

## Decision guide

| If… | Then |
|---|---|
| The page is mostly forms, lists, dashboards | TypeScript. No Wasm |
| One function takes >50 ms in JS on typical input (resize 20 MP images, parse a 50 MB log, run a solver) | Rust → Wasm module called from TS, run in a Web Worker |
| You already have the logic in Rust (e.g. a Tauri backend or CLI) | Compile the same crate to Wasm for the web version |
| You want an entire C# internal tool in the browser and don't mind a 3–10 MB first load | Blazor WebAssembly |
| A TS app needs one C# library (shared validation, a pricing engine) | `wasmbrowser` + `[JSExport]`, or port the code to TS if it's small |
| Plugins written by users or third parties | Wasm components + Wasmtime/Extism host with a tiny WIT interface |
| Edge functions (Cloudflare Workers, Fastly, Spin) | Rust → `wasm32-wasip2` or the platform's SDK |
| Crypto in the browser | **WebCrypto first.** Wasm crypto only via a reviewed library, never your own ([[Crypto Libraries - Don't Roll Your Own]]) |

**Rule of thumb on speed:** Wasm is usually 1–2× native speed and can be 2–10× faster than JS for tight numeric loops, but **crossing the JS ↔ Wasm boundary costs**. Pass big buffers once, do lots of work, return once. Chatty calls with strings in each direction can be slower than plain JS.

## Rust → browser with wasm-bindgen

### Setup

Not run — check before use.
```powershell
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked          # or: cargo install wasm-bindgen-cli --locked (version must match the crate)
cargo new --lib imgtools
```

Not run — check before use. Versions are placeholders; keep `wasm-bindgen` the same in the crate and any CLI.
```toml
# imgtools/Cargo.toml
[package]
name = "imgtools"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]      # cdylib for Wasm, rlib so native tests still work

[dependencies]
wasm-bindgen = "0.2"
console_error_panic_hook = "0.1"

[profile.release]
opt-level = "z"        # smaller; try "s" or 3 and measure
lto = true
codegen-units = 1
panic = "abort"
```

Not run — check before use.
```rust
// imgtools/src/lib.rs
use wasm_bindgen::prelude::*;

#[wasm_bindgen(start)]
pub fn init() {
    // Turn Rust panics into readable console errors instead of "unreachable executed"
    console_error_panic_hook::set_once();
}

/// Convert RGBA pixels to greyscale in place. `pixels` is the ImageData buffer.
#[wasm_bindgen]
pub fn greyscale(pixels: &mut [u8]) {
    for px in pixels.chunks_exact_mut(4) {
        let y = (0.2126 * px[0] as f32 + 0.7152 * px[1] as f32 + 0.0722 * px[2] as f32) as u8;
        px[0] = y;
        px[1] = y;
        px[2] = y;
    }
}

#[wasm_bindgen]
pub struct Histogram {
    bins: Vec<u32>,
}

#[wasm_bindgen]
impl Histogram {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Histogram {
        Histogram { bins: vec![0; 256] }
    }

    pub fn add(&mut self, pixels: &[u8]) {
        for px in pixels.chunks_exact(4) {
            self.bins[px[0] as usize] += 1;
        }
    }

    /// Returns a copy as a Uint32Array on the JS side.
    pub fn bins(&self) -> Vec<u32> {
        self.bins.clone()
    }
}
```

Not run — check before use.
```powershell
cd imgtools
wasm-pack build --release --target web --out-dir ../web/src/wasm/imgtools
# produces imgtools.js (ES module glue), imgtools_bg.wasm, imgtools.d.ts
```

Not run — check before use.
```ts
// web/src/grey.worker.ts : run in a Web Worker so the UI thread stays smooth
import init, { greyscale } from "./wasm/imgtools/imgtools.js";

const ready = init(); // fetches and instantiates imgtools_bg.wasm once

self.onmessage = async (e: MessageEvent<ImageData>) => {
  await ready;
  const img = e.data;
  greyscale(img.data as unknown as Uint8Array); // wasm-bindgen copies in and back for &mut [u8]
  (self as unknown as Worker).postMessage(img, [img.data.buffer]);
};
```

Not run — check before use.
```ts
// web/src/main.ts
const worker = new Worker(new URL("./grey.worker.ts", import.meta.url), { type: "module" });
worker.onmessage = (e: MessageEvent<ImageData>) => ctx.putImageData(e.data, 0, 0);
worker.postMessage(ctx.getImageData(0, 0, canvas.width, canvas.height));
```

`--target` options: `web` (native ES modules, works with Vite), `bundler` (for webpack-style bundlers), `nodejs`, `no-modules`. For Vite, `web` plus the worker pattern above is the least fuss.

### Making it smaller

| Step | Typical saving |
|---|---|
| `opt-level = "z"`, `lto = true`, `codegen-units = 1`, `panic = "abort"` | 20–50% |
| `wasm-opt -Oz` (Binaryen; wasm-pack runs it by default in release) | 10–20% |
| Avoid `format!`-heavy code and big dependencies (regex, serde_json) in the Wasm crate | Often the largest win |
| Serve with Brotli | 60–70% over the wire |
| Check with `twiggy top imgtools_bg.wasm` | Shows what's big |

## C# → browser

### Option A: Blazor WebAssembly (whole UI in C#)

Not run — check before use.
```powershell
dotnet new blazorwasm -o ToolUi
cd ToolUi
dotnet watch                                   # dev server with hot reload
dotnet publish -c Release                      # static files in bin/Release/net10.0/publish/wwwroot
```

| Setting (`.csproj`) | Effect |
|---|---|
| `<RunAOTCompilation>true</RunAOTCompilation>` | Compiles IL to Wasm ahead of time: faster CPU work, **bigger** download, slow builds (needs `wasm-tools` workload) |
| `<InvariantGlobalization>true</InvariantGlobalization>` | Drops ICU data; smaller if you don't need culture formatting |
| `<WasmEnableThreads>true</WasmEnableThreads>` | Multithreading (needs COOP/COEP headers; still marked experimental in some versions, **unverified**) |
| Trimming | On by default for Blazor WASM publish; watch for trim warnings on reflection-heavy libraries |

Use Blazor WASM for internal tools, admin panels and companion web apps where users come back often (files are cached). Avoid it for marketing pages and SEO ([[SEO and Metadata]]). .NET 11 adds a `<BasePath />` component and a new dev server for standalone Blazor WASM (ASP.NET Core 11 release notes).

### Option B: C# library called from a TypeScript app

Not run — check before use.
```powershell
dotnet workload install wasm-tools
dotnet new wasmbrowser -o PricingWasm      # template name from .NET 8+; check `dotnet new list wasm`
```

Not run — check before use. Requires `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` in the project, as the template sets.
```csharp
// PricingWasm/Pricing.cs
using System.Runtime.InteropServices.JavaScript;

public static partial class Pricing
{
    [JSExport]
    public static double FinalPrice(double basePrice, double discount)
        => Math.Max(0, Math.Round(basePrice * (1 - discount), 2));

    [JSImport("globalThis.console.log")]
    internal static partial void Log(string message);
}
```

Not run — check before use.
```js
// main.js (generated by the template, trimmed)
import { dotnet } from "./_framework/dotnet.js";

const { getAssemblyExports, getConfig } = await dotnet.create();
const exports = await getAssemblyExports(getConfig().mainAssemblyName);
console.log(exports.Pricing.FinalPrice(100, 0.1)); // 90
```

The runtime still downloads (~2 MB+ compressed, **unverified** for .NET 10/11). If the shared code is a few hundred lines, porting to TypeScript is often cheaper for users.

## Outside the browser: WASI and the component model

A **component** is a Wasm module with a typed interface written in **WIT** (Wasm Interface Type). Hosts in any language can call it without hand-written glue, and it can only use the capabilities (files, network, clocks) the host grants.

| Version | Key addition | Use today? |
|---|---|---|
| WASI 0.1 (preview 1) | POSIX-like file and clock calls, no components | Legacy; `wasm32-wasip1` |
| WASI 0.2 | Component model, WIT, `wasi:http`, `wasi:cli`, `wasi:io` streams | Yes, broadest support |
| WASI 0.3 | `async func` in WIT, `stream<T>`, `future<T>`; `wasi:io` removed in favour of native streams | Yes on Wasmtime 46+ and jco; check your host. Migration guide on component-model.bytecodealliance.org |

### A plugin interface in WIT

Not run — check before use.
```wit
// wit/plugin.wit
package myapp:plugin@0.1.0;

interface host {
  log: func(message: string);
}

interface filter {
  record item { name: string, price-pence: u32, tags: list<string> }
  // return only the items the plugin keeps
  apply: func(items: list<item>) -> list<item>;
}

world plugin {
  import host;
  export filter;
}
```

### Rust plugin targeting WASI 0.2

Not run — check before use. Uses the `wit-bindgen` crate's `generate!` macro; crate version and macro options **unverified**.
```rust
// plugin/src/lib.rs
wit_bindgen::generate!({ world: "plugin", path: "../wit" });

use exports::myapp::plugin::filter::{Guest, Item};
use myapp::plugin::host;

struct CheapOnly;

impl Guest for CheapOnly {
    fn apply(items: Vec<Item>) -> Vec<Item> {
        host::log(&format!("filtering {} items", items.len()));
        items.into_iter().filter(|i| i.price_pence < 500).collect()
    }
}

export!(CheapOnly);
```

Not run — check before use.
```powershell
rustup target add wasm32-wasip2
cargo build --release --target wasm32-wasip2      # output: target/wasm32-wasip2/release/plugin.wasm (a component)
wasm-tools component wit target/wasm32-wasip2/release/plugin.wasm   # print its interface to check
```

### C# component with componentize-dotnet

Not run — check before use. Preview tooling; template and package names from NuGet (`BytecodeAlliance.Componentize.DotNet.Templates`).
```powershell
dotnet new install BytecodeAlliance.Componentize.DotNet.Templates
dotnet new componentize.wasi.cli -o HelloComponent      # template short name unverified; run `dotnet new list componentize`
cd HelloComponent
dotnet build
wasmtime run bin/Debug/net10.0/wasi-wasm/native/HelloComponent.wasm   # output path unverified
```

It wraps NativeAOT-LLVM, wit-bindgen, wasm-tools and the WASI SDK; library components export functions defined in WIT. Treat it as experimental for anything you sell.

## Wasm plugins in a .NET desktop app

| Host library | Model | Notes |
|---|---|---|
| **Wasmtime** (.NET bindings, NuGet `Wasmtime`) | Core modules; component support in .NET bindings **unverified** | Reference runtime, fuel and epoch limits for runaway plugins |
| **Extism** (.NET SDK) | Its own simple plugin ABI over core Wasm; plugin PDKs for Rust, Go, JS, C# and more | Easiest path to "plugins in any language" |
| jco (in an Electron/Node app) | Full components, WASI 0.3 | For JS hosts |

What a plugin host must do regardless of library:

- Grant **nothing** by default: no file system, no network, no environment. Pass data in, get data out.
- Limit **CPU** (fuel or epoch interruption) and **memory** (max pages) so a bad plugin can't hang the app.
- Run plugins off the UI thread and time them out.
- Sign or hash plugin files you distribute, and show users where a plugin came from ([[Secure Auto-Update and Supply-Chain Safety]]).

More on plugin API design in [[Plugin and Extension Architectures]].

## Debugging

| Problem | Tool |
|---|---|
| Rust panic shows `RuntimeError: unreachable` | `console_error_panic_hook`; build dev profile for symbols |
| Step through Rust in Chrome | "C/C++ DevTools Support (DWARF)" Chrome extension + debug build (**unverified** current extension name) |
| Blazor | `dotnet watch`, browser DevTools; VS/VS Code/Rider can debug Blazor WASM |
| Size | `twiggy top`, `wasm-objdump -h` |
| Interface of a component | `wasm-tools component wit file.wasm` |
| Performance | Browser Performance panel; Wasm frames show function names if the name section is kept |

## Common errors and fixes

| Error | Cause | Fix |
|---|---|---|
| `WebAssembly.instantiateStreaming(): Incorrect response MIME type. Expected 'application/wasm'` | Server sends `.wasm` as `application/octet-stream` | Configure the host for `application/wasm` (most static hosts do; check custom servers) |
| `it looks like the Rust project used to create this wasm file was linked against version X of wasm-bindgen but this binary is version Y` | CLI and crate versions differ | Install the matching `wasm-bindgen-cli`, or pin the crate |
| `the wasm*-unknown-unknown targets are not supported by default` from `getrandom` | `getrandom` 0.3 needs a backend chosen for the browser | Enable its `wasm_js` feature and set `RUSTFLAGS='--cfg getrandom_backend="wasm_js"'` (check the getrandom README for your version) |
| `std::thread::spawn` panics / `SharedArrayBuffer is not defined` | Threads need cross-origin isolation | Send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`, or avoid threads and use several Workers |
| `RuntimeError: memory access out of bounds` | Using a JS view after Wasm memory grew, or a bug in unsafe code | Re-create `Uint8Array` views after calls that may allocate |
| Blazor: "Failed to find a valid digest in the 'integrity' attribute" | Stale cached files or a CDN rewriting them | Hard refresh; stop the CDN from modifying `_framework/` files; bump the deploy |
| Blazor app very slow to start | Large download, no compression, AOT off for heavy work | Brotli pre-compression, trim, lazy-load assemblies, consider AOT |
| `wasmtime: component imports instance wasi:io/...` mismatch | Built against a different WASI version than the host supports | Rebuild for the host's WASI version (0.2 vs 0.3) |
| `Refused to compile or instantiate WebAssembly module because 'wasm-unsafe-eval' is not an allowed source` (extension or strict-CSP site) | CSP blocks Wasm compilation | Add `'wasm-unsafe-eval'` to `script-src`. In an MV3 extension: `"content_security_policy": { "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" }` |
| `import() is disallowed on ServiceWorkerGlobalScope` | Dynamic `import()` of the glue in an MV3 service worker | Use a static `import` at the top of the worker and call `init()` with `chrome.runtime.getURL(...)` for the `.wasm` path |
| `TypeError: WebAssembly.instantiate(): Argument 0 must be a buffer source` | Passed a `Response` or a path string to an API that wants bytes | Use `instantiateStreaming(fetch(url))` or `await (await fetch(url)).arrayBuffer()` |
| `LinkError: import object field 'xyz' is not a Function` | Glue JS and `.wasm` from different builds (stale cache, two copies) | Rebuild both together; add a content hash to the file names |
| `cargo build --target wasm32-unknown-unknown` fails in a crate that uses `std::fs`/`std::time::Instant` | No OS in the browser target | Put IO behind a trait in the core crate; use `web-time` or JS `performance.now()` for timing |

## Worked example

**Goal:** a 2FA authenticator has a Rust **core** (parse the encrypted backup file, derive the key with Argon2id, decrypt the accounts, generate TOTP codes, match accounts to sites). The desktop app calls it natively; the MV3 browser extension should run the *same* crate as Wasm, so the file format and crypto are implemented once. This is the plan an AI should follow, step by step.

### Step 1: split the crate so the core never touches the OS

Not run — check before use. Versions are placeholders.

```text
authenticator/
  core/            # pure Rust: no std::fs, no threads, no Instant. Bytes in, bytes out.
    Cargo.toml     # deps: argon2, chacha20poly1305, serde, zeroize
  core-wasm/       # thin wasm-bindgen wrapper, crate-type = ["cdylib"]
  core-ffi/        # thin C ABI wrapper for the C# app (see the Native Interop note)
```

```toml
# core-wasm/Cargo.toml
[package]
name = "otp-core-wasm"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
otp-core = { path = "../core" }
wasm-bindgen = "0.2"
getrandom = { version = "0.3", features = ["wasm_js"] }   # browser RNG via crypto.getRandomValues
console_error_panic_hook = "0.1"

[profile.release]
opt-level = "s"     # Argon2 is hot: measure "s" vs 3 rather than "z"
lto = true
codegen-units = 1
panic = "abort"
```

### Step 2: a small, coarse API (one call per user action)

Not run — check before use.

```rust
// core-wasm/src/lib.rs
use wasm_bindgen::prelude::*;

#[wasm_bindgen(start)]
pub fn start() { console_error_panic_hook::set_once(); }

/// Unlocks the account store. Holds the derived key inside Wasm memory; JS only sees a handle.
#[wasm_bindgen]
pub struct Session { inner: otp_core::Session }

#[wasm_bindgen]
impl Session {
    /// `file` is the whole encrypted backup file, `passphrase` the unlock passphrase (UTF-8).
    #[wasm_bindgen(constructor)]
    pub fn unlock(file: &[u8], passphrase: &str) -> Result<Session, JsError> {
        let inner = otp_core::Session::unlock(file, passphrase.as_bytes())
            .map_err(|e| JsError::new(&e.to_string()))?;
        Ok(Session { inner })
    }

    /// Returns JSON for the accounts whose site matches `origin` (no seeds included).
    pub fn matches(&self, origin: &str) -> String { self.inner.matches_json(origin) }

    /// Computes one current TOTP code on demand, right before the extension fills it.
    pub fn code(&self, account_id: &str) -> Result<String, JsError> {
        self.inner.code(account_id).map_err(|e| JsError::new(&e.to_string()))
    }

    /// Wipes the key (zeroize) and drops the session. Call on lock and on idle timeout.
    pub fn lock(self) {}
}
```

```powershell
$env:RUSTFLAGS = '--cfg getrandom_backend="wasm_js"'   # check the getrandom README for your version
wasm-pack build core-wasm --release --target web --out-dir ../extension/src/wasm
```

### Step 3: load it in the MV3 service worker

Not run — check before use.

```json
// manifest.json (excerpt)
{
  "manifest_version": 3,
  "background": { "service_worker": "background.js", "type": "module" },
  "content_security_policy": {
    "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
  },
  "web_accessible_resources": []
}
```

```ts
// background.ts: static import (dynamic import() is not allowed in service workers)
import init, { Session } from "./wasm/otp_core_wasm.js";

const ready = init({ module_or_path: chrome.runtime.getURL("wasm/otp_core_wasm_bg.wasm") });
let session: Session | undefined;

export async function unlock(file: Uint8Array, passphrase: string) {
  await ready;
  session?.lock();
  session = new Session(file, passphrase); // Argon2id runs here: expect hundreds of ms
}
```

The `init({ module_or_path })` object form is the newer wasm-bindgen signature; older versions take the URL directly (**unverified** which version switched). Keep the `.wasm` out of `web_accessible_resources` so web pages can't fetch it.

### Step 4: remember the memory rule

Ran with Node 26.13.1 on 2026-11-28.

```js
// stale-view.mjs: why "memory access out of bounds" / empty buffers happen after Wasm memory grows
const mem = new WebAssembly.Memory({ initial: 1, maximum: 16 }); // 1 page = 64 KiB
let view = new Uint8Array(mem.buffer);
console.log("before grow:", view.length);          // 65536
mem.grow(1);                                        // what a Rust Vec push or wasm-bindgen alloc can trigger
console.log("old view after grow:", view.length);  // 0: the old ArrayBuffer is detached
view = new Uint8Array(mem.buffer);                  // re-create views after any call that may allocate
console.log("new view:", view.length);              // 131072
console.log("JSPI (WebAssembly.Suspending) available:", typeof WebAssembly.Suspending === "function");
```

Output: `before grow: 65536`, `old view after grow: 0`, `new view: 131072`, `JSPI (WebAssembly.Suspending) available: true`. Argon2id with a 64 MiB memory cost grows Wasm memory by about 1,000 pages during unlock, so any view you held from before is dead afterwards.

### Step 5: test both builds from the same tests

Not run — check before use.

```powershell
cargo test -p otp-core                                   # native, fast
wasm-pack test --node core-wasm                          # same logic inside Wasm on Node
```

Add a golden-file test: a backup created by the desktop app must unlock in the Wasm build and produce identical `matches()` JSON and the same `code()` for a fixed clock. That one test catches endianness, UTF-8 and serde-feature drift between builds.

### Step 6: check the trade-offs before shipping

| Check | Target |
|---|---|
| `.wasm` size after `wasm-opt` + Brotli | under 300 KB for core + Argon2 + ChaCha20-Poly1305 (estimate, **unverified**) |
| Unlock time (Argon2id, your chosen params) | under 1 s on a mid laptop in Chrome; Wasm is typically slower than native here, so tune params on the slowest target, not the desktop (**unverified** ratio) |
| Secrets in JS | Only the current 6-digit code, only for the fill; never the seed or the derived key |
| Review | Crypto crates are reviewed libraries ([[Crypto Libraries - Don't Roll Your Own]]); the wrapper is human-reviewed, not AI-merged |

## What great looks like

A Wasm module is ready to ship when:

- [ ] There's a **profile showing the JS version was too slow** (or the code already exists in Rust/C#), written down with numbers.
- [ ] The **boundary is coarse**: one call per user action or per frame, large inputs passed as `Uint8Array`/`&[u8]`, results returned once.
- [ ] Heavy calls run in a **Web Worker** (browser) or off the event loop (Node), never on the UI thread.
- [ ] The core crate is **OS-free and tested natively** (`cargo test`), with the same tests or golden files run against the Wasm build (`wasm-bindgen-test` or a Node test that loads the module).
- [ ] The release build is **size-optimised** (`opt-level = "s"` or `"z"`, `lto = true`, `codegen-units = 1`, `panic = "abort"` where acceptable, `wasm-opt -Oz`) and the shipped `.wasm` size is tracked in CI.
- [ ] Served with `Content-Type: application/wasm`, long cache headers with a **content hash in the file name**, and a CSP that allows `'wasm-unsafe-eval'` and nothing broader.
- [ ] Panics become readable errors (`console_error_panic_hook` in debug builds; `Result<_, JsError>` across the boundary).
- [ ] No secrets or final authorisation decisions live in the module.

## Idiomatic vs AI-typical Wasm code

Not run — check before use.

```rust
// AI-typical: chatty, string-heavy API, panics on bad input
#[wasm_bindgen]
pub fn get_pixel(data: Vec<u8>, width: u32, x: u32, y: u32) -> String {
    let i = ((y * width + x) * 4) as usize;
    format!("{},{},{},{}", data[i], data[i + 1], data[i + 2], data[i + 3]) // copies the whole image per call!
}
```

```rust
// Idiomatic: one call per operation, borrow the buffer, mutate in place, return a Result
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn grayscale_in_place(rgba: &mut [u8]) -> Result<(), JsError> {
    if rgba.len() % 4 != 0 {
        return Err(JsError::new("buffer length must be a multiple of 4"));
    }
    for px in rgba.chunks_exact_mut(4) {
        // integer luma approximation, no floats needed
        let y = ((px[0] as u32 * 77 + px[1] as u32 * 150 + px[2] as u32 * 29) >> 8) as u8;
        px[0] = y; px[1] = y; px[2] = y;
    }
    Ok(())
}
```

```ts
// worker.ts — call once per image, off the main thread
import init, { grayscale_in_place } from "./pkg/imagetools.js";
await init();
self.onmessage = (e: MessageEvent<ImageData>) => {
  const img = e.data;
  grayscale_in_place(new Uint8Array(img.data.buffer)); // wasm-bindgen copies in and back out for &mut [u8]
  self.postMessage(img, [img.data.buffer]);            // transfer, don't clone
};
```

| AI-typical | Idiomatic | Why |
|---|---|---|
| A function per pixel/row/item called from a JS loop | One function that processes the whole buffer | Boundary crossings dominate |
| Returning formatted `String`s | Numbers, typed arrays, or `serde-wasm-bindgen` objects for structured results | String encoding/decoding costs on every call |
| `unwrap()` on input | `Result<T, JsError>` | A panic aborts the module instance; JS sees an opaque `unreachable` error |
| Target `wasm32-wasi` | `wasm32-wasip1` (old) or `wasm32-wasip2` (components) | The `wasm32-wasi` target name was removed from Rust (in 1.84 per memory, **unverified** version) |
| Calling Wasm from the React render path | Worker + message passing | Keeps the UI responsive |
| Bundling the `.wasm` as base64 inside JS | Separate `.wasm` file loaded with `WebAssembly.instantiateStreaming` (what wasm-bindgen's `init` uses) | Streaming compilation, smaller transfer |
| `getrandom` with default features for the browser | Enable its JS backend (`wasm_js` feature / cfg in getrandom 0.3) | Otherwise the build fails or panics at runtime |

## Common AI mistakes with WebAssembly

| Mistake | Symptom | Fix |
|---|---|---|
| Forgetting `crate-type = ["cdylib", "rlib"]` | No `.wasm` produced, or tests can't link | Set both in `[lib]` |
| Mixing wasm-bindgen crate and CLI versions | "rust Wasm file schema version" mismatch error | Pin `wasm-bindgen = "=X.Y.Z"` and install the same CLI version |
| `--target bundler` output used without a bundler | Import errors in the browser | `--target web` for plain ES modules; `bundler` only with Vite/webpack |
| Using `std::time::Instant` or threads in browser Wasm | Panic "time not implemented on this platform" | `web-time`/`js-sys::Date`, or Web Workers explicitly |
| Assuming the module can read files or the network | Compile errors or missing imports | Pass data in from JS; use `fetch` on the JS side |
| Sharing one Wasm instance across Workers | Doesn't work without threads/shared memory | One instance per Worker |
| Claiming Wasm protects licence logic | It decompiles readily | Server-side checks |

## Second worked example - one Rust rules engine for a Discord Activity client and its server

**Goal:** a turn-based mini-game played inside a **Discord Activity** (an embedded web app; see [[Discord Activities, User Apps and the Embedded App SDK]]). The browser client must show legal moves instantly, and the Node server must validate every move so players can't cheat. Writing the rules twice (TS client + server) invites drift, so the rules live in one Rust crate compiled to Wasm and loaded by both. This rotates away from the browser-extension example above.

Layout:

```text
rules/            Rust crate: pure game logic, no I/O
  Cargo.toml
  src/lib.rs
web/              Vite + TS Activity client, loads rules/pkg-web
server/           Node 26 server, loads rules/pkg-node
```

Not run — check before use.

```toml
# rules/Cargo.toml
[package]
name = "rules"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
wasm-bindgen = "0.2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"

[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
```

```rust
// rules/src/lib.rs
use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

#[derive(Serialize, Deserialize, Clone)]
pub struct State { pub board: [u8; 9], pub turn: u8 }   // tiny example: tic-tac-toe

#[derive(Deserialize)]
pub struct Move { pub player: u8, pub cell: usize }

pub fn apply(state: &State, mv: &Move) -> Result<State, String> {
    if mv.player != state.turn { return Err("not your turn".into()); }
    if mv.cell >= 9 || state.board[mv.cell] != 0 { return Err("illegal cell".into()); }
    let mut next = state.clone();
    next.board[mv.cell] = mv.player;
    next.turn = if mv.player == 1 { 2 } else { 1 };
    Ok(next)
}

/// JSON in, JSON out: one call per move, easy to log and replay on the server.
#[wasm_bindgen]
pub fn apply_move(state_json: &str, move_json: &str) -> Result<String, JsError> {
    let state: State = serde_json::from_str(state_json).map_err(|e| JsError::new(&e.to_string()))?;
    let mv: Move = serde_json::from_str(move_json).map_err(|e| JsError::new(&e.to_string()))?;
    let next = apply(&state, &mv).map_err(|e| JsError::new(&e))?;
    Ok(serde_json::to_string(&next).expect("state always serialises"))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_occupied_cell() {
        let s = State { board: [1, 0, 0, 0, 0, 0, 0, 0, 0], turn: 2 };
        assert!(apply(&s, &Move { player: 2, cell: 0 }).is_err());
    }
}
```

```powershell
# Build twice from the same crate (wasm-pack shown; wasm-bindgen-cli works too)
wasm-pack build rules --release --target web    --out-dir pkg-web
wasm-pack build rules --release --target nodejs --out-dir pkg-node
```

```ts
// server/src/moves.ts — authoritative validation (Node 26)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const rules = require("../../rules/pkg-node/rules.js") as { apply_move(s: string, m: string): string };

export function validateMove(stateJson: string, moveJson: string): { ok: true; state: string } | { ok: false; error: string } {
  try {
    return { ok: true, state: rules.apply_move(stateJson, moveJson) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
```

Design notes:

- JSON strings cross the boundary once per move. That's "chatty" by the rules above, but a move is a rare event (a few per second at most), so clarity wins; for per-frame simulations, pass typed arrays instead.
- The server never trusts the client's resulting state: it re-applies the move to its own stored state and broadcasts the result. The client's Wasm copy exists only for instant feedback.
- `cargo test` covers the rules natively; one Vitest test in `web/` and one `node --test` in `server/` load each package and replay the same recorded game to catch build differences.
- Discord Activities run in an iframe with a strict CSP and a URL-mapping proxy; check that `.wasm` files are served through the mapped origin with `application/wasm` (details **unverified**; see the Activities note).

## Pitfalls

- **Reaching for Wasm before profiling.** Most slow web apps are slow because of network, layout or too much JS, not arithmetic ([[Web Performance and Core Web Vitals]]).
- **Running Wasm on the main thread.** Long calls freeze the UI just like long JS. Use a Worker.
- **Chatty boundaries.** Many small calls with strings each way. Batch the work.
- **Assuming the sandbox protects secrets.** Code running in the user's browser is visible to the user; Wasm is not obfuscation. Licence checks in Wasm can be patched like JS ([[Licensing and Anti-Piracy]]).
- **Betting a paid product on preview tooling.** componentize-dotnet and some WASI 0.3 hosts are new; keep a fallback.
- **Forgetting Content-Security-Policy.** Wasm needs `'wasm-unsafe-eval'` in `script-src` under a strict CSP ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).
- **Holding JS typed-array views across Wasm calls.** Memory growth detaches them (see the worked example). Re-create views after each call.
- **Different crate features in native and Wasm builds.** A serde or getrandom feature on only one side changes behaviour. Share one feature set and a golden-file test.
- **Letting the key leave Wasm.** Return handles and minimal results; don't pass the derived key back to JS "for convenience".
- **Per-item calls across the boundary** from a JS loop. Process whole buffers in one call.
- **Using the removed `wasm32-wasi` target name** from older tutorials. Use `wasm32-wasip1` or `wasm32-wasip2`.
- **Two different rule implementations** for client and server. Compile one crate for both, and keep the server authoritative.

## FAQ

**Is Wasm faster than JavaScript for my web tool?**
Only for tight CPU loops on big data, and only if you cross the boundary rarely. Profile first; for DOM-heavy UI, TypeScript is as fast and simpler.

**Can I run a Rust crypto core (for example an authenticator's) in a browser extension?**
Yes: split OS-free logic into a core crate, wrap it with wasm-bindgen, allow `'wasm-unsafe-eval'` in the extension CSP, and load it with a static import in the service worker. See the worked example.

**Does Wasm hide my licence check or algorithm?**
No. Wasm decompiles to readable pseudo-code with free tools, and the user can patch it. Keep secrets and final licence decisions on the server ([[Licensing and Anti-Piracy]]).

**Blazor WebAssembly or a TypeScript front end for a companion web app?**
Blazor WASM if the team is C#-only and users return often (cached download). TypeScript for public pages, SEO and fast first load.

**What's the difference between `wasm32-unknown-unknown` and `wasm32-wasip2`?**
The first is for browsers (no OS, use wasm-bindgen). The second builds a WASI 0.2 component for hosts like Wasmtime, jco or edge platforms.

**Should new plugin hosts target WASI 0.2 or 0.3?**
0.2 for the widest host support today; 0.3 if you need native async and your host (Wasmtime 46+, jco) supports it. Pin the WIT package version either way.

**Wasmtime or Extism for plugins in the C# app?**
Extism if you want plugins in many languages with the least work. Wasmtime directly if you want full control over limits and the component model.

**Why does my wasm file work locally but not on the deployed site?**
Usually the MIME type (`application/wasm`), a CSP without `'wasm-unsafe-eval'`, or a CDN caching an old `.wasm` with new glue JS. Check the browser console error against the table above.
**Can the same Wasm module run in the browser and on a Node server?**
Yes. Build the crate twice with wasm-bindgen (`--target web` and `--target nodejs`), or once as a WASI component for runtimes that support it. See the Discord Activity example.

**How small can a Rust Wasm module be?**
A few tens of KB for focused numeric code with `opt-level = "z"`, LTO and `wasm-opt -Oz`. `serde_json`, `regex` and formatting machinery add the most; check with `twiggy top` (**unverified** current maintenance).

## Unverified / changes fast

- Wasm 3.0 completion date; current wasm-pack maintainer; Trunk version.
- componentize-dotnet template names and output paths; Wasmtime .NET component support.
- Blazor WASM download size on .NET 10/11; `WasmEnableThreads` status.
- getrandom `wasm_js` exact setup; Chrome DWARF extension name.
- WASI 0.3 support in hosts other than Wasmtime and jco.
- wasm-bindgen's `init({ module_or_path })` signature change version; Argon2id-in-Wasm speed relative to native; the 300 KB size estimate in the worked example.
- JSPI availability in each browser (Node 26 confirmed locally on 2026-11-28).
- Added 2026-12-01: `wasm32-wasip3` Tier 2 in Rust 1.100 (secondary sources only), the Rust version that removed the `wasm32-wasi` target name, getrandom 0.3's JS backend configuration, `twiggy` maintenance, and Discord Activity CSP/URL-mapping handling of `.wasm` files (**unverified**).

## Real-world references

- [[Template - Chrome MV3 Extension]]: the extension skeleton the worked example's Wasm module drops into.
- [[Template - Tauri 2 Desktop App]]: where the same Rust core also runs natively behind a web UI.
- [[Reference Repos - Security and Password Apps]]: security apps whose browser extensions use Wasm or shared cores, worth reading for structure.
- [[Reference Repos - Websites and Web Apps]]: web apps to study for Worker and bundling patterns.
- [[Standards, RFCs and Specs Every App Developer Meets]]: the CSP and web-platform specs behind `'wasm-unsafe-eval'`.
- [[Secure Coding Quick Checks by Stack]]: quick security checks to run on the Rust and TS sides.
- WebAssembly specs and feature status (official): https://webassembly.org/
- Component model book (official): https://component-model.bytecodealliance.org/

## Sources

- https://bytecodealliance.org/articles/WASI-0.3 — WASI 0.3 ratified; Wasmtime 46 and jco support (search result 2026-11)
- https://wasi.dev/releases — WASI 0.3.0 on 2026-06-11, 0.3.1 (`map<K, V>`) on 2026-08-06 (search result 2026-11)
- https://component-model.bytecodealliance.org/design/migrating-to-p3.html — 0.2 → 0.3 migration (search result 2026-11, not read)
- https://blog.rust-lang.org/inside-rust/2025/07/21/sunsetting-the-rustwasm-github-org — rustwasm org archived, wasm-bindgen to a new org (search result 2026-11)
- https://www.nuget.org/packages/BytecodeAlliance.Componentize.DotNet.Wasm.SDK/ — componentize-dotnet 0.8.0-preview00011 (search result 2026-11)
- https://bytecodealliance.org/articles/simplifying-components-for-dotnet-developers-with-componentize-dotnet — what componentize-dotnet bundles (search result 2026-11)
- https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-11 — Blazor WASM changes in .NET 11 (search result 2026-11)
- https://rustwasm.github.io/docs/wasm-bindgen/ and https://learn.microsoft.com/aspnet/core/client-side/dotnet-interop/ — wasm-bindgen and JSExport usage (from knowledge, **unverified** this month)
- Local run on Node 26.13.1 (V8 14.6): detached views after `memory.grow`, `WebAssembly.Suspending` present (run 2026-11-28)
- https://bun.com/blog/bun-v1.4 and https://deno.com/blog/v2.9 — runtime versions referenced in the landscape table (search results checked 2026-11-28)
- https://phoronix.com/news/Rust-1.100-Released — Rust 1.100 on 2026-11-12; `wasm32-wasip3` to Tier 2 (secondary, search result 2026-12-01)
- https://rustwasm.github.io/docs/wasm-bindgen/ — wasm-bindgen guide, `--target` options (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Rust for App Developers]]
- [[Modern CSharp Cheat Sheet]]
- [[TypeScript Essentials for Apps]]
- [[Plugin and Extension Architectures]]
- [[Native Interop - P-Invoke, C++ and Native AOT]]
- [[Web Performance and Core Web Vitals]]
- [[Choosing a Web Stack in 2026]]
- [[Web Apps and PWAs Build Guide]]
- [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]]
- [[Discord Activities, User Apps and the Embedded App SDK]]

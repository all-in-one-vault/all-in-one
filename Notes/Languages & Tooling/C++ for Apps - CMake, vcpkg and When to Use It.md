---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, cpp, cmake, vcpkg]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "When an app (often a C# one) should reach for C++ (overlays, hooks, DirectX, vendor SDKs, hot DLLs) and how to set it up: MSVC or clang-cl, CMake presets + Ninja, vcpkg manifest mode, modern C++ idioms, WIL/ComPtr, a C ABI DLL for C#, warnings, sanitizers, tests and packaging."
use-when: ["deciding whether a feature needs C++ instead of C# or Rust", "starting a CMake + vcpkg C++ project on Windows", "writing a C ABI DLL that a C# app calls", "building a Dear ImGui or DirectX overlay", "fixing LNK2019, C2280 or other MSVC errors"]
stack: [cpp, cmake, vcpkg, msvc, win32, directx, imgui]
level: intermediate
verified: 2026-11-27
---

# C++ for Apps - CMake, vcpkg and When to Use It

> [!summary] TL;DR
> - Use C++ only for a **concrete** need: an in-game overlay, DirectX/GPU work, a hook, a vendor SDK that only ships C++ headers, or a profiled hot path. Everything else stays in C#.
> - Toolchain on Windows: **MSVC** (Visual Studio 2026 "Desktop development with C++" workload) or **clang-cl**, driven by **CMake presets + Ninja**, dependencies from **vcpkg manifest mode** (`vcpkg.json` with a `builtin-baseline`).
> - Write modern C++20/23: RAII, `std::unique_ptr`, `std::span`, `std::string_view`, `std::optional`, `std::expected`, `std::format`. No raw `new`/`delete`.
> - Talk to C# through a **flat C ABI** (`extern "C"`, error codes, opaque handles, allocator frees). See [[Native Interop - P-Invoke, C++ and Native AOT]].
> - Compile with `/W4 /permissive- /sdl`, test with ASan (`/fsanitize=address`) and GoogleTest or Catch2 via CTest, and archive the PDBs.

## Use this note when

- A feature request involves Present hooks, DirectX overlays, frame-time capture, low-level input, or a C++-only SDK.
- You inherited or want to study a C++ codebase (KeePassXC, PowerToys modules, OBS plugins).
- You need to set up a C++ build that CI and Visual Studio both understand.

Read instead: [[Language Picker for App Makers]] if you haven't decided on C++ yet; [[Rust for App Developers]] if the native code is security-critical parsing or crypto; [[Overlays, FPS Counters and Anti-Cheat Safety]] before shipping anything that touches a game process; [[Unreal Engine 5 Overview]] for game C++.

## When C++ is the right call

| Need | C++? | Why / alternative |
|---|---|---|
| In-game overlay that draws inside the game's swap chain | **Yes** | Needs a DirectX hook and frame-accurate timing. Check anti-cheat rules first |
| Desktop overlay window (topmost, click-through) | No | C# (WPF/WinUI) with layered windows is enough |
| Wrapping a vendor C++ SDK (GPU, RGB, peripherals) | **Yes, as a thin C wrapper DLL** | C# can't call C++ classes directly |
| Vendor SDK that already exposes C functions | No | `LibraryImport` straight from C# |
| Hot loop that profiling proves is too slow in C# | Maybe | Try spans, SIMD (`Vector256<T>`), `ArrayPool` first |
| Encryption core or file-format parser | Prefer Rust | Memory safety; see [[Rust for App Developers]] |
| OBS plugin, some audio plugins | **Yes** | Their SDKs are C/C++ |
| Unreal Engine game | **Yes** | Engine language |
| Ordinary tray utility, settings UI | No | C# is several times faster to build |

## Toolchain choices (Windows)

| Piece | Recommended | Notes |
|---|---|---|
| Compiler | **MSVC** (`cl.exe`) from VS 2026; **clang-cl** as a second compiler | clang-cl accepts MSVC flags and links with MSVC libraries; useful for better diagnostics and clang-tidy |
| Build generator | **CMake** (4.4.1 released July 2026; docs show 4.5.x, **unverified**) | Visual Studio and VS Code CMake Tools open CMake projects directly |
| Build tool | **Ninja** (bundled with VS) | Much faster than MSBuild for C++ |
| Packages | **vcpkg** (manifest mode) | Conan is the alternative |
| Standard | **C++20** baseline, C++23 where MSVC supports it | **C++26 was approved in March 2026** (reflection, contracts, `std::execution`); compiler support is still partial |
| Debugger | Visual Studio, WinDbg | See [[Debugging Techniques]] |
| Profiler | VS CPU profiler, WPR/WPA, Superluminal (paid) | See [[Profiling CPU and Memory]] |

Install: Visual Studio 2026 Community, workload **Desktop development with C++** (includes MSVC, Windows SDK, CMake, Ninja, vcpkg, and optionally "C++ Clang tools for Windows"). Open **Developer PowerShell for VS** so `cl`, `cmake` and `ninja` are on `PATH`.

## Project layout

Not run — check before use.

```text
overlay/
  CMakeLists.txt
  CMakePresets.json          # committed
  CMakeUserPresets.json      # personal, in .gitignore
  vcpkg.json                 # dependencies
  vcpkg-configuration.json   # optional: registries / baseline
  include/overlay/api.h      # C ABI header shared with C#
  src/api.cpp
  src/renderer.cpp
  tests/test_math.cpp
```

### CMakeLists.txt

Not run — check before use.

```cmake
cmake_minimum_required(VERSION 3.28)
project(overlay VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")   # static CRT (/MT, /MTd)

find_package(fmt CONFIG REQUIRED)
find_package(imgui CONFIG REQUIRED)

add_library(overlay SHARED src/api.cpp src/renderer.cpp)
target_include_directories(overlay PUBLIC include)
target_compile_definitions(overlay PRIVATE OVERLAY_EXPORTS UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)
target_link_libraries(overlay PRIVATE fmt::fmt imgui::imgui d3d11 dxgi)

if (MSVC)
  target_compile_options(overlay PRIVATE /W4 /permissive- /sdl /utf-8 /Zc:__cplusplus /EHsc)
  target_link_options(overlay PRIVATE /DEBUG:FULL)            # always produce a PDB, even in Release
endif()

enable_testing()
find_package(GTest CONFIG REQUIRED)
add_executable(overlay_tests tests/test_math.cpp)
target_link_libraries(overlay_tests PRIVATE GTest::gtest_main)
include(GoogleTest)
gtest_discover_tests(overlay_tests)
```

### CMakePresets.json (with vcpkg)

Commit **`CMakePresets.json`** (shared). **`CMakeUserPresets.json`** is personal and goes in `.gitignore`. User presets implicitly include the shared file, but not the other way round.

Not run — check before use.

```json
{
  "version": 6,
  "configurePresets": [
    {
      "name": "base",
      "hidden": true,
      "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/${presetName}",
      "toolchainFile": "$env{VCPKG_ROOT}/scripts/buildsystems/vcpkg.cmake",
      "cacheVariables": { "VCPKG_TARGET_TRIPLET": "x64-windows-static" }
    },
    { "name": "win-debug",   "inherits": "base", "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug" } },
    { "name": "win-release", "inherits": "base", "cacheVariables": { "CMAKE_BUILD_TYPE": "RelWithDebInfo" } },
    {
      "name": "win-asan", "inherits": "win-debug",
      "cacheVariables": { "CMAKE_CXX_FLAGS": "/fsanitize=address" }
    }
  ],
  "buildPresets": [
    { "name": "win-debug",   "configurePreset": "win-debug" },
    { "name": "win-release", "configurePreset": "win-release" }
  ],
  "testPresets": [
    { "name": "win-debug", "configurePreset": "win-debug", "output": { "outputOnFailure": true } }
  ]
}
```

Not run — check before use.

```powershell
cmake --preset win-release
cmake --build --preset win-release
ctest --preset win-debug
```

## vcpkg manifest mode

Not run — check before use.

```json
{
  "name": "overlay",
  "version": "1.0.0",
  "dependencies": [
    "fmt",
    { "name": "imgui", "features": [ "dx11-binding", "win32-binding" ] },
    "wil",
    "gtest"
  ],
  "builtin-baseline": "<commit-sha-of-microsoft/vcpkg>"
}
```

| Concept | What it means |
|---|---|
| **Manifest mode** | `vcpkg.json` in the repo; vcpkg installs into `build/.../vcpkg_installed` during CMake configure |
| **`builtin-baseline`** | A vcpkg git commit that pins every port version. Set it with `vcpkg x-update-baseline --add-initial-baseline` (command from general knowledge) |
| `overrides` | Pin one package to an exact version |
| **`CMAKE_TOOLCHAIN_FILE`** | Must point at `<vcpkg>/scripts/buildsystems/vcpkg.cmake` (the preset's `toolchainFile` does this) |
| **Triplet `x64-windows`** | Dynamic libraries (DLLs) + dynamic CRT |
| **Triplet `x64-windows-static`** | Static libraries + static CRT: one self-contained DLL/EXE, no redist needed |
| `x64-windows-static-md` | Static libraries + dynamic CRT |
| `arm64-windows` | Windows on ARM builds |
| Binary caching | Speeds up CI; configure with `VCPKG_BINARY_SOURCES` (GitHub Actions cache or NuGet feed) |
| `VCPKG_ROOT` | Environment variable pointing at your vcpkg clone (VS ships its own copy too) |

Match the CRT: if the triplet is static (`/MT`), `CMAKE_MSVC_RUNTIME_LIBRARY` must be static too, or you get LNK2038 mismatches.

## Modern C++ cheat sheet

| Idiom | Use | Instead of |
|---|---|---|
| **RAII** | Resources released by destructors (`std::unique_ptr`, `wil::unique_handle`, `std::lock_guard`) | Manual `CloseHandle`/`delete` |
| `auto p = std::make_unique<T>(args)` | Single owner | `new T` |
| `std::shared_ptr` | Shared ownership (rarely needed) | Ref-counting by hand |
| `std::span<const std::byte> buf` | View of a buffer + length | `const uint8_t*, size_t` pairs |
| `std::string_view name` | Non-owning string parameter | `const std::string&` for read-only params |
| `std::optional<T>` | "Maybe a value" | Sentinel values, null pointers |
| `std::expected<T, Err>` (C++23) | Result type without exceptions | Error-code out-params inside C++ code |
| `std::variant<A, B>` + `std::visit` | Tagged union | `union` + manual tag |
| Range-for + `std::ranges::sort(v)` | Algorithms on whole containers | Iterator pairs |
| `std::views::filter / transform` | Lazy pipelines | Temporary vectors |
| `std::format("{} fps", fps)`, `std::print` (C++23) | Type-safe formatting | `sprintf` |
| `constexpr` / `consteval` | Compile-time computation | Macros |
| `enum class Mode : uint8_t { Off, On };` | Scoped enums | Plain `enum` |
| `[[nodiscard]]` | Warn when a result (error code) is ignored | Comments |
| Structured bindings `auto [w, h] = size();` | Unpack pairs/structs | `.first`/`.second` |
| `std::jthread` + `std::stop_token` | Threads that join and can be cancelled | Raw `std::thread` |
| `std::atomic<bool>` | Flags shared across threads | `volatile` |
| `std::chrono::steady_clock` | Frame timing | `GetTickCount` |
| Rule of zero | Let members manage resources; no custom copy/destructor | Rule of five by hand |
| `= delete` copy for handle types | Non-copyable resources | Accidental double-free |

### Win32 and COM with WIL and ComPtr

Not run — check before use.

```cpp
#include <wil/resource.h>
#include <wil/result.h>
#include <wrl/client.h>
#include <d3d11.h>
using Microsoft::WRL::ComPtr;

wil::unique_handle OpenProcessForQuery(DWORD pid) {
    wil::unique_handle h{ ::OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid) };
    THROW_LAST_ERROR_IF(!h);                 // WIL error macro, throws on failure
    return h;                                // CloseHandle runs automatically
}

HRESULT CreateDevice(ComPtr<ID3D11Device>& dev, ComPtr<ID3D11DeviceContext>& ctx) {
    D3D_FEATURE_LEVEL fl{};
    RETURN_IF_FAILED(::D3D11CreateDevice(nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, 0,
                                         nullptr, 0, D3D11_SDK_VERSION, &dev, &fl, &ctx));
    return S_OK;                              // ComPtr releases on scope exit
}
```

WIL (Windows Implementation Libraries, vcpkg port `wil`) gives RAII handle types (`unique_handle`, `unique_hkey`, `unique_cotaskmem_string`) and error macros (`RETURN_IF_FAILED`, `THROW_IF_WIN32_BOOL_FALSE`). `ComPtr` (or `wil::com_ptr`) handles COM reference counting.

### Exporting a C ABI DLL for C#

Not run — check before use.

```cpp
// include/overlay/api.h
#pragma once
#include <stdint.h>
#ifdef OVERLAY_EXPORTS
  #define OVL_API extern "C" __declspec(dllexport)
#else
  #define OVL_API extern "C" __declspec(dllimport)
#endif

typedef struct ovl_ctx ovl_ctx;                 // opaque handle
OVL_API int32_t     ovl_abi_version(void);
OVL_API int32_t     ovl_create(ovl_ctx** out);   // 0 = OK
OVL_API void        ovl_destroy(ovl_ctx* ctx);
OVL_API int32_t     ovl_set_text(ovl_ctx* ctx, const char* utf8, int32_t len);
OVL_API const char* ovl_last_error(void);        // thread-local, valid until next call
```

Not run — check before use.

```cpp
// src/api.cpp
#include "overlay/api.h"
#include <memory>
#include <string>
#include <exception>

struct ovl_ctx { std::string text; };
static thread_local std::string g_lastError;

template <class F> static int32_t guarded(F&& f) noexcept {
    try { f(); return 0; }
    catch (const std::exception& e) { g_lastError = e.what(); return -1; }
    catch (...) { g_lastError = "unknown error"; return -2; }
}

OVL_API int32_t ovl_abi_version(void) { return 1; }
OVL_API int32_t ovl_create(ovl_ctx** out) {
    return guarded([&] { *out = std::make_unique<ovl_ctx>().release(); });
}
OVL_API void ovl_destroy(ovl_ctx* ctx) { delete ctx; }          // the allocator frees
OVL_API int32_t ovl_set_text(ovl_ctx* ctx, const char* utf8, int32_t len) {
    return guarded([&] { ctx->text.assign(utf8, static_cast<size_t>(len)); });
}
OVL_API const char* ovl_last_error(void) { return g_lastError.c_str(); }
```

The C# side (`LibraryImport`, `SafeHandle` over `ovl_ctx*`) is in [[Native Interop - P-Invoke, C++ and Native AOT]].

### Dear ImGui overlay sketch (desktop window, not injected)

A transparent, topmost Win32 window rendering ImGui with D3D11 is the safe overlay pattern: nothing is injected into the game. Injecting into a game process is a different risk class; read [[Overlays, FPS Counters and Anti-Cheat Safety]] first.

Not run — check before use.

```cpp
// Per frame, after the usual ImGui_ImplWin32_Init / ImGui_ImplDX11_Init setup
ImGui_ImplDX11_NewFrame();
ImGui_ImplWin32_NewFrame();
ImGui::NewFrame();

ImGui::SetNextWindowPos({ 16, 16 }, ImGuiCond_Always);
ImGui::SetNextWindowBgAlpha(0.35f);
ImGui::Begin("fps", nullptr, ImGuiWindowFlags_NoDecoration | ImGuiWindowFlags_NoInputs |
                             ImGuiWindowFlags_AlwaysAutoResize | ImGuiWindowFlags_NoSavedSettings);
ImGui::Text("%.0f FPS  %.2f ms", fps, frameMs);
ImGui::End();

ImGui::Render();
const float clear[4] = { 0, 0, 0, 0 };
ctx->OMSetRenderTargets(1, rtv.GetAddressOf(), nullptr);
ctx->ClearRenderTargetView(rtv.Get(), clear);
ImGui_ImplDX11_RenderDrawData(ImGui::GetDrawData());
swapChain->Present(1, 0);                       // vsync; keep GPU use tiny
```

Window styles for click-through: `WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`, plus `DwmExtendFrameIntoClientArea` with margins `-1` for per-pixel alpha (general knowledge; check the docs). Exclusive-fullscreen games will cover it; borderless windowed works.

## Warnings, analysis and sanitizers

| Tool / flag | What it does |
|---|---|
| `/W4` | High warning level (use `/WX` in CI to make warnings errors) |
| `/permissive-` | Standards conformance mode |
| `/sdl` | Extra security checks (buffer overrun guards, uninitialised-pointer checks) |
| `/guard:cf` + `/CETCOMPAT` | Control Flow Guard and CET shadow stack compatibility for shipped binaries |
| `/Zc:__cplusplus` | Makes `__cplusplus` report the real standard |
| `/utf-8` | Source and execution charset UTF-8 |
| `/analyze` | MSVC static analysis (C++ Core Guidelines checker available) |
| **`/fsanitize=address`** | AddressSanitizer: catches out-of-bounds, use-after-free. Debug builds only; ship without it |
| **clang-tidy** | Lint + modernisation checks (`modernize-*`, `bugprone-*`, `cppcoreguidelines-*`) via VS or VS Code |
| clang-format | Formatting; commit a `.clang-format` |

## Testing

| Framework | Notes |
|---|---|
| **GoogleTest** | Most common; vcpkg `gtest`; `gtest_discover_tests` registers each test with CTest |
| **Catch2 v3** | Header-friendly, BDD-style sections; vcpkg `catch2`; `catch_discover_tests` |
| doctest | Very fast compile, small |
| CTest | Runs whatever is registered: `ctest --preset win-debug` |

Not run — check before use.

```cpp
#include <gtest/gtest.h>
#include "overlay/api.h"

TEST(Api, CreateSetDestroy) {
    ovl_ctx* ctx = nullptr;
    ASSERT_EQ(ovl_create(&ctx), 0);
    EXPECT_EQ(ovl_set_text(ctx, "hi", 2), 0);
    ovl_destroy(ctx);
}
```

Run the test suite under the `win-asan` preset in CI at least nightly.

## Packaging and the C runtime

| Option | Pros | Cons |
|---|---|---|
| **Static CRT** (`/MT`, triplet `x64-windows-static`) | One file, no redist, easiest for a DLL dropped next to a C# exe | Slightly bigger; each DLL has its own heap, so never free across modules |
| Dynamic CRT (`/MD`) + **VC++ Redistributable** | Smaller binaries, shared CRT updates | Installer must include or chain `vc_redist.x64.exe`; missing redist gives `DllNotFoundException` in C# |
| App-local CRT DLLs | No admin install | Must ship the right files and keep them updated |

Always: build x64 (and ARM64 if you support it), produce PDBs (`/Zi` + `/DEBUG:FULL`), archive them per release, and **sign** every DLL/EXE (see [[Code Signing and SmartScreen]]). Installer options are in [[Packaging and Installers]].

## Common errors and fixes

| Error | Meaning | Fix |
|---|---|---|
| **LNK2019** unresolved external symbol | Declared but not linked | Add the `.lib` to `target_link_libraries`, check `extern "C"` matches, or the function isn't defined |
| LNK2001 | Same, for data or vtables | Define the symbol; check virtual functions have bodies |
| **LNK2038** mismatch detected for `RuntimeLibrary` | Mixing `/MT` and `/MD` | Same CRT for everything (triplet + `CMAKE_MSVC_RUNTIME_LIBRARY`) |
| LNK1104 cannot open file | Missing lib, or the DLL is locked by a running process | Fix the path; close the app using the DLL |
| LNK4098 defaultlib conflicts | CRT mix | Same as LNK2038 |
| **C2280** attempting to reference a deleted function | Copying a move-only type (`unique_ptr`) | `std::move` it, or store by reference/pointer |
| C2065 undeclared identifier | Missing include or typo | Include the header |
| C2664 cannot convert argument | Wrong type (often `char*` vs `wchar_t*`) | Use the `W` API with `L"..."` strings, or convert |
| C4996 function may be unsafe | CRT "secure" warning (`strcpy`) | Use `std::string`, `std::span`, or the `_s` versions |
| C4267 / C4244 conversion, possible loss of data | `size_t` to `int` | `static_cast` deliberately, or use the right type |
| C4100 unreferenced parameter | Unused parameter | `[[maybe_unused]]` |
| `find_package` could not find X | vcpkg toolchain not used, or wrong triplet | Check `CMAKE_TOOLCHAIN_FILE` in the preset; delete the build folder and reconfigure |
| Crash only in Release | Uninitialised variable, UB | ASan build, `/sdl`, initialise everything |

## Decision guide

| If… | Then |
|---|---|
| You need C++ for one SDK call | Write a 5-function C wrapper DLL, keep the rest in C# |
| You need an overlay that does not inject | Transparent topmost window + ImGui/D3D11 (or WPF if simple) |
| You need to draw inside the game | Stop and read the anti-cheat notes; many games ban injection |
| You are choosing a package manager | vcpkg (VS-integrated); Conan if a dependency is only there |
| You are choosing a compiler | MSVC for shipping; add clang-cl in CI for extra warnings |
| You are choosing CRT linkage for a DLL next to a C# app | Static CRT |

## Quick reference

| Task | Command |
|---|---|
| Configure / build / test | `cmake --preset win-release` · `cmake --build --preset win-release` · `ctest --preset win-debug` |
| Add a dependency | Edit `vcpkg.json` (or `vcpkg add port fmt`, command from general knowledge) and reconfigure |
| See exports | `dumpbin /exports build\win-release\overlay.dll` |
| See DLL dependencies | `dumpbin /dependents overlay.dll` |
| Check architecture | `dumpbin /headers overlay.dll \| findstr machine` |
| Clean rebuild | Delete `build/<preset>` and reconfigure |

## Checklist

- [ ] The feature genuinely needs C++ (written down why).
- [ ] C ABI header with `extern "C"`, error codes, opaque handles, `abi_version`.
- [ ] Every export wraps its body in `try/catch(...)`.
- [ ] `/W4 /permissive- /sdl` clean; ASan run passes.
- [ ] Tests run through CTest in CI.
- [ ] CRT linkage decided; redist handled if dynamic.
- [ ] PDBs archived; DLL signed.
- [ ] Anti-cheat impact reviewed if it runs near games.

## Worked example

**Goal:** a tiny `vendorshim.dll` that a C# hardware-monitor tray tool (GPU temperature next to the clock) calls to read NVIDIA GPU temperatures. NVAPI is a C-style API, but the SDK ships as headers plus a **static** `nvapi64.lib` that resolves functions through an internal query mechanism, so C# can't simply `LibraryImport` the functions by name. A five-function C wrapper is the cleanest bridge. Other vendors (AMD, Intel) follow the same shape; the general design is in [[GPU Vendor Wrapper Design]].

NVAPI function names below (`NvAPI_Initialize`, `NvAPI_EnumPhysicalGPUs`, `NvAPI_GPU_GetThermalSettings`) are from general knowledge of the public SDK; check the exact signatures, struct versions and the NVAPI licence terms for redistribution in the SDK you download (**unverified**).

### Step 1: layout and build files

Not run — check before use.

```text
vendorshim/
  CMakeLists.txt
  CMakePresets.json            # reuse the presets above (x64-windows-static triplet)
  vcpkg.json                   # only gtest; NVAPI is vendored, not a vcpkg port
  third_party/nvapi/           # headers + amd64/nvapi64.lib from the NVIDIA SDK (check licence)
  include/vendorshim/api.h
  src/nv.cpp
  tests/test_api.cpp
```

Not run — check before use.

```cmake
cmake_minimum_required(VERSION 3.28)
project(vendorshim VERSION 1.0.0 LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")   # static CRT, matches the triplet

add_library(vendorshim SHARED src/nv.cpp)
target_include_directories(vendorshim PUBLIC include PRIVATE third_party/nvapi)
target_compile_definitions(vendorshim PRIVATE VS_EXPORTS UNICODE _UNICODE WIN32_LEAN_AND_MEAN NOMINMAX)
target_link_libraries(vendorshim PRIVATE ${CMAKE_SOURCE_DIR}/third_party/nvapi/amd64/nvapi64.lib)
if (MSVC)
  target_compile_options(vendorshim PRIVATE /W4 /permissive- /sdl /utf-8 /guard:cf)
  target_link_options(vendorshim PRIVATE /DEBUG:FULL /guard:cf /CETCOMPAT)
endif()

enable_testing()
find_package(GTest CONFIG REQUIRED)
add_executable(vendorshim_tests tests/test_api.cpp)
target_link_libraries(vendorshim_tests PRIVATE vendorshim GTest::gtest_main)
include(GoogleTest)
gtest_discover_tests(vendorshim_tests DISCOVERY_MODE PRE_TEST)   # PRE_TEST: no GPU needed at build time
```

### Step 2: the C ABI header (the contract with C#)

Not run — check before use.

```cpp
// include/vendorshim/api.h
#pragma once
#include <stdint.h>
#ifdef VS_EXPORTS
  #define VS_API extern "C" __declspec(dllexport)
#else
  #define VS_API extern "C" __declspec(dllimport)
#endif

enum vs_status : int32_t {
    VS_OK = 0, VS_NO_DEVICE = 1, VS_OUT_OF_RANGE = 2, VS_VENDOR_ERROR = 3, VS_INTERNAL = 99
};

typedef struct vs_range { int32_t min; int32_t max; int32_t current; } vs_range;  // blittable

VS_API int32_t vs_abi_version(void);                       // bump when the contract changes
VS_API int32_t vs_init(void);                              // idempotent
VS_API int32_t vs_gpu_count(int32_t* out_count);
VS_API int32_t vs_get_temperature(int32_t gpu, int32_t sensor, vs_range* out);   // degrees C
VS_API const char* vs_last_error(void);                    // thread-local UTF-8, valid until next call
```

### Step 3: the implementation

Not run — check before use.

```cpp
// src/nv.cpp
#include "vendorshim/api.h"
#include <nvapi.h>
#include <array>
#include <mutex>
#include <string>

namespace {
thread_local std::string g_err;
std::once_flag g_once;
NvAPI_Status g_initStatus = NVAPI_ERROR;
std::array<NvPhysicalGpuHandle, NVAPI_MAX_PHYSICAL_GPUS> g_gpus{};
int32_t g_count = 0;

int32_t fail(int32_t code, NvAPI_Status st) {
    NvAPI_ShortString msg{};
    NvAPI_GetErrorMessage(st, msg);
    g_err = msg;
    return code;
}

template <class F> int32_t guarded(F&& f) noexcept {
    try { return f(); }
    catch (const std::exception& e) { g_err = e.what(); return VS_INTERNAL; }
    catch (...) { g_err = "unknown error"; return VS_INTERNAL; }
}

bool valid(int32_t g) { return g >= 0 && g < g_count; }
} // namespace

VS_API int32_t vs_abi_version(void) { return 1; }

VS_API int32_t vs_init(void) {
    return guarded([] {
        std::call_once(g_once, [] {
            g_initStatus = NvAPI_Initialize();
            if (g_initStatus != NVAPI_OK) return;
            NvU32 n = 0;
            if (NvAPI_EnumPhysicalGPUs(g_gpus.data(), &n) == NVAPI_OK) g_count = static_cast<int32_t>(n);
        });
        if (g_initStatus == NVAPI_NVIDIA_DEVICE_NOT_FOUND) return fail(VS_NO_DEVICE, g_initStatus);
        if (g_initStatus != NVAPI_OK) return fail(VS_VENDOR_ERROR, g_initStatus);
        return int32_t{VS_OK};
    });
}

VS_API int32_t vs_gpu_count(int32_t* out_count) {
    if (!out_count) return VS_INTERNAL;
    *out_count = g_count;
    return VS_OK;
}

VS_API int32_t vs_get_temperature(int32_t gpu, int32_t sensor, vs_range* out) {
    return guarded([&]() -> int32_t {
        if (!out || !valid(gpu) || sensor < 0) return VS_OUT_OF_RANGE;
        NV_GPU_THERMAL_SETTINGS t{};
        t.version = NV_GPU_THERMAL_SETTINGS_VER;
        if (auto st = NvAPI_GPU_GetThermalSettings(g_gpus[gpu], NVAPI_THERMAL_TARGET_ALL, &t); st != NVAPI_OK)
            return fail(VS_VENDOR_ERROR, st);
        if (static_cast<NvU32>(sensor) >= t.count) return VS_OUT_OF_RANGE;   // driver says how many exist
        const auto& s = t.sensor[sensor];
        *out = { static_cast<int32_t>(s.defaultMinTemp), static_cast<int32_t>(s.defaultMaxTemp),
                 static_cast<int32_t>(s.currentTemp) };
        return VS_OK;
    });
}

VS_API const char* vs_last_error(void) { return g_err.c_str(); }
```

What to notice: every export is `noexcept` with a `try/catch`, inputs are range-checked (the sensor index against the count the driver reports), the struct crossing the boundary is three `int32_t`s (blittable), and the vendor's error text is copied into a thread-local string rather than returning a vendor pointer.

### Step 4: a test that runs without an NVIDIA GPU

Not run — check before use.

```cpp
#include <gtest/gtest.h>
#include "vendorshim/api.h"

TEST(Api, AbiVersionIsStable) { EXPECT_EQ(vs_abi_version(), 1); }

TEST(Api, BadGpuIndexIsRejected) {
    (void)vs_init();                       // may be VS_NO_DEVICE on CI runners
    vs_range r{};
    EXPECT_EQ(vs_get_temperature(-1, 0, &r), VS_OUT_OF_RANGE);
    EXPECT_EQ(vs_get_temperature(1000, 0, &r), VS_OUT_OF_RANGE);
    EXPECT_EQ(vs_get_temperature(0, 0, nullptr), VS_OUT_OF_RANGE);
}
```

Hosted CI runners have no NVIDIA GPU, so real temperature reads run on your own PC (or a self-hosted runner) and are tagged so CI skips them (`--gtest_filter=-Hardware.*`).

### Step 5: build, inspect, hand to C#

Not run — check before use.

```powershell
cmake --preset win-release
cmake --build --preset win-release
ctest --preset win-debug
dumpbin /exports build\win-release\vendorshim.dll      # expect the five vs_* names, undecorated
dumpbin /dependents build\win-release\vendorshim.dll   # static CRT: no VCRUNTIME140.dll / MSVCP140.dll
```

The C# side:

Not run — check before use.

```csharp
internal static partial class VendorShim
{
    [StructLayout(LayoutKind.Sequential)]
    internal struct VsRange { public int Min, Max, Current; }

    [LibraryImport("vendorshim")] internal static partial int vs_abi_version();
    [LibraryImport("vendorshim")] internal static partial int vs_init();
    [LibraryImport("vendorshim")] internal static partial int vs_gpu_count(out int count);
    [LibraryImport("vendorshim")] internal static partial int vs_get_temperature(int gpu, int sensor, out VsRange range);
    [LibraryImport("vendorshim")] internal static partial nint vs_last_error();

    internal static string LastError() => Marshal.PtrToStringUTF8(vs_last_error()) ?? "";
}
// At startup: if (VendorShim.vs_abi_version() != 1) disable the NVIDIA backend and log it.
```

Ship `vendorshim.dll` next to the app exe, sign it with the same certificate, archive the PDB, and load it lazily so machines without NVIDIA hardware never touch it. More marshalling rules are in [[Native Interop - P-Invoke, C++ and Native AOT]].

## What great looks like

A C++ component is ready to ship when:

- [ ] It builds from a clean clone with **one command per platform** (`cmake --preset <name>` then `cmake --build --preset <name>`), with every dependency coming from `vcpkg.json` pinned by `builtin-baseline`.
- [ ] It compiles **warning-free** at `/W4 /permissive-` (MSVC) and `-Wall -Wextra -Wpedantic` (clang/gcc), with warnings as errors in CI.
- [ ] There is **no raw `new`/`delete`, `malloc`/`free`, `strcpy`/`sprintf`** or unchecked pointer arithmetic outside one clearly marked interop file.
- [ ] Every resource has an owner (RAII), every class follows the **rule of zero** or explicitly deletes copying, and no function returns a reference or view into a temporary.
- [ ] Tests run under **AddressSanitizer** (and UBSan on clang/gcc) in CI, and clang-tidy runs with a committed `.clang-tidy`.
- [ ] Any exported boundary is a **flat C ABI** marked `noexcept`, with a `try/catch(...)` that converts exceptions to error codes.
- [ ] Release builds produce **PDBs** (or split debug info) that are archived per version, and shipped binaries have `/guard:cf`, `/CETCOMPAT` and are code-signed.
- [ ] A `.clang-format` is committed and `clang-format --dry-run --Werror` passes.

## Idiomatic vs AI-typical C++

AI assistants often write "C with classes" from pre-2011 tutorials. Compare:

Not run — check before use.

```cpp
// AI-typical: manual memory, C strings, silent failure, out-params
char* readConfig(const char* path, int* outLen) {
    FILE* f = fopen(path, "rb");
    if (!f) return NULL;                      // why did it fail? caller can't tell
    fseek(f, 0, SEEK_END);
    long n = ftell(f);
    fseek(f, 0, SEEK_SET);
    char* buf = new char[n + 1];              // leaks on every early return below
    fread(buf, 1, n, f);
    buf[n] = 0;
    fclose(f);
    *outLen = (int)n;                         // truncates files over 2 GB
    return buf;                               // caller must remember delete[]
}
```

```cpp
// Idiomatic C++23: owning return value, RAII, explicit error type
#include <expected>
#include <filesystem>
#include <fstream>
#include <string>
#include <system_error>

[[nodiscard]] std::expected<std::string, std::error_code>
read_file(const std::filesystem::path& path) {
    std::error_code ec;
    const auto size = std::filesystem::file_size(path, ec);
    if (ec) return std::unexpected(ec);

    std::ifstream in(path, std::ios::binary);
    if (!in) return std::unexpected(std::make_error_code(std::errc::permission_denied));

    std::string data(size, '\0');
    if (!in.read(data.data(), static_cast<std::streamsize>(size)))
        return std::unexpected(std::make_error_code(std::errc::io_error));
    return data;                              // moved out, freed automatically
}

// Caller
// if (auto cfg = read_file("app.toml")) parse(*cfg);
// else std::println(stderr, "config: {}", cfg.error().message());
```

| AI-typical | Idiomatic | Why |
|---|---|---|
| `T* p = new T; ... delete p;` | `auto p = std::make_unique<T>();` | Exception-safe, no leaks |
| `void f(const std::string& s)` for read-only text | `void f(std::string_view s)` | Accepts literals and substrings without allocation |
| `const char* buf, int len` | `std::span<const std::byte>` | Size travels with the pointer |
| `#define MAX_PLAYERS 64` | `inline constexpr int max_players = 64;` | Typed, scoped, debuggable |
| `printf("%d fps\n", fps)` | `std::println("{} fps", fps)` (C++23) or `std::format` | Type-checked at compile time |
| Returning `bool` + out-param | `std::expected<T, E>` or `std::optional<T>` | Error and value can't be confused |
| `for (int i = 0; i < v.size(); i++)` | `for (const auto& x : v)` or `std::ranges::` algorithms | No signed/unsigned bugs, intent is clear |
| `volatile bool stop` | `std::atomic<bool>` or `std::stop_token` | `volatile` isn't a threading primitive |
| `catch (...) {}` | Catch specific types; at ABI boundaries, log and return an error code | Silent swallowing hides corruption |
| `using namespace std;` in a header | Qualify names | Pollutes every includer |
| Custom destructor + copy constructor for a class holding a `vector` | Nothing (rule of zero) | The members already manage themselves |

## Common AI mistakes in C++ builds

| Mistake | Symptom | Fix |
|---|---|---|
| `cmake_minimum_required(VERSION 3.5)` on CMake 4.x | Configure error: compatibility with CMake < 3.5 removed | Use `cmake_minimum_required(VERSION 3.25)` or newer |
| `include_directories()` / `link_libraries()` globally | Flags leak between targets | `target_include_directories`, `target_link_libraries` with `PRIVATE`/`PUBLIC` |
| `set(CMAKE_CXX_FLAGS "/W4")` | Clobbers other flags, breaks on non-MSVC | `target_compile_options` with generator expressions |
| `file(GLOB ...)` for sources without `CONFIGURE_DEPENDS` | New files don't build until re-configure | List sources explicitly |
| Classic-mode vcpkg (`vcpkg install x`) in instructions | Works on one machine only | Manifest mode `vcpkg.json` + preset toolchain file |
| `find_package(Foo)` with the wrong target name | `Foo::Foo not found` | Copy the usage text vcpkg prints after install |
| Mixing `/MT` app with `x64-windows` (dynamic) triplet | LNK2038 runtime library mismatch | Matching triplet (`x64-windows-static`) or `/MD` everywhere |
| Using `<windows.h>` without `NOMINMAX` / `WIN32_LEAN_AND_MEAN` | `std::max` breaks, slow builds | Define both before including |
| Suggesting `std::print` on an older toolchain | `<print>` not found | Check the compiler: MSVC 17.7+/clang 18+ era (**unverified** minimums); fall back to `std::format` + `fputs` |

## Debugging recipes

| Problem | Recipe |
|---|---|
| Heap corruption or use-after-free | Build the `asan` preset below, run tests; ASan prints the allocation and free stacks |
| Crash only on a user's machine | Ship with PDBs archived; collect a minidump (WER LocalDumps or `MiniDumpWriteDump`), open in Visual Studio or WinDbg with the matching PDBs, `!analyze -v` |
| Undefined behaviour suspected | clang/gcc: `-fsanitize=undefined`; MSVC: `/RTC1` in Debug plus `/analyze` |
| Data race | Linux CI job with `-fsanitize=thread` (TSan isn't available on MSVC) |
| Slow build | `cmake --build --preset x -- -d stats` (Ninja), precompiled headers via `target_precompile_headers`, check include bloat with `/d1reportTime` (**unverified** flag) or clang `-ftime-trace` |
| "Works in Debug, breaks in Release" | Uninitialised variable or UB. Turn on `/sdl`, run ASan on a `RelWithDebInfo` build |

## Second worked example - a cross-platform CLI with presets and a CI matrix

**Goal:** `logscan`, a small command-line tool that scans a folder of log files for error lines and prints a summary, built from the same source on Windows, Linux and macOS, with an ASan build for tests. This rotates away from the GPU-wrapper DLL above; CLI design rules are in [[CLI Tools Build Guide]].

Not run — check before use.

```json
// vcpkg.json
{
  "name": "logscan",
  "version": "0.1.0",
  "dependencies": ["cli11", "gtest"],
  "builtin-baseline": "<commit sha from `git -C $VCPKG_ROOT rev-parse HEAD`>"
}
```

```cmake
# CMakeLists.txt
cmake_minimum_required(VERSION 3.28)
project(logscan VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

find_package(CLI11 CONFIG REQUIRED)

# Directory-level options must come BEFORE the targets they should affect
option(LOGSCAN_ASAN "Build with AddressSanitizer" OFF)
if(LOGSCAN_ASAN)
  if(MSVC)
    add_compile_options(/fsanitize=address /Zi)
  else()
    add_compile_options(-fsanitize=address,undefined -fno-omit-frame-pointer)
    add_link_options(-fsanitize=address,undefined)
  endif()
endif()

add_library(logscan_core STATIC src/scan.cpp)
target_include_directories(logscan_core PUBLIC include)
target_compile_options(logscan_core PRIVATE
  $<$<CXX_COMPILER_ID:MSVC>:/W4 /permissive- /utf-8 /WX>
  $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra -Wpedantic -Werror>)

add_executable(logscan src/main.cpp)
target_link_libraries(logscan PRIVATE logscan_core CLI11::CLI11)

enable_testing()
find_package(GTest CONFIG REQUIRED)
add_executable(logscan_tests tests/scan_test.cpp)
target_link_libraries(logscan_tests PRIVATE logscan_core GTest::gtest_main)
include(GoogleTest)
gtest_discover_tests(logscan_tests)
```

The sanitizer block sits above `add_library` on purpose: `add_compile_options` only applies to targets created after it. AI-written CMake often puts it at the end, where it silently does nothing.

```json
// CMakePresets.json (excerpt)
{
  "version": 6,
  "configurePresets": [
    { "name": "base", "hidden": true, "generator": "Ninja",
      "binaryDir": "${sourceDir}/build/${presetName}",
      "toolchainFile": "$env{VCPKG_ROOT}/scripts/buildsystems/vcpkg.cmake" },
    { "name": "release", "inherits": "base", "cacheVariables": { "CMAKE_BUILD_TYPE": "Release" } },
    { "name": "asan", "inherits": "base",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug", "LOGSCAN_ASAN": "ON" } }
  ],
  "buildPresets": [ { "name": "release", "configurePreset": "release" },
                    { "name": "asan", "configurePreset": "asan" } ],
  "testPresets": [ { "name": "asan", "configurePreset": "asan", "output": { "outputOnFailure": true } } ]
}
```

```cpp
// include/logscan/scan.hpp
#pragma once
#include <cstddef>
#include <expected>
#include <filesystem>
#include <string_view>
#include <system_error>

namespace logscan {
struct Summary {
    std::size_t files = 0;
    std::size_t lines = 0;
    std::size_t errors = 0;
};
[[nodiscard]] bool is_error_line(std::string_view line) noexcept;
[[nodiscard]] std::expected<Summary, std::error_code>
scan_folder(const std::filesystem::path& dir, std::string_view extension = ".log");
}
```

```cpp
// src/scan.cpp
#include "logscan/scan.hpp"
#include <fstream>
#include <string>

namespace logscan {
bool is_error_line(std::string_view line) noexcept {
    return line.contains("ERROR") || line.contains("FATAL");   // C++23 contains()
}

std::expected<Summary, std::error_code>
scan_folder(const std::filesystem::path& dir, std::string_view extension) {
    std::error_code ec;
    std::filesystem::directory_iterator it(dir, ec);
    if (ec) return std::unexpected(ec);

    Summary s;
    for (const auto& entry : it) {
        if (!entry.is_regular_file() || entry.path().extension() != extension) continue;
        std::ifstream in(entry.path());
        if (!in) continue;                         // unreadable file: skip, don't abort
        ++s.files;
        for (std::string line; std::getline(in, line);) {
            ++s.lines;
            if (is_error_line(line)) ++s.errors;
        }
    }
    return s;
}
}
```

```cpp
// src/main.cpp
#include "logscan/scan.hpp"
#include <CLI/CLI.hpp>
#include <print>

int main(int argc, char** argv) {
    CLI::App app{"Count error lines in log files"};
    std::string dir = ".";
    std::string ext = ".log";
    app.add_option("dir", dir, "Folder to scan");
    app.add_option("--ext", ext, "File extension");
    CLI11_PARSE(app, argc, argv);

    auto result = logscan::scan_folder(dir, ext);
    if (!result) {
        std::println(stderr, "logscan: {}: {}", dir, result.error().message());
        return 2;                                   // distinct exit code for "couldn't run"
    }
    std::println("{} files, {} lines, {} errors", result->files, result->lines, result->errors);
    return result->errors > 0 ? 1 : 0;              // usable in scripts and CI
}
```

```yaml
# .github/workflows/ci.yml (excerpt)
jobs:
  build:
    strategy:
      matrix: { os: [windows-latest, ubuntu-latest, macos-latest] }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: lukka/get-cmake@latest        # pin a version in real use
      - uses: lukka/run-vcpkg@v11           # reads vcpkg.json; version from memory
      - run: cmake --preset asan
      - run: cmake --build --preset asan
      - run: ctest --preset asan
```

What makes this production-grade: the core is a library (`logscan_core`) so tests don't spawn the exe; errors are values with distinct exit codes (0 clean, 1 errors found, 2 couldn't run); there are no raw buffers; the same presets run locally and in CI; ASan runs on every push. On macOS, Apple Clang's `<print>`/`<expected>` support depends on the Xcode version — if it's missing, swap `std::println` for `std::cout << std::format(...)` (**unverified** for late-2026 Xcode).

## Pitfalls

| Mistake | Fix |
|---|---|
| Exposing C++ classes or STL types across the DLL boundary | Flat C functions and opaque pointers |
| Freeing memory allocated in another module | The module that allocates exports the free function |
| Mixing `/MT` and `/MD` | One CRT choice across all targets and the vcpkg triplet |
| No PDBs for Release builds | `/Zi` + `/DEBUG:FULL` always |
| Raw `new`/`delete` and `HANDLE`s | `unique_ptr`, WIL handle types |
| Injecting into games for an overlay | Use a separate transparent window; see anti-cheat notes |
| Committing `CMakeUserPresets.json` or `build/` | `.gitignore` them |
| No `builtin-baseline` in `vcpkg.json` | Builds drift as ports update; pin it |
| Calling the vendor SDK from several threads at once | Serialise calls in the shim (a `std::mutex`) unless the SDK documents thread safety |
| Letting a C++ exception escape an `extern "C"` function | It crashes the .NET process; catch everything at the boundary |
| Building only x64 when ARM64 users exist | Add an `arm64-windows-static` preset if the vendor ships ARM64 libs; otherwise disable the feature on ARM64 ([[Windows on ARM64 for Desktop Apps]]) |
| `cmake_minimum_required(VERSION 3.x)` below 3.5 copied from old answers | CMake 4 refuses it; use 3.25+ |
| Directory-level `add_compile_options` after `add_library` | Options only apply to later targets; set them first or use `target_compile_options` |
| "C with classes" code from an AI (raw `new`, `char*`, out-params) | Ask for C++20/23 idioms explicitly and reject raw ownership in review |

## FAQ

**Do I need C++ to call NVIDIA, AMD and Intel GPU SDKs?**
Usually only as a thin wrapper when the vendor ships static libraries or C++ classes; plain C exports can be called straight from C#. Keep all app logic in C# and the wrapper under a few hundred lines ([[GPU Vendor Wrapper Design]]).

**MSVC or clang-cl?**
Ship with MSVC, since it's what the Windows SDK and vendor samples target. Add a clang-cl CI build for better warnings and clang-tidy.

**Static or dynamic CRT for a DLL next to a C# app?**
Static (`/MT` plus the `x64-windows-static` triplet) so there's no VC++ Redistributable to install. Never free memory across modules either way.

**Why does `find_package` fail even though vcpkg installed the package?**
Usually the toolchain file isn't applied (configure was run before the preset existed) or the triplet differs. Delete `build/<preset>` and run `cmake --preset ...` again.

**Can I use C++ modules (`import std;`) yet?**
MSVC and CMake support them, but vcpkg ports and vendor SDKs mostly ship headers, so mixing is fiddly. Stay on headers for small shims; the exact support level in late 2026 is **unverified**.

**Is an in-game overlay safe to ship?**
A separate topmost window is the low-risk option. Injecting into a game's process can trigger anti-cheat bans; read [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Anti-Cheat Compatibility Checklist]] first.

**How do I debug a crash inside the C++ DLL from the C# app?**
Enable mixed-mode (native) debugging in the C# project, keep PDBs next to the DLL, and capture a dump on crash; WinDbg steps are in [[Debugging Techniques]].

**How should an AI agent work on the C++ part?**
Give it the C ABI header as the contract, the build commands, and a rule that every export is `noexcept` with try/catch. Review its marshalling and lifetime changes by hand ([[Reviewing AI-Generated Code Checklist]]).
**Which C++ standard should a new project target in late 2026?**
C++23 if every compiler in the CI matrix supports the library pieces you use (`std::expected`, `std::print`, `std::ranges::to`); otherwise C++20. C++26 features (reflection, contracts) are too new for shipped code unless one compiler is enough.

**Should a new CLI be written in C++ at all?**
Only if it must link a C++ library or share code with a C++ product. For a standalone tool, Go or Rust give memory safety and simpler cross-compiling ([[Go for Tools and CLIs]], [[Rust for App Developers]]).

**How do I stop an AI agent from writing old-style C++?**
Put the rules in `CLAUDE.md`/`AGENTS.md`: "C++23, RAII only, no raw new/delete, errors via std::expected, flat C ABI at boundaries, warnings are errors", and keep clang-tidy with `modernize-*` in CI so violations fail the build.

## Unverified / changes fast

- CMake current version (4.4.1 confirmed July 2026; 4.5.x seen in docs).
- MSVC support level for C++23 library pieces and C++26 reflection/contracts.
- vcpkg command names (`x-update-baseline`, `vcpkg add port`) and the imgui port feature names.
- Overlay window style recipe and `DwmExtendFrameIntoClientArea` detail.
- Everything here about compilers is from general knowledge unless listed in Sources.
- NVAPI function names, struct names and version macros in the worked example, and NVAPI's redistribution terms.
- `gtest_discover_tests(... DISCOVERY_MODE PRE_TEST)` behaviour is from CMake's GoogleTest module docs as remembered; check the current page.
- Added 2026-12-01: minimum compiler versions for `<print>` and `std::string_view::contains`, the `lukka/run-vcpkg` major, the MSVC `/d1reportTime` flag and Apple Clang's C++23 library coverage in current Xcode are from memory (**unverified**). CMake 4 removing compatibility with `cmake_minimum_required` below 3.5 is from the CMake 4.0 release notes as remembered.

## Real-world references

- [[Reference Repos - Gaming Utilities and Hardware Tools]]: open-source tools that wrap GPU and hardware vendor SDKs.
- [[Reference Repos - Windows Desktop Apps]]: PowerToys and Windows Terminal for large modern C++ on Windows.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]]: the C# half of every native call.
- [[Official Documentation Directory]]: Microsoft C++, Windows SDK and DirectX doc locations.
- [[Reading List - Books for App and Game Developers]]: design and game-programming books that apply to native code.
- CMake reference documentation: https://cmake.org/cmake/help/latest/
- vcpkg documentation: https://learn.microsoft.com/vcpkg/
- Microsoft C/C++ docs (MSVC, compiler options, linker errors): https://learn.microsoft.com/cpp/

## Sources

- https://herbsutter.com/2026/03/ — C++26 finalised March 2026 (checked 2026-11)
- https://theregister.com/2026/03/31/cplusplus26_approved/ — C++26 approval, reflection and contracts (checked 2026-11)
- https://www.infoq.com/news/2026/04/cpp-26-reflection-safety-async — C++26 feature overview (checked 2026-11)
- https://devblogs.microsoft.com/cppblog/c23-support-in-msvc-build-tools-14-51 — MSVC C++23 status (checked 2026-11)
- https://www.kitware.com/cmake-4-4-1-available-for-download/ — CMake 4.4.1 (checked 2026-11)
- https://cmake.org/cmake/help/latest/manual/cmake-presets.7.html — presets, user presets include rule (checked 2026-11)
- https://cmake.org/cmake/help/latest/release/4.0.html — removal of compatibility with CMake < 3.5 (doc home, not re-fetched 2026-12-01)
- https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines — ownership, rule of zero, interfaces (not re-fetched 2026-12-01)
- https://github.com/CLIUtils/CLI11 — CLI11 usage (not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Native Interop - P-Invoke, C++ and Native AOT]] · [[Rust for App Developers]] · [[Language Picker for App Makers]]
- [[Package Managers and Build Tools]] · [[Debugging Techniques]] · [[Profiling CPU and Memory]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Anti-Cheat Compatibility Checklist]] · [[Overlays, Widgets and Desktop Skins Build Guide]]
- [[GPU Vendor Wrapper Design]] · [[Stream Deck and OBS Plugins Build Guide]]
- [[Code Signing and SmartScreen]] · [[Packaging and Installers]]
- [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] (HLSL and DXC for DirectX overlays) · [[Test Runners per Language Compared]] (GoogleTest, Catch2, CTest)
- [[CLI Tools Build Guide]]
- [[Go for Tools and CLIs]]

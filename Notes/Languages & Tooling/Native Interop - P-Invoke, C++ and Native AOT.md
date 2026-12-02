---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, interop]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "How to call Win32, COM, C/C++ and Rust code from C# safely (LibraryImport, CsWin32, SafeHandle, callbacks, source-generated COM) and how to publish C# itself as native code with native AOT."
use-when: ["calling a Win32 API such as RegisterHotKey or display settings from C#", "wrapping a vendor C or C++ SDK for a .NET app", "calling a Rust or C++ DLL you wrote from C#", "publishing a CLI, helper or native DLL with native AOT", "diagnosing DllNotFoundException, EntryPointNotFoundException or access violations"]
stack: [csharp, dotnet, win32, cpp, rust, native-aot]
level: advanced
verified: 2026-11-28
---

# Native Interop - P-Invoke, C++ and Native AOT

> [!summary] TL;DR
> - New code uses **`LibraryImport`** (source-generated P/Invoke) or lets **CsWin32** generate Win32 signatures from a `NativeMethods.txt` list. Both are AOT- and trim-safe.
> - Keep every native boundary **C-shaped**: flat `extern "C"` functions, blittable structs, explicit lengths, opaque handles, and **the allocator frees**.
> - Wrap native handles in **`SafeHandle`**, keep callback delegates alive (or use `[UnmanagedCallersOnly]`), and match bitness.
> - **Native AOT** suits CLIs, background helpers and native DLLs (`NativeLib=Shared`). **WPF and WinForms can't be trimmed, so they can't be native-AOT published** in .NET 10.
> - Most interop crashes are layout, bitness or lifetime bugs. Check those three first; archive the PDBs for every release.

## Use this note when

- A gaming utility or security app needs Win32: display settings, hotkeys, `SetWindowDisplayAffinity`, DPAPI, window events.
- You need to wrap a vendor SDK written in C/C++ (NVAPI, ADLX and similar), or your own C++/Rust DLL.
- You want a small, instant-start C# executable or a native DLL written in C#.

Read instead: [[GPU Vendor Wrapper Design]] for wrapping GPU vendor SDKs, [[C++ for Apps - CMake, vcpkg and When to Use It]] for writing the C++ side, [[Rust for App Developers]] for the Rust side, [[Windows Display Settings Cookbook]] for ready recipes.

## Pick the mechanism

| Need | Use |
|---|---|
| Call a Win32 function | **`LibraryImport`** (source-generated P/Invoke), or let **CsWin32** generate it for you |
| Call your own C/C++ DLL | `extern "C"` exports + `LibraryImport` |
| Call a COM API | Built-in COM interop on the JIT runtime. With native AOT, use source-generated COM (`ComWrappers`, `[GeneratedComInterface]`, from general knowledge, so check the docs) because **built-in COM isn't available under native AOT on Windows** |
| Native code calls back into C# | `[UnmanagedCallersOnly]` + function pointers (`delegate* unmanaged<...>`) |
| A big C++ library with a rich API | Write a thin C wrapper DLL (flat functions, opaque handles). Don't use C++/CLI if you ever want AOT, because **C++/CLI isn't supported with native AOT** |
| Ship C# as a native DLL/EXE | **Native AOT** (`PublishAot`) |
| WinRT APIs (toasts, `Windows.Graphics.Capture`) | Target `net10.0-windows10.0.19041.0` (or later) to get the CsWinRT projections |
| A separate 32-bit DLL from a 64-bit app | Out-of-process helper + IPC (see [[IPC and Background Workers]]) |

## LibraryImport basics (verified)

`LibraryImport` arrived in .NET 7. The source generator writes the marshalling code **at compile time**, so there's no runtime IL stub. It works with trimming and AOT, and you can step through the generated code. Requirements: the method must be `static partial`, and the project needs `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>`.

Not run — check before use.

```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    [LibraryImport("user32.dll", EntryPoint = "MessageBoxW", StringMarshalling = StringMarshalling.Utf16, SetLastError = true)]
    internal static partial int MessageBox(nint hWnd, string text, string caption, uint type);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool RegisterHotKey(nint hWnd, int id, uint fsModifiers, uint vk);
}

// after a failing call:
if (!Native.RegisterHotKey(hwnd, 1, MOD_CONTROL | MOD_ALT, (uint)'V'))
    throw new System.ComponentModel.Win32Exception(Marshal.GetLastPInvokeError());
```

Differences from `DllImport`:

| DllImport | LibraryImport |
|---|---|
| `CharSet` | `StringMarshalling` (Utf16 / Utf8. **ANSI is gone**) |
| `CallingConvention` | `[UnmanagedCallConv(CallConvs = new[] { typeof(CallConvStdcall) })]` |
| `ExactSpelling`, `PreserveSig`, `BestFitMapping`, `ThrowOnUnmappableChar` | Not available. Give the exact entry point name, e.g. `MessageBoxW` |
| `extern` | `partial` |
| Runtime IL stub | Compile-time generated C# you can debug |
| Custom marshalling via `ICustomMarshaler` | `[NativeMarshalling]` + `[CustomMarshaller]` types |

An analyzer and code fixer (SYSLIB1050 to SYSLIB1069) converts existing `DllImport`s for you.

Also add once per assembly so the runtime doesn't probe odd folders and doesn't zero-init stack for every call (both well-known, but check the docs):

Not run — check before use.

```csharp
[assembly: System.Runtime.CompilerServices.DisableRuntimeMarshalling]   // only if every signature is blittable
[assembly: DefaultDllImportSearchPaths(DllImportSearchPath.System32 | DllImportSearchPath.AssemblyDirectory)]
```

`DisableRuntimeMarshalling` makes non-blittable signatures a compile error, which is a good guard for a hot-path interop assembly.

## CsWin32 (generated Win32 bindings)

Add the `Microsoft.Windows.CsWin32` package and list function names in a `NativeMethods.txt` file (`RegisterHotKey`, `GetForegroundWindow`, `SetWindowDisplayAffinity`, …). It generates correct signatures, structs and constants. These details are from general knowledge and weren't re-checked for this note.

Not run — check before use.

```text
// NativeMethods.txt  (one name per line; wildcards and constants allowed)
RegisterHotKey
UnregisterHotKey
GetForegroundWindow
GetWindowThreadProcessId
SetWinEventHook
UnhookWinEvent
EnumDisplayDevices
ChangeDisplaySettingsEx
SetWindowDisplayAffinity
MOD_*
WM_HOTKEY
```

Not run — check before use.

```json
// NativeMethods.json (optional settings)
{
  "$schema": "https://aka.ms/CsWin32.schema.json",
  "allowMarshaling": false,
  "public": false
}
```

Not run — check before use.

```csharp
using Windows.Win32;
using Windows.Win32.Foundation;
using Windows.Win32.UI.Input.KeyboardAndMouse;

HWND fg = PInvoke.GetForegroundWindow();
uint pid;
unsafe { PInvoke.GetWindowThreadProcessId(fg, &pid); }
bool ok = PInvoke.RegisterHotKey(hwnd, 1, HOT_KEY_MODIFIERS.MOD_CONTROL | HOT_KEY_MODIFIERS.MOD_ALT, 0x56);
```

| CsWin32 tip | Detail |
|---|---|
| `allowMarshaling: false` | Generates blittable, AOT-friendly signatures (pointers instead of marshalled types) |
| `SafeHandle` overloads | Generated for handle-returning APIs (e.g. `CloseHandle`-owned handles) when marshalling is on |
| Namespaces follow the Win32 metadata | `Windows.Win32.Graphics.Gdi`, `Windows.Win32.UI.WindowsAndMessaging`, etc. |
| Missing API? | It comes from the win32metadata project; check the API exists there |

## Marshalling rules that prevent crashes

| Rule | Detail |
|---|---|
| Prefer **blittable** types | `int`, `long`, `nint`, `double`, plain structs of those. They copy without conversion |
| `bool` is ambiguous | Win32 `BOOL` is 4 bytes. Add `[MarshalAs(UnmanagedType.Bool)]` |
| Strings on Windows | Use UTF-16 for `W` APIs. Use UTF-8 only if *your* C library expects it |
| Struct layout | `[StructLayout(LayoutKind.Sequential)]`, and match packing (`Pack = 1` if the C header uses `#pragma pack(1)`) |
| `cbSize` fields | Many Win32 structs need `cbSize = (uint)sizeof(T)` set before the call |
| Handles | Wrap them in a `SafeHandle` subclass so they're released even when exceptions happen |
| Buffers | Pass `Span<byte>` / `byte*` + length. The **allocator frees**: export `lib_free()` from your DLL, never free native memory with .NET APIs or the other way round |
| Callbacks | Keep the delegate alive (store it in a field) or use `[UnmanagedCallersOnly]` static methods, so the GC can't collect the callback |
| Bitness | A 64-bit process can only load 64-bit DLLs. `BadImageFormatException` means a mismatch |
| Fixed-size arrays in structs | Use C# `[InlineArray(N)]` structs or `fixed byte name[N]` in an `unsafe struct` |
| `out` strings | Pass a `char*`/`Span<char>` buffer plus capacity; never let native code allocate a string you free with .NET |

### Type mapping cheat sheet

| C / Win32 | C# |
|---|---|
| `int32_t`, `INT`, `LONG` | `int` |
| `uint32_t`, `UINT`, `DWORD` | `uint` |
| `int64_t`, `LONGLONG` | `long` |
| `size_t`, `SIZE_T` | `nuint` |
| `intptr_t`, `HANDLE`, `HWND`, `void*` | `nint` (or CsWin32's `HWND`/`HANDLE` structs) |
| `BOOL` | `int`, or `bool` with `[MarshalAs(UnmanagedType.Bool)]` |
| `bool` (C99/C++) | `byte`, or `bool` with `[MarshalAs(UnmanagedType.U1)]` |
| `wchar_t*` / `LPCWSTR` | `string` with `StringMarshalling.Utf16`, or `char*` |
| `const char*` (UTF-8) | `string` with `StringMarshalling.Utf8`, or `byte*` |
| `float` / `double` | `float` / `double` |
| `GUID` | `Guid` |
| Callback `int (*cb)(int)` | `delegate* unmanaged<int, int>` |

### SafeHandle example

Not run — check before use.

```csharp
internal sealed class WinEventHookHandle : SafeHandleZeroOrMinusOneIsInvalid
{
    public WinEventHookHandle() : base(ownsHandle: true) { }
    protected override bool ReleaseHandle() => Native.UnhookWinEvent(handle);
}

internal static unsafe partial class Native     // unsafe: function-pointer parameter
{
    [LibraryImport("user32.dll")]
    internal static partial WinEventHookHandle SetWinEventHook(
        uint eventMin, uint eventMax, nint hmodWinEventProc,
        delegate* unmanaged<nint, uint, nint, int, int, uint, uint, void> callback,
        uint idProcess, uint idThread, uint flags);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool UnhookWinEvent(nint hWinEventHook);
}
```

(`SetWinEventHook` with `WINEVENT_OUTOFCONTEXT` also needs a message loop on the calling thread, which WPF's UI thread provides.)

### Callback with `[UnmanagedCallersOnly]`

Not run — check before use.

```csharp
internal static unsafe class ForegroundHook
{
    private const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
    private const uint WINEVENT_OUTOFCONTEXT  = 0x0000;
    public static event Action<nint>? ForegroundChanged;

    public static WinEventHookHandle Start() =>
        Native.SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, 0,
                               &OnEvent, 0, 0, WINEVENT_OUTOFCONTEXT);

    [UnmanagedCallersOnly]
    private static void OnEvent(nint hook, uint evt, nint hwnd, int idObj, int idChild, uint thread, uint time)
    {
        try { ForegroundChanged?.Invoke(hwnd); }
        catch { /* never let exceptions cross into native code */ }
    }
}
```

This replaces polling `GetForegroundWindow` every 100 ms, which matters for any tool that reacts to the focused app, such as an audio switcher or a focus timer that pauses in some apps (see [[Profiling CPU and Memory]]).

## Your own C/C++ DLL

Not run — check before use.

```cpp
// audiodev.h  (C ABI, no C++ types across the boundary)
#ifdef __cplusplus
extern "C" {
#endif
__declspec(dllexport) int  ad_get_volume(int deviceIndex, int* outVolume);   // returns 0 = OK
__declspec(dllexport) int  ad_set_volume(int deviceIndex, int volume);
__declspec(dllexport) const char* ad_last_error(void);
#ifdef __cplusplus
}
#endif
```

Not run — check before use.

```csharp
[LibraryImport("audiodev")]
internal static partial int ad_get_volume(int deviceIndex, out int volume);
```

Check exports with `dumpbin /exports audiodev.dll` (from a Developer PowerShell for VS). If you get `EntryPointNotFoundException`, the name is wrong or C++ name mangling is on because `extern "C"` is missing.

Boundary design rules for your own DLL:

| Rule | Why |
|---|---|
| Return an error code (`int`, 0 = OK) and use out-params for results | Exceptions must never cross the boundary |
| Catch every C++ exception inside each exported function | An exception escaping into .NET kills the process |
| Opaque handles: `typedef struct ad_ctx ad_ctx;` + `ad_create` / `ad_destroy` | Hides C++ classes, lets C# wrap it in a `SafeHandle` |
| Version function: `int ad_abi_version(void)` | Detect a stale DLL at startup |
| Thread-local last error (`ad_last_error`) | Rich messages without allocating across the boundary |
| No STL types (`std::string`, `std::vector`) in signatures | Different CRTs and layouts |
| Build with the same architecture as the app (x64, ARM64) | Bitness |

The C++ side (CMake, vcpkg, warnings, sanitizers) is in [[C++ for Apps - CMake, vcpkg and When to Use It]].

## Rust DLL vs C++ DLL for a C# app

| | Rust `cdylib` | C++ DLL |
|---|---|---|
| Export syntax | `#[unsafe(no_mangle)] pub extern "C" fn` (2024 edition) | `extern "C" __declspec(dllexport)` |
| Memory safety inside the DLL | Enforced by the compiler (outside `unsafe`) | Your responsibility (ASan, reviews) |
| Panics / exceptions | Use `panic = "abort"` or `catch_unwind` at every export | `try/catch(...)` at every export |
| Strings | `*const u8` + length, or `CString` with a `free` export | `const char*` / `const wchar_t*` + length |
| Win32 / DirectX access | `windows` crate | Native headers, WIL, ComPtr |
| Vendor SDKs with C++ headers | Needs bindgen or a C shim | Direct |
| Build integration | cargo in CI | CMake + vcpkg |
| Best for | Encryption cores, parsers, file formats | Overlays, hooks, GPU/vendor SDKs |

## Native AOT (verified)

Native AOT compiles your app to native code at publish time. The result is self-contained with **no JIT**, starts faster, uses less memory, and runs without .NET installed.

Not run — check before use.

```xml
<PropertyGroup>
  <PublishAot>true</PublishAot>   <!-- in the csproj, so the analyzers run during normal builds too -->
</PropertyGroup>
```

Not run — check before use.

```powershell
dotnet publish -c Release -r win-x64
```

**Prerequisite on Windows:** Visual Studio with the **Desktop development with C++** workload (all default components). The native linker comes from there.

| Limitation | Consequence for you |
|---|---|
| No dynamic assembly loading (`Assembly.LoadFile`) | No runtime plugin DLLs. Plugins have to be separate processes or compiled in (see [[Plugin and Extension Architectures]]) |
| No `Reflection.Emit` | Some serialisers, mappers and DI containers break. Use source generators (`System.Text.Json` context, `[GeneratedRegex]`) |
| No C++/CLI | Use a C ABI wrapper |
| Windows: no built-in COM | Use source-generated COM or avoid COM |
| Trimming is **required** | Fix every trim/AOT warning. Reflection-heavy libraries are the usual problem |
| Single-file by design | Some single-file API incompatibilities apply (e.g. `Assembly.Location` is empty) |
| `System.Linq.Expressions` is interpreted | Slower dynamic LINQ |
| Generic instantiations over structs are all pre-generated | The binary can grow |
| Debug symbols go to a separate `.pdb` on Windows | **Keep the PDB** for every release so you can read crash dumps (see [[Debugging Techniques]]) |
| No cross-OS compilation | Build Windows binaries on Windows (CI Windows runner) |

Library authors: set `<IsAotCompatible>true</IsAotCompatible>`. It enables the trim, single-file and AOT analyzers. `<VerifyReferenceAotCompatibility>true</VerifyReferenceAotCompatibility>` warns (IL3058) about references that aren't annotated as AOT-compatible. The annotation is new in .NET 10, so older packages trigger false alarms.

**WPF / WinForms and AOT (now confirmed):** Microsoft's trimming-incompatibilities page says trimming is **disabled in the SDK for WPF** (heavy reflection) and **for WinForms** (almost no WinForms app runs without built-in COM marshalling). Native AOT requires trimming, so neither can be native-AOT published. Community experiments exist (a WPF AOT fork, the `WinFormsComInterop` package) but are not supported. Avalonia XPF claims AOT support because it avoids COM. Realistic AOT targets for you are **CLI tools, background helpers/services, native DLLs, and file-based scripts** (which default to AOT in .NET 10). A common split: WPF UI (JIT, ReadyToRun) + an AOT helper process for the always-on background work.

### Size and startup tips for AOT

| Property | Effect |
|---|---|
| `<OptimizationPreference>Size</OptimizationPreference>` | Smaller binary (`Speed` for throughput) |
| `<InvariantGlobalization>true</InvariantGlobalization>` | Drops ICU data; only if you don't need culture-specific formatting |
| `<UseSystemResourceKeys>true</UseSystemResourceKeys>` | Strips exception message resources (worse error text) |
| `<StackTraceSupport>false</StackTraceSupport>` | Smaller, but stack traces lose method names (bad for support) |
| `<IlcGenerateMstatFile>true</IlcGenerateMstatFile>` | Size report to see what's taking space (property name from general knowledge) |
| Avoid `System.Linq.Expressions`, `dynamic`, reflection-based DI scanning | Fewer warnings, smaller output |

Property names above are from general knowledge; check the native AOT optimisation docs.

### Exporting C# functions as a native DLL

Not run — check before use.

```csharp
public static class Exports
{
    [UnmanagedCallersOnly(EntryPoint = "tx_word_count")]
    public static unsafe int WordCount(nint utf8, int length)
    {
        var span = new ReadOnlySpan<byte>((void*)utf8, length);   // unsafe: needs AllowUnsafeBlocks
        return CountWords(span);
    }
}
```

Not run — check before use.

```powershell
dotnet publish -c Release -r win-x64 -p:NativeLib=Shared   # property name from general knowledge; check the docs
# NativeLib=Static produces a .lib for static linking (also unverified here)
```

Rules for C#-as-a-DLL: only blittable parameters, no exceptions escaping (wrap the body in `try/catch` and return an error code), and each AOT DLL carries its own runtime and GC, so don't load several of them into one process casually.

## Debugging interop problems

| Exception / symptom | Likely cause | Check |
|---|---|---|
| `DllNotFoundException` | The DLL isn't next to the exe, isn't on the search path, or one of *its* dependencies is missing (e.g. the VC++ runtime) | `dumpbin /dependents x.dll`, Process Monitor filtered on `NAME NOT FOUND` |
| `EntryPointNotFoundException` | Missing `extern "C"`, or the wrong A/W suffix | `dumpbin /exports` |
| `BadImageFormatException` | x86/x64/ARM64 mismatch | `dumpbin /headers x.dll \| findstr machine` |
| `AccessViolationException` / silent crash | Wrong struct layout, buffer too small, use-after-free, or a collected callback | Get a native dump and open it in WinDbg |
| `MarshalDirectiveException` | A type can't be marshalled that way | Use blittable types or a custom marshaller |
| Garbage strings | UTF-8 vs UTF-16 mismatch, or A vs W entry point | Match `StringMarshalling` to the export |
| Wrong values in struct fields | Packing or field order mismatch | Compare `sizeof` on both sides (`Marshal.SizeOf<T>()` / `sizeof(T)` in C) |
| `GetLastError` returns 0 after a failure | `SetLastError = true` missing, or another call ran in between | Read `Marshal.GetLastPInvokeError()` immediately |
| Hook stops firing after a while | Callback delegate was garbage collected | Store it in a static field or use `[UnmanagedCallersOnly]` |
| Works in Debug, crashes in Release/AOT | A trimming warning you ignored, or a timing-dependent lifetime bug | Treat IL2xxx/IL3xxx warnings as errors |
| Antivirus or anti-cheat blocks the DLL | Unsigned native DLL loaded into a game-adjacent process | Sign it; see [[Anti-Cheat Compatibility Checklist]] |

For binaries you didn't build (vendor DLLs you're allowed to inspect), the installed reverse-engineering toolkits (REA, Craft Anything) can list exports and native call boundaries.

## Decision guide

| Situation | Do this |
|---|---|
| One or two Win32 calls | CsWin32 (or hand-written `LibraryImport`) |
| A whole Win32 area (displays, windows, input) | CsWin32 with `allowMarshaling: false` |
| Vendor C SDK | Hand-written `LibraryImport` over its header, plus `SafeHandle` wrappers |
| Vendor C++ SDK | Thin C wrapper DLL in C++, then `LibraryImport` |
| Security-critical parsing or crypto in native code | Rust `cdylib` |
| You want C# logic callable from C/C++/Rust | Native AOT `NativeLib=Shared` |
| You need a tiny always-running helper | Native AOT console app (no window), started by the WPF app |
| You want WPF/WinForms as native AOT | Not supported; use ReadyToRun + self-contained, or move the UI to Avalonia |

## Checklist

- [ ] All new P/Invokes use `LibraryImport` or CsWin32; analyzers SYSLIB1050+ show no warnings.
- [ ] Every handle has a `SafeHandle` or a deterministic `Dispose`.
- [ ] Callbacks are `[UnmanagedCallersOnly]` or held in static fields.
- [ ] Struct sizes verified on both sides.
- [ ] Native DLLs are built for the same architecture and signed.
- [ ] VC++ runtime dependency handled (static CRT or redist in the installer).
- [ ] AOT projects have zero IL2xxx / IL3xxx warnings.
- [ ] PDBs for every native and AOT binary archived per release.

## Worked example

**Goal:** a small read-only probe of the kind a night-light or screen-dimmer tray tool needs before it touches anything. It reads the primary screen's gamma ramp through `LibraryImport`, wraps the screen DC in a `SafeHandle`, uses an `[InlineArray]` struct instead of a marshalled array (so `DisableRuntimeMarshalling` can stay on), checks the struct size, and is published with native AOT. The same pattern applies to any vendor or Win32 call: blittable struct, `SafeHandle`, error handling, size check.

Steps:

1. Create `dotnet new console -n GammaProbe`, then set `AllowUnsafeBlocks`, `PublishAot` and `TreatWarningsAsErrors` in the csproj (below).
2. Model `GAMMARAMP` (3 × 256 `WORD`s = 1,536 bytes) as three `[InlineArray(256)]` channels. Arrays inside structs aren't blittable. Inline arrays are.
3. Wrap `GetDC`/`ReleaseDC` in a `SafeHandleZeroOrMinusOneIsInvalid` subclass, so the DC is released even when an exception is thrown.
4. Treat `FALSE` as a normal result, not a crash. Print `Marshal.GetLastPInvokeError()` and return an exit code.
5. Publish: `dotnet publish -c Release -r win-x64 -o out`.

Ran with .NET SDK 10.0.404 on 2026-11-28 (Windows 11, NVIDIA RTX 3070 Ti, driver 32.0.16.1088) with an earlier code comment; only that comment changed since, so re-run before use. `dotnet run` and the native AOT publish both succeeded, and the AOT exe was **972 KB**. On this machine `GetDeviceGammaRamp` returned `FALSE` with `GetLastError = 0`. A classic `DllImport` cross-check from PowerShell, using both `GetDC(NULL)` and `CreateDC("DISPLAY")`, also returned `False`. So the failure comes from the display/driver setup, not the marshalling. Lesson for any tool that relies on it: the GDI gamma ramp is **not always available**. Detect that and fall back to another path or switch the feature off with a clear message. Don't assume it works.

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0-windows</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <PublishAot>true</PublishAot>
    <InvariantGlobalization>true</InvariantGlobalization>
  </PropertyGroup>
</Project>
```

```csharp
using System.ComponentModel;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

[assembly: System.Runtime.CompilerServices.DisableRuntimeMarshalling]

// Read-only probe: the current gamma ramp of the primary screen (what a night-light or gamma tool changes).
using var dc = ScreenDc.Open();
var ramp = new GammaRamp();
if (!Native.GetDeviceGammaRamp(dc, ref ramp))
{
    int err = Marshal.GetLastPInvokeError();
    Console.WriteLine($"GetDeviceGammaRamp failed, GetLastError={err}. Driver, HDR or a remote/virtual display may not expose a gamma ramp.");
    return 2;
}

Console.WriteLine($"sizeof(GammaRamp) = {System.Runtime.CompilerServices.Unsafe.SizeOf<GammaRamp>()} bytes (expect 1536)");
Console.WriteLine($"red[0]={ramp.Red[0]} red[128]={ramp.Red[128]} red[255]={ramp.Red[255]}");
Console.WriteLine(IsLinear(ramp) ? "Ramp looks like the default linear ramp" : "Ramp has been changed by something (night light, vendor panel, another app)");
return 0;

static bool IsLinear(in GammaRamp r)
{
    for (int i = 0; i < 256; i++)
        if (Math.Abs(r.Red[i] - i * 257) > 512) return false;
    return true;
}

[System.Runtime.CompilerServices.InlineArray(256)]
internal struct Channel { private ushort _e0; }

[StructLayout(LayoutKind.Sequential)]
internal struct GammaRamp { public Channel Red; public Channel Green; public Channel Blue; }

internal sealed class ScreenDc : SafeHandleZeroOrMinusOneIsInvalid
{
    public ScreenDc() : base(ownsHandle: true) { }
    public static ScreenDc Open()
    {
        var h = Native.GetDC(0);
        if (h.IsInvalid) throw new Win32Exception("GetDC failed");
        return h;
    }
    protected override bool ReleaseHandle() => Native.ReleaseDC(0, handle) == 1;
}

internal static partial class Native
{
    [LibraryImport("user32.dll")]
    internal static partial ScreenDc GetDC(nint hWnd);

    [LibraryImport("user32.dll")]
    internal static partial int ReleaseDC(nint hWnd, nint hDC);

    [LibraryImport("gdi32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool GetDeviceGammaRamp(ScreenDc hdc, ref GammaRamp ramp);
}
```

A real AOT publish error hit during this run, with the fix:

| Error | Cause | Fix |
|---|---|---|
| `MSB3073 ... 'vswhere.exe' is not recognized as an internal or external command ... link.exe ... exited with code 123` (from `Microsoft.NETCore.Native.targets`) | The ILCompiler targets call `vswhere.exe` to find the MSVC linker, and `%ProgramFiles(x86)%\Microsoft Visual Studio\Installer` wasn't on `PATH` in that shell | Put the Installer folder on `PATH` (`$env:PATH = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer;" + $env:PATH`) or publish from a Developer PowerShell for VS. After that change, the publish worked |

Moving this into the real app:

- Do the *write* side (`SetDeviceGammaRamp`) only from the user's own action. Keep the original ramp so you can restore it on exit or crash. Windows also rejects ramps that stray too far from linear (behaviour from general knowledge, **unverified** limits).
- Put the probe behind an interface (`IGammaBackend`) so other backends (for example a GPU vendor SDK, see [[GPU Vendor Wrapper Design]]) can sit next to it. The app then picks whichever one reports "available" at startup.
- Run it inside the WPF process with the JIT. Native AOT only matters if you split this into a helper exe.

## What great looks like

An interop layer is production-grade when:

- [ ] All native declarations live in **one `internal static partial class NativeMethods`** (or CsWin32's generated `PInvoke`) per library; nothing else in the app sees `IntPtr`, pointers or `Marshal`.
- [ ] Every declaration uses **`LibraryImport`** with `SetLastError = true` where the API documents `GetLastError`, explicit `StringMarshalling`, and `[MarshalAs]` on every `bool`.
- [ ] **Every handle is a `SafeHandle`** subclass; every native allocation has exactly one documented owner and free path.
- [ ] Structs are **blittable** and a unit test asserts `Unsafe.SizeOf<T>()` and key field offsets against the C header.
- [ ] Callbacks are `[UnmanagedCallersOnly]` static methods, or delegates kept alive for as long as native code can call them.
- [ ] `IsAotCompatible`/`PublishAot` analyzers are on and the build has **zero trim/AOT warnings**.
- [ ] Native binaries ship per RID (`runtimes/<rid>/native/`), are signed, and their PDBs are archived next to the managed ones.
- [ ] A safe managed wrapper turns error codes into exceptions or result types, so callers never see raw native return values.

## Idiomatic vs AI-typical interop

Assistants trained on .NET Framework-era answers still produce the left column.

Not run — check before use.

```csharp
// AI-typical (.NET Framework style): runtime marshalling, IntPtr handles, StringBuilder buffers
[DllImport("user32.dll", CharSet = CharSet.Auto)]
static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);

[DllImport("kernel32.dll")]
static extern IntPtr OpenProcess(uint access, bool inherit, int pid);   // bool marshalled implicitly, handle leaks

var sb = new StringBuilder(256);
GetWindowText(hwnd, sb, sb.Capacity);
```

```csharp
// Idiomatic .NET 10: source-generated, explicit marshalling, SafeHandle, Span buffers
internal static partial class NativeMethods
{
    [LibraryImport("user32.dll", EntryPoint = "GetWindowTextW", SetLastError = true)]
    internal static unsafe partial int GetWindowText(nint hWnd, char* text, int maxCount);

    [LibraryImport("kernel32.dll", SetLastError = true)]
    internal static partial SafeProcessHandle OpenProcess(
        uint desiredAccess, [MarshalAs(UnmanagedType.Bool)] bool inheritHandle, uint processId);
}

internal static class Windows
{
    public static unsafe string GetTitle(nint hwnd)
    {
        Span<char> buffer = stackalloc char[512];
        fixed (char* p = buffer)
        {
            int n = NativeMethods.GetWindowText(hwnd, p, buffer.Length);
            if (n == 0 && Marshal.GetLastPInvokeError() is int err and not 0)
                throw new Win32Exception(err);
            return new string(buffer[..n]);
        }
    }
}
```

| AI-typical | Idiomatic | Why |
|---|---|---|
| `[DllImport]` everywhere | `[LibraryImport]` or CsWin32 | Source-generated, AOT/trim-safe, debuggable |
| `CharSet.Auto` | `EntryPoint = "...W"` + UTF-16, or `StringMarshalling.Utf8` for C libraries | `Auto` is a legacy guess |
| `StringBuilder` output buffers | `Span<char>`/`stackalloc` or `char[]` from `ArrayPool` | `StringBuilder` marshalling isn't supported by `LibraryImport` |
| `IntPtr` for handles | `SafeHandle` subclasses (`SafeFileHandle`, `SafeProcessHandle`, your own) | Released on exceptions, protected against recycling races |
| `Marshal.GetLastWin32Error()` | `Marshal.GetLastPInvokeError()` | Clearer name for the same idea; works with `SetLastError = true` |
| Pinning with `GCHandle.Alloc(..., Pinned)` for a single call | `fixed` or `Span` pinning | Shorter lifetime, can't leak |
| `Marshal.AllocHGlobal` without `try/finally` | `NativeMemory.Alloc`/`Free` in `try/finally`, or stack/pooled buffers | No leaks on exceptions |
| Copying large arrays to pass them | Pass `Span<T>`/`ReadOnlySpan<T>` (blittable `T`) | Zero-copy |
| Hand-written Win32 constants (`const int WM_HOTKEY = 0x0312;`) | CsWin32 generates them | No typos |

## Common AI mistakes with interop

| Mistake | Symptom | Fix |
|---|---|---|
| Declaring `bool` with no `MarshalAs` under `LibraryImport` | Compile error SYSLIB1051 (non-blittable) | `[MarshalAs(UnmanagedType.Bool)]` for Win32 `BOOL`, `U1` for C `bool` |
| `long` for a C `long` on Windows | Garbage values / stack corruption | C `long` is 32-bit on Windows, 64-bit on Linux/macOS: use `CLong`/`CULong` or `int` per platform |
| `int` for `size_t` / pointers | Truncated on 64-bit | `nuint` / `nint` |
| Assuming the library name has an extension (`"mylib.dll"`) | Fails on Linux/macOS | Use `"mylib"`; the runtime probes `mylib.dll`, `libmylib.so`, `libmylib.dylib` |
| Marshalling UTF-8 strings from a C library with the default | Mojibake or crash | `StringMarshalling = StringMarshalling.Utf8` |
| Freeing a native string with `Marshal.FreeHGlobal` | Heap corruption | Call the library's own free function |
| Using `Marshal.SizeOf` on a struct used with `LibraryImport` | Different size than the real layout when marshalling rules differ | `Unsafe.SizeOf<T>()` / `sizeof(T)` for blittable structs |
| Calling a blocking native function on the UI thread | UI freezes | `await Task.Run(...)` around it, with a cancellation path if the API supports one |

## Second worked example - a cross-platform .NET CLI that loads its own native library

**Goal:** a CLI (`imgsig`, prints a perceptual hash of images) whose hot loop lives in a small **Rust** library (`imghash`) built for Windows x64, Linux x64 and macOS arm64, packed so `dotnet tool install` works on all three. This rotates away from the Windows-only display probe above. The Rust side follows [[Rust for App Developers]] (`cdylib`, `#[unsafe(no_mangle)] extern "C"`).

The C contract (the header both sides agree on):

```c
// imghash.h
#include <stdint.h>
#include <stddef.h>
// Returns 0 on success; writes a 64-bit hash. Never panics across the boundary.
int32_t imghash_dhash(const uint8_t* rgba, size_t len, uint32_t width, uint32_t height, uint64_t* out_hash);
// Returns a static, NUL-terminated UTF-8 version string. Caller must NOT free it.
const char* imghash_version(void);
```

Not run — check before use.

```csharp
// Native/ImgHash.cs
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;

internal static partial class ImgHash
{
    private const string Lib = "imghash";   // no extension: probes imghash.dll / libimghash.so / libimghash.dylib

    [LibraryImport(Lib, EntryPoint = "imghash_dhash")]
    private static unsafe partial int DHashNative(byte* rgba, nuint len, uint width, uint height, ulong* outHash);

    [LibraryImport(Lib, EntryPoint = "imghash_version")]
    private static partial nint VersionNative();

    public static string Version => Marshal.PtrToStringUTF8(VersionNative()) ?? "unknown";

    public static unsafe ulong DHash(ReadOnlySpan<byte> rgba, uint width, uint height)
    {
        if ((ulong)rgba.Length != (ulong)width * height * 4)
            throw new ArgumentException("Buffer must be width*height*4 bytes (RGBA).", nameof(rgba));

        ulong hash;
        fixed (byte* p = rgba)
        {
            int rc = DHashNative(p, (nuint)rgba.Length, width, height, &hash);
            if (rc != 0) throw new InvalidOperationException($"imghash_dhash failed with code {rc}");
        }
        return hash;
    }

    // Optional: load from a custom folder (plugins, portable installs) before first use
    [ModuleInitializer]
    internal static void RegisterResolver() =>
        NativeLibrary.SetDllImportResolver(typeof(ImgHash).Assembly, (name, asm, path) =>
        {
            if (name != Lib) return nint.Zero;                     // default probing for everything else
            var custom = Environment.GetEnvironmentVariable("IMGHASH_PATH");
            return custom is not null && NativeLibrary.TryLoad(custom, out var h) ? h : nint.Zero;
        });
}
```

```xml
<!-- imgsig.csproj (excerpt) -->
<PropertyGroup>
  <OutputType>Exe</OutputType>
  <TargetFramework>net10.0</TargetFramework>
  <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  <PackAsTool>true</PackAsTool>
  <ToolCommandName>imgsig</ToolCommandName>
  <IsAotCompatible>true</IsAotCompatible>
  <Nullable>enable</Nullable>
  <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
</PropertyGroup>
<ItemGroup>
  <!-- Built by CI from the Rust crate, one per RID -->
  <None Include="native/win-x64/imghash.dll"        Pack="true" PackagePath="runtimes/win-x64/native/"   CopyToOutputDirectory="PreserveNewest" />
  <None Include="native/linux-x64/libimghash.so"    Pack="true" PackagePath="runtimes/linux-x64/native/" />
  <None Include="native/osx-arm64/libimghash.dylib" Pack="true" PackagePath="runtimes/osx-arm64/native/" />
</ItemGroup>
```

Test that guards the contract:

```csharp
[Fact]
public void DHash_is_stable_for_a_known_image()
{
    var rgba = new byte[8 * 8 * 4];             // all-black 8x8
    Assert.Equal(0UL, ImgHash.DHash(rgba, 8, 8));
    Assert.StartsWith("0.", ImgHash.Version);
}
```

Design points:

- The **version string is static** in Rust (`c"0.3.1".as_ptr()`), so there's nothing to free. Any function returning heap memory would need an exported `imghash_free`.
- The length check happens in C# **before** crossing the boundary; the Rust side checks again and returns an error code instead of panicking (`std::panic::catch_unwind` around the body).
- `DllImportResolver` is optional; without it, the runtime finds `runtimes/<rid>/native/` automatically for NuGet-packaged tools. Exact probing for `dotnet tool` packages with RID-specific assets is **unverified** — test `dotnet tool install --add-source ./nupkg imgsig` on each OS in CI.
- macOS will refuse an unsigned, quarantined `.dylib` downloaded outside a package manager; signing and notarisation are covered in [[Mac and Linux Versions of Desktop Tools]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Passing a C# lambda as a callback without keeping a reference | Static field or `[UnmanagedCallersOnly]` |
| Freeing native memory with `Marshal.FreeHGlobal` that the DLL allocated with `malloc` | Export a `lib_free` and call it |
| `bool` without `MarshalAs` | Specify `Bool` (4 bytes) or `U1` (1 byte) |
| C++ exceptions crossing into .NET | `try/catch(...)` in every export |
| Assuming WPF can be AOT-published | It can't; trimming is disabled for WPF |
| Loading a 32-bit vendor DLL into a 64-bit app | Out-of-process 32-bit helper |
| Shipping without the VC++ runtime | Static CRT (`/MT`) or include the redist |
| Ignoring trim warnings "because it runs" | They become runtime crashes in AOT |
| Marshalled arrays (`ushort[]`) inside structs with `DisableRuntimeMarshalling` on | Use `[InlineArray(N)]` or `fixed` buffers so the struct stays blittable |
| Treating every `FALSE` from GDI/display APIs as a bug in your code | Some APIs fail on certain drivers or HDR setups with `GetLastError = 0`; cross-check with a second caller before debugging marshalling |
| AOT publish failing only on one machine | Usually missing C++ workload or `vswhere.exe` not on `PATH`; see the worked example |
| `long` in a signature for a C `long` | 32-bit on Windows, 64-bit elsewhere; use `CLong`/`CULong` or the fixed-width C type in the header |
| `"mylib.dll"` hard-coded in `LibraryImport` | Use the bare name so Linux/macOS probing works |
| `StringBuilder` buffers carried over from old answers | Not supported by `LibraryImport`; use `Span<char>` + `fixed` |

## FAQ

**`DllImport` or `LibraryImport` for new code?**
`LibraryImport`. It's source-generated, AOT- and trim-safe, and you can step into the generated code. Keep `DllImport` only in old code, or for `CharSet.Ansi` APIs where no `W` version exists.

**Should I hand-write signatures or use CsWin32?**
Use CsWin32 for Win32 APIs. It generates correct structs, constants and `SafeHandle` overloads from Microsoft's metadata. Hand-write only vendor SDK functions, which aren't in win32metadata.

**Can my WPF tray app be native AOT?**
No. The SDK disables trimming for WPF, and AOT needs trimming. Ship it self-contained with ReadyToRun. If you want a tiny always-running piece, split it into an AOT helper exe.

**How do I call an NVIDIA or AMD SDK from C#?**
Write a thin C wrapper DLL in C++ (flat `extern "C"` functions, opaque handles, error codes), then `LibraryImport` it. See [[GPU Vendor Wrapper Design]] and [[Intel Arc Colour Control with IGCL]].

**Why does my hook callback stop firing after a few minutes?**
The delegate you passed was garbage-collected. Use an `[UnmanagedCallersOnly]` static method with a function pointer (as in this note), or keep the delegate in a static field.

**How do I check a struct matches the C header?**
Print `Unsafe.SizeOf<T>()` (or `sizeof(T)` in an unsafe block) and compare it with `sizeof` in a tiny C test, or with the documented size. Do this once in a unit test so a field change can't slip through.

**Rust or C++ for the native core of a security app (file encryptor, authenticator)?**
Rust `cdylib`, because parsing and crypto benefit from memory safety. C++ is for overlays, hooks and vendor SDKs. See [[Rust for App Developers]].

**Does a native AOT DLL need .NET installed on the user's PC?**
No. It carries its own runtime and GC. That also means each AOT DLL loaded into one process brings its own runtime copy, so don't stack several.
**How do I ship a native library inside a NuGet package or .NET tool?**
Put each build under `runtimes/<rid>/native/` in the package (`win-x64`, `linux-x64`, `osx-arm64`, …). The runtime picks the right one at load time. Test each RID in CI; see the second worked example.

**What's the C# type for C's `long`, `size_t` and `wchar_t`?**
`long` → `CLong` (32-bit on Windows, 64-bit on Unix); `size_t` → `nuint`; `wchar_t` → `char` on Windows (UTF-16) but 32-bit on Linux/macOS, so avoid `wchar_t` in cross-platform headers and use UTF-8 `char*`.

## Unverified / changes fast

- CsWin32 package details and `NativeMethods.json` options (general knowledge; check the repo README).
- Source-generated COM attribute names (`[GeneratedComInterface]`, `ComWrappers`).
- `NativeLib=Shared` / `Static` property values and the AOT size properties.
- `DisableRuntimeMarshalling` / `DefaultDllImportSearchPaths` usage notes.
- Whether a future .NET makes WPF trimmable (watch the WPF what's-new pages).
- Exactly which setups make `GetDeviceGammaRamp` fail. It failed on the test machine on 2026-11-28 (NVIDIA driver 32.0.16.1088). HDR being on is the usual suspect, but that wasn't confirmed.
- ILCompiler package 10.0.15 was used by the 2026-11-28 publish. The ILCompiler version follows the runtime patch.
- Added 2026-12-01: exact RID-specific native asset probing for `dotnet tool` packages, and SYSLIB1051 as the diagnostic ID for non-blittable `bool` are from memory (**unverified**). `CLong`/`CULong`, `NativeLibrary.SetDllImportResolver`, `Marshal.GetLastPInvokeError` and `[ModuleInitializer]` are long-standing .NET APIs.

## Real-world references

- [[Cookbook - Win32 and P-Invoke for Desktop Apps]]: ready `LibraryImport`/CsWin32 recipes for hotkeys, windows, displays and DPAPI.
- [[Windows Display Settings Cookbook]] and [[DDC-CI Monitor Control from CSharp]]: display interop applied to this example apps.
- [[Reference Repos - Windows Desktop Apps]]: PowerToys and EarTrumpet are large C# codebases that call Win32 heavily.
- [[Reference Repos - Gaming Utilities and Hardware Tools]]: hardware tools that wrap vendor SDKs.
- [[Errors and Fixes - .NET Build and Runtime]]: more `DllNotFoundException` / trimming fixes.
- [[Official Documentation Directory]]: Microsoft Learn sections for interop and Win32.
- Native interop docs: https://learn.microsoft.com/en-us/dotnet/standard/native-interop/
- CsWin32 repo: https://github.com/microsoft/CsWin32

## Sources

- https://learn.microsoft.com/en-us/dotnet/standard/native-interop/pinvoke-source-generation — LibraryImport, differences from DllImport (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/ — native AOT, limitations, C++ workload prerequisite (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/deploying/trimming/incompatibilities — WPF and WinForms trimming disabled in the SDK (checked 2026-11)
- https://github.com/kant2002/WinFormsComInterop/blob/main/README.md — community ComWrappers for WinForms AOT (checked 2026-11)
- https://docs.avaloniaui.net/xpf/deployment/native-aot — Avalonia XPF AOT (checked 2026-11)
- Local run on 2026-11-28: .NET SDK 10.0.404, `dotnet run` + `dotnet publish -r win-x64` with `PublishAot`, the vswhere PATH error and fix, the 972 KB output and the gamma-ramp failure (checked 2026-11-28)
- https://learn.microsoft.com/dotnet/standard/native-interop/best-practices — native interop best practices, `CLong`, string marshalling (doc home, not re-fetched 2026-12-01)
- https://learn.microsoft.com/dotnet/standard/native-interop/native-library-loading — native library probing and `SetDllImportResolver` (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[C++ for Apps - CMake, vcpkg and When to Use It]] · [[Rust for App Developers]] · [[Modern CSharp Cheat Sheet]]
- [[GPU Vendor Wrapper Design]] · [[Windows Display Settings Cookbook]]
- [[Tray Startup Single Instance and Hotkeys]] · [[IPC and Background Workers]]
- [[Debugging Techniques]] · [[Profiling CPU and Memory]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Anti-Cheat Compatibility Checklist]]
- [[Mac and Linux Versions of Desktop Tools]]
- [[CLI Tools Build Guide]]
- [[Code Generation - Source Generators, Schemas and API Clients]] — source generators that keep AOT apps reflection-free

---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, windows, webview2, wpf, winui3, hybrid, security, interop]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Embedding web content in a .NET desktop app with WebView2: when a hybrid UI makes sense, runtime distribution (Evergreen vs Fixed Version), user data folder placement, async initialisation, serving local files through a virtual host, typed JSON messaging between C# and JavaScript, navigation and permission lockdown, the WPF airspace problem, memory and process model, and why sign-in belongs in the system browser."
use-when: ["showing HTML, Markdown previews, rich text, charts or a web dashboard inside a WPF or WinUI 3 app", "building a hybrid desktop app with a React/Svelte UI and a .NET backend", "WebView2 fails to start, shows a blank page, or crashes when the app is installed in Program Files", "passing messages safely between C# and JavaScript", "locking down an embedded browser so web content can't reach native code", "deciding whether to use WebView2, Tauri or Electron"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, webview2, javascript, typescript]
level: intermediate
verified: 2026-12-01
---

# WebView2 in WPF and WinUI 3 Apps

> [!summary] TL;DR
> - **WebView2 is Microsoft Edge (Chromium) as a control.** NuGet `Microsoft.Web.WebView2` (latest stable **1.0.4370.26**, listed 2026-11-21). WinUI 3 has it built in via the Windows App SDK; WPF and WinForms use the NuGet package.
> - **Use the Evergreen runtime** (preinstalled on Windows 11 and kept updated with Edge). Ship the Evergreen bootstrapper or check for the runtime in your installer for older Windows 10 machines. Fixed Version runtimes are for locked-down environments and cost you security updates.
> - **Set the user data folder** to `%LOCALAPPDATA%\YourApp\WebView2`. The default (next to the exe) fails when installed under Program Files. Initialise once with `CoreWebView2Environment.CreateAsync` and `EnsureCoreWebView2Async`.
> - **Serve local UI with `SetVirtualHostNameToFolderMapping`** (`https://app.local/`), talk with **`PostWebMessageAsJson` / `WebMessageReceived`**, check the message's `Source` origin, and allowlist navigation. Avoid `AddHostObjectToScript` unless you really need it.
> - **WPF airspace:** the WPF `WebView2` control is an HWND, so WPF content can't overlap it. Plan layouts around it, or test the composition-based control if your SDK version has one (**verify**).
> - **Never put OAuth/Google sign-in inside WebView2.** Use the system browser with PKCE and a loopback or custom-scheme redirect (RFC 8252); Google blocks embedded user agents.

## Use this note when
- A part of your desktop UI is naturally web content: a Markdown/HTML preview, a rich-text editor (Monaco, CodeMirror, TipTap), a chart library, release notes, a help centre, or an existing web dashboard.
- You want a hybrid app: web UI, .NET backend for files, hardware, tray and system integration.
- WebView2 shows a blank area, throws at startup, or misbehaves after installation.
- **Read instead:**
  - Whole-app framework choice (Tauri, Electron, Avalonia, WPF) → [[Cross-Platform Desktop Frameworks Compared]] and [[Windows Desktop Stack Picks]].
  - Tauri's own WebView2 use on Windows → [[Template - Tauri 2 Desktop App]].
  - Wallpaper and desktop skins that render web content → [[Wallpaper and Desktop Customisation Apps Build Guide]].
  - Installer prerequisites in general → [[Packaging and Installers]].

## When a hybrid UI is the right call

| Situation | WebView2 inside WPF/WinUI | Full Tauri / Electron | Pure XAML |
|---|---|---|---|
| One web-shaped pane (preview, editor, chart) in a native app | **Best** | Overkill | Possible but more work |
| Reusing an existing React/Vue web app on desktop, Windows only, with heavy .NET backend | **Good** | Tauri if you want cross-platform | Rewrite |
| Cross-platform app with web UI | No (Windows only) | **Best** | — |
| Tray utility with small settings window | No (memory cost) | No | **Best** |
| Native look and accessibility matter most | Mixed | Mixed | **Best** |
| Rendering untrusted remote web pages (a "browser") | Possible with strict lockdown | Possible | — |

Cost to remember: each WebView2 instance pulls in Edge browser processes. A single small page typically adds tens to over a hundred MB of RAM across processes (**measure** your case; see [[Performance and Startup Time for Desktop Apps]]). Several WebView2 controls in one app share the browser process if they share an environment and user data folder.

## Runtime distribution

| Mode | What | Pros | Cons | Use for |
|---|---|---|---|---|
| **Evergreen** (default) | Shared runtime installed system-wide, auto-updated | Small app, security patches automatic | Version moves under you | Almost every app |
| **Evergreen bootstrapper** | Tiny installer that downloads the runtime | Small download | Needs internet at install | Installers for Windows 10 machines without the runtime |
| **Evergreen standalone installer** | Full offline runtime installer | Offline install | ~100+ MB | Offline/enterprise installs |
| **Fixed Version** | A specific runtime folder shipped with your app | Exact version control | Large; you must ship security updates yourself | Kiosks, regulated environments |

- Windows 11 includes the WebView2 Runtime. Most Windows 10 machines have it via Microsoft's distribution with Edge, but don't assume it on older or locked-down machines.
- Detect the runtime: `CoreWebView2Environment.GetAvailableBrowserVersionString()` throws `WebView2RuntimeNotFoundException` if missing. In an installer, check the registry key Microsoft documents for the Evergreen runtime (`pv` value under the EdgeUpdate `Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}` key, in HKLM WOW6432Node or HKCU) and run the bootstrapper if absent (key path from memory; **verify** in the distribution docs).
- **Velopack / MSIX / Inno Setup:** add the runtime as a prerequisite or a first-run check with a friendly download prompt. See [[Packaging and Installers]].

## Project setup

### WPF (.NET 10)

Not run — check before use.
```xml
<!-- MyApp.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.Web.WebView2" Version="1.0.4370.26" />
  </ItemGroup>
  <ItemGroup>
    <!-- Bundled web UI (built by Vite into wwwroot) copied next to the exe -->
    <Content Include="wwwroot\**\*" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```

With Central Package Management ([[Desktop Starter Template]]) the version goes into `Directory.Packages.props` instead.

Not run — check before use.
```xml
<!-- MainWindow.xaml -->
<Window x:Class="MyApp.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:wv2="clr-namespace:Microsoft.Web.WebView2.Wpf;assembly=Microsoft.Web.WebView2.Wpf"
        Title="Notes" Width="1100" Height="720">
  <Grid>
    <Grid.ColumnDefinitions>
      <ColumnDefinition Width="*" />
      <ColumnDefinition Width="*" />
    </Grid.ColumnDefinitions>
    <TextBox x:Name="Editor" AcceptsReturn="True" TextWrapping="Wrap" FontFamily="Cascadia Mono" />
    <wv2:WebView2 x:Name="Preview" Grid.Column="1" DefaultBackgroundColor="Transparent" />
  </Grid>
</Window>
```

### WinUI 3 (Windows App SDK 2.x)
`<WebView2 x:Name="Preview" />` from `Microsoft.UI.Xaml.Controls` is included; no extra package. The CoreWebView2 API is the same; namespaces differ (`Microsoft.Web.WebView2.Core`).

## Initialisation done right

Not run — check before use.
```csharp
// WebViewHost.cs — one environment per app, shared by all WebView2 controls
using Microsoft.Web.WebView2.Core;
using System.IO;

public static class WebViewHost
{
    private static Task<CoreWebView2Environment>? _env;

    public static Task<CoreWebView2Environment> GetEnvironmentAsync()
    {
        return _env ??= CreateAsync();

        static async Task<CoreWebView2Environment> CreateAsync()
        {
            var userData = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MyCompany", "MyApp", "WebView2");
            Directory.CreateDirectory(userData);

            var options = new CoreWebView2EnvironmentOptions
            {
                // Keep flags minimal. Never disable web security.
                AdditionalBrowserArguments = "--disable-features=msSmartScreenProtection",
                // Language = "en-GB", // match your app's UI language if needed
            };
            return await CoreWebView2Environment.CreateAsync(
                browserExecutableFolder: null, // null = Evergreen runtime
                userDataFolder: userData,
                options: options);
        }
    }
}
```

Disabling the SmartScreen feature flag is shown only because some apps that render purely local content do it to avoid network calls; it is optional and has security trade-offs (the flag name is **unverified**; omit it unless you've confirmed you need it).

Not run — check before use.
```csharp
// MainWindow.xaml.cs
using Microsoft.Web.WebView2.Core;
using System.Text.Json;

public partial class MainWindow : Window
{
    private const string AppHost = "app.local"; // reserved-looking name you control; never a real domain
    private static readonly Uri AppOrigin = new($"https://{AppHost}/");

    public MainWindow()
    {
        InitializeComponent();
        Loaded += async (_, _) => await InitWebViewAsync();
    }

    private async Task InitWebViewAsync()
    {
        try
        {
            var env = await WebViewHost.GetEnvironmentAsync();
            await Preview.EnsureCoreWebView2Async(env); // must be called before setting Source
        }
        catch (WebView2RuntimeNotFoundException)
        {
            ShowRuntimeMissingMessage(); // offer to download the Evergreen runtime
            return;
        }

        var core = Preview.CoreWebView2;
        var settings = core.Settings;
#if !DEBUG
        settings.AreDevToolsEnabled = false;
        settings.AreDefaultContextMenusEnabled = false;
#endif
        settings.IsStatusBarEnabled = false;
        settings.AreHostObjectsAllowed = false;     // we use messages, not host objects
        settings.IsZoomControlEnabled = false;
        settings.IsGeneralAutofillEnabled = false;
        settings.IsPasswordAutosaveEnabled = false;

        var webRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        core.SetVirtualHostNameToFolderMapping(AppHost, webRoot, CoreWebView2HostResourceAccessKind.DenyCors);

        core.NavigationStarting += OnNavigationStarting;
        core.NewWindowRequested += OnNewWindowRequested;
        core.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
        core.WebMessageReceived += OnWebMessageReceived;
        core.ProcessFailed += OnProcessFailed;

        core.Navigate(new Uri(AppOrigin, "index.html").ToString());
    }
}
```

Key rules:
- `EnsureCoreWebView2Async` is async and must finish before you touch `CoreWebView2`. Setting `Source` in XAML triggers implicit initialisation with **default** settings (default user data folder) — don't set `Source` in XAML if you need a custom environment.
- All WebView2 controls that share an environment must use the same user data folder and options, or initialisation fails.
- The user data folder holds cookies, cache and local storage. Delete it on "Reset app" and exclude it from roaming/backup if it holds caches only.

## Serving local content

| Approach | How | Verdict |
|---|---|---|
| `SetVirtualHostNameToFolderMapping` | Maps `https://app.local/` to a folder | **Default.** Real HTTPS origin, works with ES modules, fetch, service workers (with caveats) |
| `WebResourceRequested` filter | You answer requests from memory/embedded resources | Good for resources embedded in the assembly or generated on the fly |
| `file:///` URLs | Navigate to a file path | Avoid: odd origin rules, modules and fetch break |
| `NavigateToString` | Load HTML string | Size limit (about 2 MB) and an opaque origin; fine for tiny snippets |
| Local HTTP server | Kestrel on localhost | Only if you need a real server; adds port and firewall issues |

Pick a host name you control and that can't resolve on the internet. Microsoft's docs suggest names that won't collide with real sites; `.local`-style or `.example` names are common choices. Keep the mapped folder **read-only** content (your built UI), never a user documents folder.

### Vite build for the embedded UI

Not run — check before use.
```ts
// web/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '../src/MyApp/wwwroot', emptyOutDir: true, sourcemap: false },
});
```

During development, point WebView2 at the Vite dev server (`http://localhost:5173`) behind a `#if DEBUG` switch so hot reload works, and allow that origin in your navigation and message checks only in debug builds.

## Messaging between C# and JavaScript

Use **JSON messages with a type field**, a request ID for replies, and origin checks. Treat every message from the page as untrusted input, even though you wrote the page: a compromised dependency or an injected script could send anything.

### C# side

Not run — check before use.
```csharp
// Messaging.cs
using Microsoft.Web.WebView2.Core;
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record WebRequest(string Type, string? Id, JsonElement Payload);
public sealed record WebReply(string Type, string? Id, object? Payload, string? Error = null);

public partial class MainWindow
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private async void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        // 1. Origin check: only our own UI may talk to native code.
        if (!Uri.TryCreate(e.Source, UriKind.Absolute, out var src) || src.Host != AppHost || src.Scheme != "https")
            return;

        WebRequest? req;
        try { req = JsonSerializer.Deserialize<WebRequest>(e.WebMessageAsJson, Json); }
        catch (JsonException) { return; }
        if (req is null) return;

        // 2. Allowlisted commands only, each validating its own payload.
        WebReply reply;
        try
        {
            reply = req.Type switch
            {
                "getSettings" => new("settings", req.Id, _settings.Current),
                "saveNote"    => new("saved", req.Id, await SaveNoteAsync(req.Payload)),
                "openExternal"=> new("ok", req.Id, OpenExternal(req.Payload)),
                _             => new("error", req.Id, null, "unknown-command"),
            };
        }
        catch (Exception ex)
        {
            _log.Warning(ex, "Web command {Type} failed", req.Type);
            reply = new("error", req.Id, null, "failed");
        }

        Preview.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(reply, Json));
    }

    private bool OpenExternal(JsonElement payload)
    {
        var url = payload.GetProperty("url").GetString();
        if (!Uri.TryCreate(url, UriKind.Absolute, out var u) || (u.Scheme != "https" && u.Scheme != "mailto"))
            return false;                                   // never open file:, ms-*, or custom schemes from web content
        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(u.ToString()) { UseShellExecute = true });
        return true;
    }

    // Push events from native to web at any time:
    private void NotifyThemeChanged(string theme) =>
        Preview.CoreWebView2?.PostWebMessageAsJson(JsonSerializer.Serialize(new WebReply("theme", null, theme), Json));
}
```

### TypeScript side

Not run — check before use.
```ts
// web/src/native.ts — typed bridge with request/response correlation
type Reply = { type: string; id?: string; payload?: unknown; error?: string };
type Handler = (payload: unknown) => void;

declare global {
  interface Window { chrome?: { webview?: { postMessage(msg: unknown): void; addEventListener(t: 'message', h: (e: MessageEvent) => void): void } } }
}

const pending = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
const listeners = new Map<string, Set<Handler>>();
const wv = window.chrome?.webview;

wv?.addEventListener('message', (e: MessageEvent) => {
  const msg = e.data as Reply; // PostWebMessageAsJson delivers a parsed object
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id)!; pending.delete(msg.id);
    msg.error ? p.reject(new Error(msg.error)) : p.resolve(msg.payload);
    return;
  }
  listeners.get(msg.type)?.forEach((h) => h(msg.payload));
});

export function call<T>(type: string, payload: unknown = {}, timeoutMs = 10_000): Promise<T> {
  if (!wv) return Promise.reject(new Error('not-in-desktop-host'));
  const id = crypto.randomUUID();
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    wv.postMessage({ type, id, payload });
    setTimeout(() => { if (pending.delete(id)) reject(new Error('timeout')); }, timeoutMs);
  });
}

export function on(type: string, h: Handler) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type)!.add(h);
  return () => listeners.get(type)!.delete(h);
}
```

Messages are fire-and-forget; the request ID is what lets you await replies. Large payloads (megabytes) are slow through JSON; for big binary data, serve it through the virtual host or `WebResourceRequested` instead.

### `AddHostObjectToScript` — when and how
It exposes a COM-visible .NET object to JavaScript (`chrome.webview.hostObjects`). It's convenient but widens the attack surface: any script in any frame that can reach it can call every public method. If you use it: a tiny facade class with only safe methods, `AreHostObjectsAllowed = true` only for your origin, and check the frame source. Messaging is easier to audit.

## Lockdown: navigation, windows, permissions, downloads

Not run — check before use.
```csharp
private void OnNavigationStarting(object? sender, CoreWebView2NavigationStartingEventArgs e)
{
    if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out var u)) { e.Cancel = true; return; }
    bool ours = u.Scheme == "https" && u.Host == AppHost;
#if DEBUG
    ours |= u.Host == "localhost" && u.Port == 5173;
#endif
    if (ours) return;

    e.Cancel = true;                          // never navigate the app view away from our UI
    if (u.Scheme is "https" or "mailto")      // hand real links to the user's browser
        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(u.ToString()) { UseShellExecute = true });
}

private void OnNewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs e)
{
    e.Handled = true;                         // no popup windows
    OnNavigationStarting(sender, null!);      // (illustrative) route to the same external-link logic
}
```

The second handler shows intent only; in real code extract the external-open logic into a method and call it with `e.Uri`.

| Control | Setting / event | Recommended |
|---|---|---|
| Navigation | `NavigationStarting` | Allowlist your origin; external links to the system browser |
| Popups | `NewWindowRequested` | Handle and open externally |
| Frames | `FrameNavigationStarting` | Same allowlist for iframes |
| Permissions (camera, mic, geolocation, notifications, clipboard) | `PermissionRequested` | Deny by default; grant per feature and origin |
| Downloads | `DownloadStarting` | Cancel, or set path and show your own UI |
| Dev tools | `AreDevToolsEnabled` | Off in release |
| Context menu | `AreDefaultContextMenusEnabled` / `ContextMenuRequested` | Off, or custom (keep Copy/Paste in editors) |
| Accelerators | `AreBrowserAcceleratorKeysEnabled` | Off to stop F5 reload, Ctrl+P print, Ctrl+F find unless you want them |
| Script injection | `AddScriptToExecuteOnDocumentCreatedAsync` | Use for a small bootstrap only; it runs in every document |
| Content Security Policy | `<meta http-equiv="Content-Security-Policy">` or response headers via `WebResourceRequested` | `default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'` |
| Untrusted HTML (e.g. Markdown preview of user files) | Sanitise (DOMPurify) and render inside a sandboxed iframe | Never `innerHTML` raw user content into the privileged page |

**Remote content:** if a WebView2 must show remote pages (docs, news), use a **separate** WebView2 instance with no message handler, no host objects, and its own navigation rules. Never let remote pages share the privileged bridge.

## Sign-in: use the system browser

Embedding a provider's sign-in page in WebView2 is against OAuth best practice (RFC 8252, "OAuth 2.0 for Native Apps") and many providers, notably Google, block embedded user agents. The pattern:
1. Generate PKCE verifier/challenge and `state`.
2. Open the authorise URL in the default browser (`Process.Start` with `UseShellExecute`).
3. Receive the redirect on a **loopback** listener (`http://127.0.0.1:<random port>/callback`) or a custom URL scheme registered by your installer ([[Windows Paths Registry and Protocol Handlers Reference]]).
4. Exchange the code for tokens in C#; store refresh tokens with DPAPI ([[Local Data Storage and Encryption]]).
5. The web UI asks native code for an access token via messaging, or better, native code makes the API calls.

Your *own* first-party web login page rendered from `https://app.local` is fine; it's third-party IdP pages that belong in the browser.

## The WPF airspace problem
The WPF `WebView2` control hosts a separate HWND. WPF elements can't draw on top of it (no overlay popups, adorners or transparency over it), it ignores WPF `Opacity`/transforms, and it may flicker in animations.

Workarounds:
- Lay out so nothing needs to overlap the web view; use WPF `Popup` (its own window) for menus that must sit above it.
- For a busy overlay, temporarily hide the web view and show a screenshot (`CapturePreviewAsync`) in an `Image`.
- Newer WebView2 SDKs added a composition-based WPF control (`WebView2CompositionControl`) intended to avoid airspace issues at some performance cost; confirm it exists in your SDK version and test input, IME and accessibility before switching (**unverified** in this note).
- WinUI 3's WebView2 is composition-hosted and doesn't have the classic airspace problem in the same way.

## Process model, crashes and memory

| Process | What it is | Notes |
|---|---|---|
| Browser process | One per environment/user data folder | Shared by your WebView2 controls |
| Renderer process(es) | Per site/frame | Crashes here kill a page, not your app |
| GPU, utility, network processes | Shared helpers | Show up as `msedgewebview2.exe` in Task Manager |

Not run — check before use.
```csharp
private void OnProcessFailed(object? sender, CoreWebView2ProcessFailedEventArgs e)
{
    _log.Warning("WebView2 process failed: {Kind} {Reason}", e.ProcessFailedKind, e.Reason);
    if (e.ProcessFailedKind is CoreWebView2ProcessFailedKind.RenderProcessExited
                           or CoreWebView2ProcessFailedKind.RenderProcessUnresponsive)
    {
        Preview.CoreWebView2.Reload(); // recover the page; keep app state in native code so nothing is lost
    }
    else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
    {
        // Need a new environment and control; show a "Preview stopped – Restart" button.
    }
}
```

Memory tips:
- Hide-but-keep vs dispose: disposing the control frees renderer memory; set `CoreWebView2.MemoryUsageTargetLevel = Low` when the view is hidden (available in recent SDKs).
- `TrySuspendAsync()` for background tabs/views reduces CPU and memory; resume with `Resume()`.
- Clear cache on demand with `Profile.ClearBrowsingDataAsync`.
- One environment for all views; don't create a new user data folder per window.

## Printing, PDF and screenshots
- `CoreWebView2.PrintAsync(settings)` / `ShowPrintUI` for printing the page; `PrintToPdfAsync(path, settings)` for PDF export without a dialog. Handy for invoices and reports rendered from HTML templates.
- `CapturePreviewAsync(format, stream)` for a PNG/JPEG of the visible area.

## Accessibility
WebView2 exposes the web page's accessibility tree to UI Automation, so screen readers work when your HTML is accessible (semantic elements, labels, focus order). Keyboard focus moving between XAML and the web view needs testing: Tab into and out of the web view, and make sure focus is visible. See [[Accessibility for Desktop Apps]].

## Decision guide

| If… | Do |
|---|---|
| You need one rich-text or preview pane in a native app | WebView2 with local virtual host, messaging, strict lockdown |
| The whole UI is web and it must run on macOS/Linux | Tauri 2 (or Electron) instead |
| The app sits in the tray and opens a small window | Native XAML; WebView2's memory cost isn't worth it |
| You must show remote, untrusted pages | Separate WebView2 with no bridge; or open the system browser |
| Users are on locked-down Windows 10 without internet | Ship the Evergreen standalone installer or Fixed Version |
| Sign-in with Google/Microsoft/GitHub | System browser + PKCE + loopback redirect |
| You need overlays above web content in WPF | Rearrange, use `Popup`, or test the composition control |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| `WebView2RuntimeNotFoundException` | Runtime missing | Install Evergreen runtime; check in installer |
| Blank control, `E_ACCESSDENIED` / `0x80070005` on init in installed app | User data folder defaults next to exe in Program Files | Set `userDataFolder` to LocalAppData |
| "WebView2 was already initialized with a different environment" | `Source` set in XAML before `EnsureCoreWebView2Async(env)` | Remove XAML `Source`; init first |
| Two windows, second fails to init | Different user data folder or options for the same folder | One shared environment |
| ES module scripts fail to load | Loaded via `file:///` or `NavigateToString` | Use virtual host mapping |
| `chrome.webview` undefined | Page opened in a normal browser during dev, or in an iframe without access | Guard with `if (window.chrome?.webview)`; use the dev server inside WebView2 |
| Messages arrive as strings | Used `PostWebMessageAsString` | Use `PostWebMessageAsJson` or `JSON.parse` |
| UI freezes during long C# handlers | Heavy work on UI thread in `WebMessageReceived` | `await` work on background threads; reply when done |
| Google sign-in says "This browser or app may not be secure" | Embedded user agent blocked | System browser OAuth |
| WPF menu hidden behind web view | Airspace | `Popup`, layout change, or composition control |

## Checklist
- [ ] Evergreen runtime presence checked at install or first run, with a friendly fix.
- [ ] One `CoreWebView2Environment`, user data folder in LocalAppData.
- [ ] No `Source` in XAML when using a custom environment.
- [ ] Local UI served via virtual host; mapped folder contains only built assets.
- [ ] Message handler checks origin, uses an allowlist of commands, validates payloads.
- [ ] Navigation, frames, popups, permissions and downloads locked down.
- [ ] Dev tools, default context menu and browser accelerators off in release.
- [ ] CSP set; user content sanitised and sandboxed.
- [ ] Remote content in a separate, bridge-less WebView2.
- [ ] OAuth through the system browser.
- [ ] `ProcessFailed` handled; app state lives in native code.
- [ ] Memory measured; hidden views suspended or disposed.
- [ ] Keyboard focus and screen reader tested across the XAML/web boundary.

## What great looks like

| Area | Great | Not good enough |
|---|---|---|
| Startup | Native window paints instantly; web pane appears within a few hundred ms with a matching background colour | White flash, then content after seconds |
| Look | Web UI uses the same theme tokens (light/dark, accent) as the XAML chrome; theme changes push live | Web pane stuck in light mode |
| Security | Strict origin checks, allowlisted commands, CSP, no remote content in the privileged view | `AddHostObjectToScript` with a god object; any URL can load |
| Reliability | Renderer crash reloads the pane without losing work | App hangs on renderer crash |
| Install | Works from Program Files, offline installs documented | Fails for standard users |
| Accessibility | Screen reader reads the web content; focus moves predictably | Focus trapped in the web view |

## Worked example: a Markdown notes app with a live preview (WPF)

**App:** a Windows notes app with a plain-text editor on the left and a rendered Markdown preview on the right, Mica window, light/dark theme ([[Modern Windows Look and Fluent Design]]).

**Design:**
- Native C# owns files, autosave and search ([[Document Files - Open, Save, Recent Files and Autosave]]). The web pane only renders.
- The preview page (`wwwroot/preview.html`) bundles `markdown-it` and `DOMPurify`. It receives `{ type: 'render', payload: { markdown, theme } }` and renders sanitised HTML into a container. CSP: `default-src 'self'; img-src 'self' data: https:; script-src 'self'; style-src 'self' 'unsafe-inline'`.
- Typing is debounced (150 ms) before sending a render message, so the preview never lags the editor.
- Links clicked in the preview hit `NavigationStarting` → cancelled → opened in the default browser if `https`.
- Local images in notes (`![](images/cat.png)`) are served from the note's folder through a **second** virtual host mapping `notes.local` → the user's notes folder, read-only, allowed only for `img-src`. (Alternative: `WebResourceRequested` that serves only image types from that folder.)
- Theme: on Windows theme change, native code sends `{ type: 'theme', payload: 'dark' }`; the page switches CSS variables. `DefaultBackgroundColor` matches the window background to avoid white flashes.
- Export: "Export as PDF" calls `PrintToPdfAsync` on the preview.

**Result:** a ~120 MB working set with the preview open (estimate; **measure**), instant typing, safe rendering of untrusted Markdown, and PDF export for free.

## Worked example 2: a game launcher with a news panel and account sign-in

**App:** a launcher for an indie game studio's titles: library on the left (native XAML), a news feed panel showing the studio's web news, and "Sign in with your studio account" which uses an OAuth provider.

**Decisions:**
1. **News panel:** a separate WebView2 navigates to `https://news.example-studio.com/launcher` (remote). It has **no** message handler, host objects disabled, permissions denied, downloads cancelled, popups and off-site links opened in the system browser. If the network is down, a native "News unavailable" placeholder shows instead of an error page.
2. **Library and settings:** native XAML for speed and accessibility; the launcher idles in the tray with the WebView2 **disposed** when the window is hidden to save memory.
3. **Sign-in:** system browser + PKCE + loopback redirect on `127.0.0.1:<random port>`. The browser shows "You can close this tab" after redirect; the launcher brings itself to the front ([[Window Management for Desktop Apps]]). Tokens are stored with DPAPI.
4. **Store pages / purchases:** opened in the system browser (payment pages should never be embedded; users want to see the real URL and padlock).
5. **Updates:** launcher self-updates via Velopack ([[Auto-Update Options]]); game downloads use native code with resumable HTTP range requests.

**Why not Electron or Tauri?** The studio's tools are .NET, the launcher is Windows-only, and only one panel is web content. WebView2 keeps the installer small and the rest native.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Setting `Source` in XAML and also calling `EnsureCoreWebView2Async(customEnv)` | Remove `Source` from XAML; initialise first, then navigate |
| Leaving the default user data folder | LocalAppData path in `CreateAsync` |
| Loading the UI via `file:///` | `SetVirtualHostNameToFolderMapping` |
| Accepting web messages without checking `e.Source` | Check scheme and host, then allowlist commands |
| Exposing a big service class with `AddHostObjectToScript` | Message-based bridge with a few commands |
| Embedding Google/Microsoft OAuth pages | System browser + PKCE |
| Letting the privileged view navigate to remote sites | Cancel in `NavigationStarting`; open externally |
| Dev tools and context menus enabled in release | Turn off with `#if !DEBUG` |
| Rendering user HTML/Markdown without sanitising | DOMPurify + CSP + sandboxed iframe |
| A WebView2 in a tray app's always-alive hidden window | Dispose when hidden, or use native XAML |
| Assuming the runtime exists on all Windows 10 machines | Detect and install/bootstrap |

## FAQ

**Does WebView2 work on Windows 10?** Yes, with the Evergreen runtime installed; most Windows 10 machines have it, but check.

**Can I use WebView2 in a Native AOT or trimmed app?** The WPF/WinForms controls rely on COM interop and reflection in places; trimming needs care and testing. Check current guidance before enabling full trimming (**unverified**).

**How do I share cookies between two WebView2 controls?** Use the same environment and profile. To isolate them, use separate profiles (`CoreWebView2ControllerOptions.ProfileName`) under one user data folder.

**Can JavaScript call async C# methods?** Yes through the message bridge (request ID + reply). Host objects also support async calls but have more surface area.

**Can I ship my web UI inside the exe?** Yes: embed files as resources and serve them in `WebResourceRequested` for `https://app.local/*`. It hides nothing from a determined user, so don't treat it as protection.

**Will antivirus flag WebView2 apps?** Not because of WebView2 itself; usual signing and packaging rules apply ([[Antivirus False Positives]], [[Code Signing and SmartScreen]]).

## Pitfalls
- **White flash on start:** set `DefaultBackgroundColor` and the page's background to the theme colour; show the control after `NavigationCompleted`.
- **IME and focus quirks** in the HWND-hosted WPF control with some keyboards; test with Japanese/Chinese IMEs if you support them.
- **High-DPI blurriness** when the app isn't per-monitor DPI aware; set PerMonitorV2 in the manifest ([[Window Management for Desktop Apps]]).
- **Corporate proxies:** WebView2 uses system proxy settings; remote content may fail behind auth proxies. Local virtual-host content isn't affected.
- **Group Policy:** enterprises can set WebView2 policies (e.g. disabling the runtime update); log the runtime version (`Environment.BrowserVersionString`) in diagnostics.
- **Mapped folder exposure:** mapping a broad folder (like the user's profile) to a virtual host lets the page read anything in it.

## Unverified / changes fast
- `Microsoft.Web.WebView2` 1.0.4370.26 was the latest stable on NuGet (listed 2026-11-21) when checked on 2026-12-01; a 1.0.4392 prerelease existed. Releases come roughly monthly.
- WPF `WebView2CompositionControl` availability and its trade-offs: **unverified**.
- Registry path for Evergreen runtime detection: from memory, **verify** in Microsoft's distribution docs.
- `MemoryUsageTargetLevel`, `TrySuspendAsync`, `PrintToPdfAsync` settings and profile APIs: names from memory, **verify** against the current SDK.
- `NavigateToString` size limit (about 2 MB): from memory, **unverified**.
- Typical RAM figures are estimates; measure your app.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI apps, some with embedded web views.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — hybrid editor architectures.
- [[Template - Tauri 2 Desktop App]] — the alternative when you want the whole app on web tech.
- [[Errors and Fixes - WPF and WinUI]] — WebView2 initialisation errors.
- [[Secure Coding Quick Checks by Stack]] — web content and bridge checks.
- WebView2 docs: https://learn.microsoft.com/en-us/microsoft-edge/webview2/
- Distribution: https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution
- Security best practices: https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security
- RFC 8252 OAuth for native apps: https://www.rfc-editor.org/rfc/rfc8252

## Sources
- https://www.nuget.org/packages/Microsoft.Web.WebView2 — latest stable 1.0.4370.26 (2026-11-21), monthly release history, net462+ and native targets (checked 2026-12-01)
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution — Evergreen vs Fixed Version, bootstrapper (general knowledge; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/user-data-folder — default location and Program Files issue (general knowledge)
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/working-with-local-content — virtual host mapping vs file URLs vs `NavigateToString` (general knowledge)
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security — navigation, host objects and messaging guidance (general knowledge)
- https://www.rfc-editor.org/rfc/rfc8252 — native-app OAuth via external user agent (general knowledge)

## Related
- [[Desktop App Engineering MOC]]
- [[Cross-Platform Desktop Frameworks Compared]] · [[Windows Desktop Stack Picks]] · [[Desktop Starter Template]]
- [[Packaging and Installers]] (runtime prerequisite) · [[Performance and Startup Time for Desktop Apps]] (memory)
- [[IPC and Background Workers]] · [[Local Data Storage and Encryption]] (token storage)
- [[Windows Paths Registry and Protocol Handlers Reference]] (custom URL schemes for OAuth redirects)
- [[Modern Windows Look and Fluent Design]] · [[Accessibility for Desktop Apps]] · [[Window Management for Desktop Apps]]
- [[Document Files - Open, Save, Recent Files and Autosave]] · [[Large Lists, Virtualisation and Data Grids in Desktop Apps]]

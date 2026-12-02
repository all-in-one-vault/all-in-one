---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, plugins]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to make a desktop app extensible: what VS Code, Obsidian, Raycast, Figma, Stream Deck and OBS do, a decision tree for in-process vs scripted vs out-of-process plugins, full AssemblyLoadContext plugin host code, Lua (MoonSharp) and JS (Jint) sandboxed scripting, a JSON-RPC plugin host, manifests, permissions, versioning, distribution and testing."
use-when: ["letting users or other developers add features (integrations, export formats, commands)", "adding user automations or rules scripting to a utility", "loading .NET plugin DLLs with AssemblyLoadContext", "deciding whether plugins are safe in an app that holds secrets", "designing a plugin manifest, permission model or catalogue"]
stack: [csharp, dotnet, typescript, lua, javascript, python]
level: advanced
---

# Plugin and Extension Architectures

> [!summary] TL;DR
> - A plugin system turns internals into a **public API you can't easily change** and lets other people's code run with your privileges. Design it on purpose, or don't ship one.
> - Copy what works: **declarative manifests** (show commands without loading code), **lazy activation**, **automatic cleanup** of registrations, a **message boundary** for crash isolation, and **review** as the trust model.
> - Trusted/your own plugins → in-process `AssemblyLoadContext` + a shared contracts package. User automations → embedded **Lua (MoonSharp) or JS (Jint)** with time/memory/statement limits and a tiny API. Untrusted or crash-prone → **out-of-process** host over JSON-RPC.
> - **No third-party in-process plugins in an app that holds secrets** (password manager, 2FA authenticator, encrypted notes). In-process code can read decrypted memory.
> - Version the plugin API like a public SDK: host `ApiVersion`, manifest `minHostApi`, additive changes only.

## Use this note when

- You want others (or future you) to add integrations without changing the core app.
- You want users to script rules ("when game X starts, set volume to 30").
- You are building a plugin *for* someone else's host — read the target's guide too: [[VS Code and Obsidian Plugins Build Guide]], [[Raycast and PowerToys Command Palette Extensions]], [[Stream Deck and OBS Plugins Build Guide]].
- **Read instead:** [[Designing APIs and SDKs]] for API versioning rules, [[IPC and Background Workers]] for named pipes, [[Security Mistakes, Incidents and Threat Model]] for trust boundaries.

## How well-known apps do it

| App | Where plugins run | Manifest / contributions | Lifecycle | Trust model |
|---|---|---|---|---|
| **VS Code** | A separate **extension host** process (Node.js) | `package.json` with contribution points (commands, views, settings) and `activationEvents` | Lazy: `activate()` runs when an activation event fires (a language opens, a command is invoked, startup finished) | Isolated from the editor UI, but extensions share the host, so they aren't isolated **from each other** |
| **Obsidian** | **In the app's own renderer process** | `manifest.json` (id, name, version, minimum app version) plus `main.js` exporting a class that extends `Plugin` | `onload()` / `onunload()`. `registerEvent`, `registerDomEvent` and `registerInterval` tear down automatically | Full trust. Community plugins go through review, and users must turn off restricted mode (*from memory, unverified*) |
| **Raycast** | Each extension in its own **Node worker thread** (separate V8 isolate with a memory cap), in a Node runtime Raycast manages | `package.json` manifest listing commands. React components for UI | Commands are view (React) or "no-view" (async function) | Communicates over **JSON-RPC** on file-descriptor streams, using only registered message types. A custom React reconciler sends a JSON render tree that Raycast draws natively. All extensions are open-source and reviewed |
| **Figma** | Plugin logic in a sandboxed JS realm on the main thread; UI in an `<iframe>` | `manifest.json` with `main`, `ui`, `editorType`, network access list | Runs until `figma.closePlugin()` | Sandbox with no DOM/network in the main realm; UI iframe talks via `postMessage` (*from memory*) |
| **Stream Deck** | Separate process per plugin (Node.js for SDK v2), talks to the app over WebSocket | `manifest.json` with actions, icons, property inspector | Process runs while the app runs | Process isolation; marketplace review |
| **OBS Studio** | Native DLLs in-process (C/C++), plus Lua/Python scripts | Module exports (`obs_module_load`) | Loaded at startup | Full trust |
| **PowerToys Command Palette** | Out-of-process extensions (COM/WinRT activation, packaged) | App extension manifest | Activated on demand | Process isolation, packaging identity (*details unverified*) |

Lessons that carry over to your apps:
1. **Declarative manifests** let the host show commands, settings and menus *without loading plugin code*. That keeps startup fast and lets you list plugins safely.
2. **Lazy activation** stops one slow plugin from slowing the whole app.
3. **A message boundary** (Raycast, VS Code, Stream Deck) means a crashing plugin doesn't crash the app, and the API surface is exactly the messages you allow.
4. **Automatic resource cleanup** (Obsidian's `register*`) prevents the classic leak from plugins that forget to unsubscribe.
5. **Review plus open source** is the practical trust model when you can't sandbox completely.
6. **A capability list in the manifest** (Figma's network allowlist) lets users see what a plugin can do before installing.

## Design dimensions

```mermaid
flowchart TD
    Q1{Who writes plugins?} -->|Only you / trusted partners| INP[In-process .NET plugins<br/>AssemblyLoadContext]
    Q1 -->|Community, unknown| Q2{Need full .NET / npm power?}
    Q2 -->|No: small automations, rules, formulas| SCR[Embedded script engine<br/>Lua / JS with limits]
    Q2 -->|Yes| OOP[Out-of-process plugin host<br/>JSON-RPC over named pipe]
    INP --> SEC1[Treat as full trust]
    SCR --> SEC2[Limit time, memory, statements;<br/>expose a tiny API]
    OOP --> SEC3[Can crash or be killed independently;<br/>can run with lower privileges]
```

| Decision | Options |
|---|---|
| Isolation | In-process (fast, full trust) or script sandbox (limited) or separate process (crash isolation, can drop privileges) |
| Contract | A shared contracts assembly or package (`MyApp.Plugins.Abstractions`), versioned with SemVer ([[Designing APIs and SDKs]]) |
| Discovery | A folder scan of `%LOCALAPPDATA%\MyApp\plugins\*\plugin.json`, or an in-app catalogue |
| Activation | Eager or lazy (on a command or event) |
| Capabilities | The plugin declares what it needs (`"permissions": ["network", "clipboard"]`) and the host enforces it, plus a consent UI |
| Updates | Plugin version vs host API version compatibility checks |
| Distribution | Manual zip, a Git URL, or your own signed catalogue |

### Comparison of the three isolation levels

| | In-process (ALC) | Script engine | Out-of-process |
|---|---|---|---|
| Call cost | Nanoseconds | Microseconds | ~0.1–1 ms per round trip |
| Crash isolation | None | Partial (engine exceptions) | Full |
| Can read app memory | **Yes** | Only what you expose | No |
| Languages | .NET | Lua / JS | Any |
| Unload | Fragile (collectible ALC) | Drop the engine | Kill the process |
| Best for | First-party modules, paid add-ons | User rules, formulas | Community plugins, vendor SDKs |

**For any app that holds decrypted secrets (an authenticator, a file encryptor, a password manager) the answer is: no third-party in-process plugins.** Any in-process plugin can read decrypted memory. If you want extensibility there, offer import/export formats as data, or an out-of-process integration that only sees what the user explicitly shares ([[Security Mistakes, Incidents and Threat Model]]).

## The manifest

Not run — check before use.
```json
{
  "id": "com.example.discord-mute",
  "name": "Discord auto-mute",
  "version": "1.3.0",
  "entryAssembly": "DiscordMute.dll",
  "minHostApi": "1.2",
  "activation": ["onGameDetected", "onCommand:discord-mute.toggle"],
  "contributes": {
    "commands": [{ "id": "discord-mute.toggle", "title": "Toggle Discord mute" }],
    "settings": [{ "key": "muteOnGameStart", "type": "boolean", "default": true }]
  },
  "permissions": ["process.list", "network:discord.com"]
}
```

The host reads `contributes` to build menus and settings pages **before** loading the DLL, and only loads it when an `activation` event fires. `permissions` drives a consent dialog and is enforced by which host services the plugin receives.

## In-process .NET plugins with AssemblyLoadContext

### 1. Contracts package (shared and versioned)

Not run — check before use.
```csharp
// MyApp.Plugins.Abstractions (netstandard2.0 or net10.0), the ONLY thing plugins reference
namespace MyApp.Plugins;

public interface IPlugin
{
    PluginInfo Info { get; }
    void Initialize(IPluginHost host);    // register commands etc.
    void Shutdown();
}

public sealed record PluginInfo(string Id, string Name, Version Version, Version MinHostApi);

public interface IPluginHost
{
    Version ApiVersion { get; }
    IDisposable RegisterCommand(string id, string title, Func<CancellationToken, Task> run);
    IDisposable OnGameDetected(Action<string /*processName*/> handler);
    void Notify(string message);
    IPluginStorage Storage { get; }        // per-plugin folder, nothing else
}

public interface IPluginStorage
{
    Task<string?> ReadAsync(string key, CancellationToken ct = default);
    Task WriteAsync(string key, string value, CancellationToken ct = default);
}
```

The host API is **narrow**: plugins get capabilities, not the service provider.

### 2. Plugin project settings

Not run — check before use.
```xml
<!-- MyCoolPlugin.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <EnableDynamicLoading>true</EnableDynamicLoading>   <!-- copies deps, writes deps.json for the resolver -->
  </PropertyGroup>
  <ItemGroup>
    <!-- Contract must NOT be copied: the host's copy has to be used so the types match -->
    <PackageReference Include="MyApp.Plugins.Abstractions" Version="1.2.0">
      <ExcludeAssets>runtime</ExcludeAssets>
    </PackageReference>
  </ItemGroup>
</Project>
```

(For a project reference instead of a package, use `<Private>false</Private>` and `<ExcludeAssets>runtime</ExcludeAssets>`.)

### 3. Load context and loader

Not run — check before use.
```csharp
using System.Reflection;
using System.Runtime.Loader;

internal sealed class PluginLoadContext(string pluginMainAssemblyPath)
    : AssemblyLoadContext(name: Path.GetFileNameWithoutExtension(pluginMainAssemblyPath), isCollectible: true)
{
    private readonly AssemblyDependencyResolver _resolver = new(pluginMainAssemblyPath);

    protected override Assembly? Load(AssemblyName name)
    {
        // Share the contract (and anything else the host already has) with the default context,
        // otherwise IPlugin from the plugin != IPlugin from the host and casts fail.
        if (name.Name is "MyApp.Plugins.Abstractions") return null;

        var path = _resolver.ResolveAssemblyToPath(name);
        return path is null ? null : LoadFromAssemblyPath(path);
    }

    protected override IntPtr LoadUnmanagedDll(string unmanagedDllName)
    {
        var path = _resolver.ResolveUnmanagedDllToPath(unmanagedDllName);
        return path is null ? IntPtr.Zero : LoadUnmanagedDllFromPath(path);
    }
}

public sealed class LoadedPlugin(IPlugin plugin, PluginLoadContext ctx, List<IDisposable> registrations)
{
    public IPlugin Plugin { get; } = plugin;
    internal PluginLoadContext Context { get; } = ctx;
    internal List<IDisposable> Registrations { get; } = registrations;
}

public sealed class PluginManager(IPluginHostFactory hostFactory, ILogger<PluginManager> log)
{
    public static readonly Version HostApi = new(1, 2);
    private readonly Dictionary<string, LoadedPlugin> _loaded = new();

    public void LoadAll(string pluginsRoot)
    {
        foreach (var dir in Directory.EnumerateDirectories(pluginsRoot))
        {
            var manifestPath = Path.Combine(dir, "plugin.json");
            if (!File.Exists(manifestPath)) continue;
            try { Load(dir, PluginManifest.Read(manifestPath)); }
            catch (Exception ex) { log.LogError(ex, "Plugin in {Dir} failed to load", dir); } // one bad plugin ≠ broken app
        }
    }

    private void Load(string dir, PluginManifest m)
    {
        if (m.MinHostApi > HostApi) { log.LogWarning("{Id} needs host API {V}", m.Id, m.MinHostApi); return; }

        var ctx = new PluginLoadContext(Path.Combine(dir, m.EntryAssembly));
        var asm = ctx.LoadFromAssemblyPath(Path.Combine(dir, m.EntryAssembly));
        var type = asm.GetExportedTypes().Single(t => typeof(IPlugin).IsAssignableFrom(t) && !t.IsAbstract);
        var plugin = (IPlugin)Activator.CreateInstance(type)!;

        var regs = new List<IDisposable>();
        plugin.Initialize(hostFactory.CreateFor(m.Id, regs));   // host records every registration
        _loaded[m.Id] = new LoadedPlugin(plugin, ctx, regs);
    }

    /// Unloading is cooperative: it only completes once nothing references the plugin's types.
    public WeakReference Unload(string id)
    {
        var lp = _loaded[id];
        try { lp.Plugin.Shutdown(); } catch (Exception ex) { log.LogError(ex, "{Id} Shutdown threw", id); }
        foreach (var r in lp.Registrations) r.Dispose();       // drop host -> plugin references
        _loaded.Remove(id);
        var weak = new WeakReference(lp.Context);
        lp.Context.Unload();
        return weak;   // caller may loop GC.Collect(); GC.WaitForPendingFinalizers(); until !weak.IsAlive (diagnostics only)
    }
}

public sealed record PluginManifest(string Id, string EntryAssembly, Version MinHostApi)
{
    public static PluginManifest Read(string path) =>
        System.Text.Json.JsonSerializer.Deserialize<PluginManifest>(File.ReadAllText(path))!;
}

public interface IPluginHostFactory { IPluginHost CreateFor(string pluginId, List<IDisposable> registrations); }
```

It follows the structure of Microsoft's "app with plugins" tutorial and the unloadability guide. Two fixes you'll need in practice:
- `System.Text.Json` doesn't deserialize `Version` from `"1.2"` out of the box (*unverified for .NET 10; older versions needed a converter*). Store `minHostApi` as a string and `Version.Parse` it, or add a `JsonConverter<Version>`.
- `EntryAssembly` comes from a file the plugin author controls. Reject rooted paths and `..` (`Path.GetFullPath(Path.Combine(dir, m.EntryAssembly)).StartsWith(dir)`), or a manifest can load any DLL on disk.

Things that keep a collectible context alive and make unload fail silently:
- event handlers or static caches in the host that point at plugin objects,
- a plugin's own threads or timers that are still running,
- types from the plugin stored in your DI container,
- `Task`s that haven't completed.

The unloadability guide recommends WinDbg or LLDB with SOS to find what's still holding references. In practice, many apps **don't unload**. They disable the plugin and ask for a restart, which is simpler and more reliable.

### 4. The host side: enforcing permissions and cleanup

Not run — check before use.
```csharp
public sealed class PluginHostFactory(ICommandRegistry commands, IEventBus bus, IUserNotifier notify, PluginPermissionStore perms)
    : IPluginHostFactory
{
    public IPluginHost CreateFor(string pluginId, List<IDisposable> registrations) =>
        new ScopedHost(pluginId, registrations, commands, bus, notify, perms);

    private sealed class ScopedHost(string id, List<IDisposable> regs, ICommandRegistry commands, IEventBus bus,
        IUserNotifier notify, PluginPermissionStore perms) : IPluginHost
    {
        public Version ApiVersion => PluginManager.HostApi;
        public IPluginStorage Storage { get; } = new FolderStorage(id);

        public IDisposable RegisterCommand(string cmdId, string title, Func<CancellationToken, Task> run)
        {
            if (!cmdId.StartsWith(id + ".", StringComparison.Ordinal) && !cmdId.Contains('.'))
                throw new ArgumentException("Command ids must be namespaced");
            var r = commands.Register(cmdId, title, async ct =>
            {
                try { await run(ct); }
                catch (Exception ex) { notify.Info($"Plugin {id} failed: {ex.Message}"); }   // isolate plugin failures
            });
            regs.Add(r);
            return r;
        }

        public IDisposable OnGameDetected(Action<string> handler)
        {
            if (!perms.Has(id, "process.list")) throw new UnauthorizedAccessException("Missing permission process.list");
            var r = bus.Subscribe<GameDetected>(e => handler(e.ProcessName), Delivery.Background);
            regs.Add(r);
            return r;
        }

        public void Notify(string message) => notify.Info($"[{id}] {message}");
    }
}
```

Every registration goes into `regs`, so unloading or disabling a plugin disposes all of them — the same idea as Obsidian's `register*` helpers. Permissions in-process are **advisory**: a malicious plugin can call any .NET API directly. They protect against accidents and give users transparency, not security.

## Embedded scripting for user automations

For "when game X starts, set volume to 30 and mute Discord" style rules in a game-launcher or audio tool, a script engine is safer and lighter than DLL plugins.

### Lua with MoonSharp

MoonSharp is a Lua interpreter written in C#. It targets Lua 5.2 (about 99% compatible according to its listing) and lets you leave out standard library modules to sandbox scripts.

Not run — check before use.
```csharp
using MoonSharp.Interpreter;

public sealed class LuaRules
{
    private readonly Script _script;

    public LuaRules(IAutomationApi api)
    {
        // Soft sandbox: no io/os/load-file access. Verify the preset's exact module list.
        _script = new Script(CoreModules.Preset_SoftSandbox);
        _script.Globals["set_volume"] = (Action<int>)(p => api.SetVolume(Math.Clamp(p, 0, 100)));
        _script.Globals["notify"] = (Action<string>)api.Notify;
    }

    public void Load(string userCode) => _script.DoString(userCode);

    public void OnGameStarted(string process)
    {
        var fn = _script.Globals.Get("on_game_started");
        if (fn.Type == DataType.Function) _script.Call(fn, process);
    }
}
```

Not run — check before use.
```lua
-- user script
function on_game_started(name)
  if name == "valorant.exe" then
    set_volume(30)
    notify("Valorant profile applied")
  end
end
```

MoonSharp has no simple wall-clock timeout that could be verified. Run scripts on a worker with a deadline, or look into its coroutine auto-yield feature (*unverified*). Other options are **NLua** (bindings to native Lua: fast, but crossing between C# and Lua is costly per the Lua-CSharp benchmarks) and **Lua-CSharp** (pure C#, newer). Lua is a good fit for this audience: Roblox players already know Luau syntax.

### JavaScript with Jint

Jint is an in-process JS interpreter for .NET with built-in limits. On the **4.x** line the fluent options look like this:

Not run — check before use.
```csharp
using Jint;

var engine = new Engine(o => o
    .LimitMemory(4_000_000)                    // bytes
    .TimeoutInterval(TimeSpan.FromSeconds(2))
    .MaxStatements(10_000)
    .LimitRecursion(64)
    .CancellationToken(ct));

engine.SetValue("setVolume", new Action<int>(p => api.SetVolume(Math.Clamp(p, 0, 100))));
engine.SetValue("log", new Action<string>(s => logger.LogInformation("[script] {S}", s)));

engine.Execute(userScript);
var result = engine.Invoke("onGameStarted", "valorant.exe");
```

The Jint README (checked 2026-11-27) describes **Jint 5, unreleased on `main`**, with an `UntrustedCodeLimits` record (`TimeoutInterval`, `MaxStatements`, `MemoryLimit`) applied via `new Options().ForUntrustedCode(limits)`, which also sets recursion limits and disables module loading. 4.x is the maintenance line. Jint's README warns that it is **"an in-process interpreter, not an operating-system security boundary"** and that constraints are cooperative and can't pre-empt host callbacks. For truly hostile code, put the engine in a separate low-privilege process. **ClearScript** (V8) is the high-performance alternative. It's native and heavier; its details weren't verified here.

**What Jint throws when a limit fires** (confirmed in the Jint source at tag `v4.16.0` and on `main`, 2026-11-28). Catch these as host control flow; Jint's errors guide says they are never turned into JavaScript `Error` values, so scripts can't catch them:

| Limit | Exception |
|---|---|
| `TimeoutInterval` | `System.TimeoutException` |
| `MaxStatements` | `Jint.Runtime.StatementsCountOverflowException` |
| `LimitMemory` | `Jint.Runtime.MemoryLimitExceededException` |
| `LimitRecursion` | `Jint.Runtime.RecursionDepthOverflowException` |
| `CancellationToken` | `Jint.Runtime.ExecutionCanceledException` |
| Script `throw` | `Jint.Runtime.JavaScriptException` (has `Location` and `GetJavaScriptErrorString()`) |

The four `Jint.Runtime` limit exceptions derive from `JintException`. On `main` (Jint 5), the new cumulative operation deadline throws `TimeoutException("The operation's time budget elapsed.")` and can surface cancellation as `OperationCanceledException`. Latest stable on NuGet: **4.18.1** (checked 2026-11-28).

### Script API design rules

- Expose **verbs**, not objects: `set_volume(30)`, not the `AudioService` instance (reflection over exposed CLR objects can reach far more than you intended).
- **Clamp and validate** every argument on the C# side.
- Run scripts **off the UI thread** with a deadline; never let a script block a hotkey callback.
- Give scripts a per-script key-value store, not file system access.
- Log script errors with the script name and line, and show them in a "Rules" panel so users can fix their own scripts.

## Out-of-process plugins

Run plugins in a child process (`MyApp.PluginHost.exe --plugin <id>`) and talk to it over a named pipe with JSON-RPC. Microsoft's StreamJsonRpc library is one option. The pipe setup with `CurrentUserOnly` is in [[IPC and Background Workers]].

Not run — check before use.
```csharp
// Shared contract (both processes)
public interface IPluginRpc
{
    Task<PluginInfoDto> GetInfoAsync(CancellationToken ct);
    Task RunCommandAsync(string commandId, CancellationToken ct);
    Task OnGameDetectedAsync(string processName, CancellationToken ct);
}

// Host side: start the child, connect, and get a typed proxy
var pipeName = $"myapp-plugin-{Guid.NewGuid():N}";
using var server = new NamedPipeServerStream(pipeName, PipeDirection.InOut, 1,
    PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
var child = Process.Start(new ProcessStartInfo("MyApp.PluginHost.exe", $"--plugin \"{pluginDir}\" --pipe {pipeName}")
    { UseShellExecute = false, CreateNoWindow = true })!;
await server.WaitForConnectionAsync(ct).WaitAsync(TimeSpan.FromSeconds(10), ct);

var rpc = StreamJsonRpc.JsonRpc.Attach<IPluginRpc>(server);
var info = await rpc.GetInfoAsync(ct).WaitAsync(TimeSpan.FromSeconds(5), ct);   // never wait forever on a plugin
```

What you gain:
- a crash or hang kills only the plugin process,
- the host can run plugins with **lower privileges** (a restricted token or AppContainer, *advanced, unverified for unpackaged apps*),
- you can use any language, so plugins could be Node, Python or Rust as long as they speak the protocol.

The cost is latency per call, versioning of the protocol, and process management (restart with backoff, kill on timeout). Put the plugin process in a **Job Object** with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE` so plugin processes die with the host, and cap memory with the job's limits (*Win32 detail from memory*).

## Distribution and trust

| Channel | Effort | Trust |
|---|---|---|
| "Drop a folder in plugins/" | None | User's own risk; show a warning |
| Git URL install | Low | Shows source; still unreviewed |
| Your own catalogue (JSON index + zips) | Medium | Sign the index and each zip with your key; review before listing |
| Signed by plugin author + your countersign | High | Revocation possible via the catalogue |

Signing the catalogue uses the same approach as the signed flag file in [[Configuration and Feature Flags]] and the update feed in [[Secure Auto-Update and Supply-Chain Safety]]. Keep a **revocation list** in the signed index so a malicious plugin can be disabled remotely.

## Plugin API versioning rules

- The host exposes `ApiVersion`, and the manifest declares `minHostApi`. Refuse to load with a clear message when they don't match.
- **Add** members in minor versions, never remove or change them. For interfaces plugins *implement*, adding a member breaks them, so use default interface methods or new versioned interfaces (`IPlugin2 : IPlugin`).
- Mark deprecated APIs with `[Obsolete]` for at least one minor version before removing them in a major.
- Ship an SDK package with a template (`dotnet new myapp-plugin`), plus samples and a test host. See [[Designing APIs and SDKs]].

## Testing plugins and the host

- **A test host package** (`MyApp.Plugins.Testing`) with a `FakePluginHost` that records registrations lets plugin authors unit-test without the app.
- **Host tests:** load a known-good sample plugin from a test folder; load a deliberately broken one (throws in `Initialize`) and assert the app keeps running and logs.
- **Compatibility tests:** keep compiled copies of sample plugins built against every supported `minHostApi` and load them in CI.
- **Script tests:** run infinite-loop and memory-bomb scripts and assert the limits fire.

Not run — check before use.
```csharp
[Fact(Timeout = 5000)]
public async Task Infinite_loop_script_is_stopped()
{
    var engine = new Engine(o => o.TimeoutInterval(TimeSpan.FromMilliseconds(200)).MaxStatements(100_000));
    var ex = await Record.ExceptionAsync(() => Task.Run(() => engine.Execute("while (true) {}")));
    // Whichever limit fires first: TimeoutException or Jint.Runtime.StatementsCountOverflowException
    Assert.True(ex is TimeoutException or Jint.Runtime.StatementsCountOverflowException, ex?.GetType().FullName);
}
```

## Worked example

### Roblox game: an admin-command system other team members extend safely

A Roblox game is a good small-scale plugin host: several people add admin and debug commands over time, the commands run with **server** privileges, and a mistake can hand exploiters a "give 1e9 coins" button. The same design dimensions apply: a manifest, a registry, permissions enforced by the host, a narrow API, and automatic cleanup.

**Before.** One `AdminCommands` script with a long `if` chain inside `Player.Chatted`, checking `player.Name == "Owner"` in some branches and forgetting in others. New commands were pasted in by whoever needed them.

Not run — check before use.
```lua
-- BEFORE: permission checks scattered, typo-prone, string-split parsing per branch
player.Chatted:Connect(function(msg)
	local args = msg:split(" ")
	if args[1] == ":coins" then
		Players:FindFirstChild(args[2]).leaderstats.Coins.Value += tonumber(args[3])  -- no permission check!
	elseif args[1] == ":kick" and player.Name == "Owner" then
		Players:FindFirstChild(args[2]):Kick()
	end
end)
```

**After.** Each command is a ModuleScript in `ServerScriptService/Commands` that returns a **manifest plus a handler**. The host loads them, validates the manifest, parses and type-checks arguments **before** the handler runs, and enforces the permission level centrally. A command can't skip the check because it never sees the raw chat message.

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Commands/GiveCoins.lua — a "plugin"
return {
	name = "givecoins",
	description = "Give coins to a player (testing only)",
	minRank = 250,                                   -- enforced by the host, not by this module
	args = {
		{ name = "target", type = "player" },
		{ name = "amount", type = "integer", min = 1, max = 100000 },
	},
	run = function(ctx, target: Player, amount: number)
		local ok, err = ctx.api.addCoins(target, amount, "admin:" .. ctx.caller.UserId)
		return if ok then `Gave {amount} to {target.Name}` else `Failed: {err}`
	end,
}
```

```lua
--!strict
-- ServerScriptService/CommandHost.lua — the host
local Players = game:GetService("Players")
local TextChatService = game:GetService("TextChatService")

local GROUP_ID = 0                                   -- YOUR_GROUP_ID
local HOST_API_VERSION = 2

type Arg = { name: string, type: string, min: number?, max: number? }
type Command = { name: string, description: string, minRank: number, args: { Arg },
	run: (any, ...any) -> string, minHostApi: number? }

local registry: { [string]: Command } = {}

-- The only API commands get: narrow, audited, server-side
local api = table.freeze({
	addCoins = function(p: Player, n: number, reason: string) return CurrencyService.add(p, n, reason) end,
	kick = function(p: Player, why: string) p:Kick(why) end,
})

local parsers: { [string]: (string, Arg) -> any? } = {
	player = function(s) for _, p in Players:GetPlayers() do if p.Name:lower() == s:lower() then return p end end return nil end,
	integer = function(s, a)
		local n = tonumber(s)
		if not n or n % 1 ~= 0 then return nil end
		if (a.min and n < a.min) or (a.max and n > a.max) then return nil end
		return n
	end,
	string = function(s) return if #s <= 200 then s else nil end,
}

for _, m in script.Parent.Commands:GetChildren() do
	if not m:IsA("ModuleScript") then continue end
	local ok, cmd = pcall(require, m)
	local valid = ok and typeof(cmd) == "table" and typeof(cmd.name) == "string"
		and typeof(cmd.run) == "function" and typeof(cmd.minRank) == "number"
		and (cmd.minHostApi or 1) <= HOST_API_VERSION
	if valid and not registry[cmd.name] then
		registry[cmd.name] = cmd
	else
		warn(`[CommandHost] skipped {m.Name}`)       -- bad manifest or duplicate: never half-load
	end
end

local function rankOf(p: Player): number
	local ok, r = pcall(p.GetRankInGroup, p, GROUP_ID)
	return if ok then r else 0
end

local function execute(caller: Player, text: string): string?
	local parts = text:split(" ")
	local cmd = registry[(parts[1] or ""):lower()]
	if not cmd then return nil end
	if rankOf(caller) < cmd.minRank then return "Not allowed" end
	local values = {}
	for i, a in cmd.args do
		local v = parsers[a.type] and parsers[a.type](parts[i + 1] or "", a)
		if v == nil then return `Bad argument: {a.name}` end
		values[i] = v
	end
	local ok, result = pcall(cmd.run, { caller = caller, api = api }, table.unpack(values))
	print(`[audit] {caller.UserId} ran {cmd.name}: {if ok then "ok" else "error"}`)
	return if ok then result else "Command failed"
end
```

How this maps to the rest of the note:

| Plugin concept | Here |
|---|---|
| Declarative manifest | `name`, `description`, `minRank`, typed `args`, `minHostApi` |
| Host-enforced permissions | `rankOf(caller) < cmd.minRank` before parsing; commands can't bypass |
| Narrow API | Frozen `api` table; no direct DataStore or `Players` mutation surface |
| Isolation | `pcall` around load and run; one bad command doesn't break others |
| Versioning | `HOST_API_VERSION` vs `minHostApi`, additive changes only |
| Audit | One log line per execution with the caller's user ID |

Hook `execute` to a `TextChatCommand` or your own UI remote; either way the server parses. For a mature version of this idea study Cmdr ([[Reference Repos - Roblox and Luau]]) and the security rules in [[Client-Server Architecture and Remote Security]].

### Example clipboard-history tool: refusing a plugin before loading its code

A clipboard tool sees everything the user copies, so a plugin that asks for `clipboard.read` deserves a hard look. The same "validate the manifest first" step in C#: the host reads `plugin.json`, checks `minHostApi`, the declared permissions and the signature **before** creating an `AssemblyLoadContext`, so an incompatible or unsigned plugin never runs a static constructor.

Not run — check before use.
```csharp
public sealed record PluginManifest(string Id, string Name, Version Version, int MinHostApi,
                                    string EntryAssembly, string[] Permissions);

public Result<PluginManifest> Vet(string folder)
{
    var manifest = ManifestReader.Read(Path.Combine(folder, "plugin.json"));        // JSON only, no code
    if (manifest.IsFailure) return manifest;
    var m = manifest.Value;
    if (m.MinHostApi > HostInfo.ApiVersion) return Result.Fail<PluginManifest>(Errors.Plugin.HostTooOld(m.MinHostApi));
    if (m.Permissions.Except(HostInfo.GrantablePermissions).Any()) return Result.Fail<PluginManifest>(Errors.Plugin.UnknownPermission);
    if (!_signatures.IsTrusted(Path.Combine(folder, m.EntryAssembly))) return Result.Fail<PluginManifest>(Errors.Plugin.Unsigned);
    return Result.Ok(m);                                                            // only now: load context
}
```

## A plugin host in TypeScript (Electron, Node CLI, web app, bot)

The .NET host above is in-process with assembly isolation. In TypeScript the same design rules apply: **manifest first, narrow capability API, every registration disposable, one failing plugin cannot take the host down**. The host below works for trusted, first-party or reviewed plugins in one process; untrusted code still belongs in a separate process or worker (see "Out-of-process plugins").

Not run — check before use.
```ts
// core/plugins/types.ts — the public plugin API. Version it like an SDK (see Designing APIs and SDKs).
export const HOST_API_VERSION = 3;

export type Permission = "commands" | "storage" | "network" | "clipboard.read";

export interface PluginManifest {
  id: string;                 // reverse-DNS or npm-style, unique
  name: string;
  version: string;            // semver of the plugin
  minHostApi: number;         // lowest HOST_API_VERSION it supports
  main: string;               // entry module, relative to the plugin folder
  permissions: Permission[];
}

export interface Disposable { dispose(): void }

/** What a plugin may touch. Each member exists only if the matching permission was granted. */
export interface PluginContext {
  readonly id: string;
  readonly log: (msg: string, extra?: Record<string, unknown>) => void;
  readonly commands?: { register(name: string, run: (args: string[]) => Promise<string>): Disposable };
  readonly storage?: { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<void> };
  readonly fetch?: (url: string, init?: RequestInit) => Promise<Response>;   // host-controlled: timeouts, allow-list
}

export interface Plugin {
  activate(ctx: PluginContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}
```

Not run — check before use.
```ts
// core/plugins/host.ts
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { HOST_API_VERSION, type Disposable, type Plugin, type PluginContext, type PluginManifest } from "./types.js";

const ManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9.\-]{2,63}$/),
  name: z.string().min(1).max(80),
  version: z.string().regex(/^\d+\.\d+\.\d+/),
  minHostApi: z.number().int().positive(),
  main: z.string().regex(/^[\w\-./]+\.m?js$/),
  permissions: z.array(z.enum(["commands", "storage", "network", "clipboard.read"])).max(10),
});

type Loaded = { manifest: PluginManifest; plugin: Plugin; disposables: Disposable[] };

export class PluginHost {
  private loaded = new Map<string, Loaded>();
  private commands = new Map<string, { pluginId: string; run: (args: string[]) => Promise<string> }>();

  constructor(
    private readonly grant: (m: PluginManifest) => Promise<boolean>,      // ask the user / check an allow-list
    private readonly storageFor: (id: string) => NonNullable<PluginContext["storage"]>,
    private readonly log: (msg: string, extra?: Record<string, unknown>) => void,
  ) {}

  async load(folder: string): Promise<{ ok: true } | { ok: false; reason: string }> {
    // 1. Manifest only: no plugin code runs before these checks pass
    let manifest: PluginManifest;
    try {
      manifest = ManifestSchema.parse(JSON.parse(await readFile(path.join(folder, "plugin.json"), "utf8")));
    } catch (e) {
      return { ok: false, reason: `invalid manifest: ${(e as Error).message}` };
    }
    if (manifest.minHostApi > HOST_API_VERSION) return { ok: false, reason: `needs host API ${manifest.minHostApi}` };
    if (this.loaded.has(manifest.id)) return { ok: false, reason: "already loaded" };

    const entry = path.resolve(folder, manifest.main);
    if (!entry.startsWith(path.resolve(folder) + path.sep)) return { ok: false, reason: "entry outside plugin folder" };
    if (!(await this.grant(manifest))) return { ok: false, reason: "permissions not granted" };

    // 2. Load and activate with a capability-scoped context and a time limit
    const disposables: Disposable[] = [];
    try {
      const mod = (await import(pathToFileURL(entry).href)) as { default?: Plugin };
      const plugin = mod.default;
      if (!plugin || typeof plugin.activate !== "function") return { ok: false, reason: "no default export with activate()" };
      const ctx = this.contextFor(manifest, disposables);
      await withTimeout(Promise.resolve(plugin.activate(ctx)), 5_000, "activate timed out");
      this.loaded.set(manifest.id, { manifest, plugin, disposables });
      return { ok: true };
    } catch (e) {
      disposables.forEach((d) => safe(() => d.dispose()));
      this.log("plugin failed to load", { id: manifest.id, error: String(e) });
      return { ok: false, reason: "failed during activation" };
    }
  }

  async unload(id: string): Promise<void> {
    const p = this.loaded.get(id);
    if (!p) return;
    this.loaded.delete(id);
    try { await withTimeout(Promise.resolve(p.plugin.deactivate?.()), 2_000, "deactivate timed out"); } catch { /* logged below */ }
    p.disposables.forEach((d) => safe(() => d.dispose()));       // host removes everything the plugin registered
  }

  async runCommand(name: string, args: string[]): Promise<string> {
    const c = this.commands.get(name);
    if (!c) throw new Error(`unknown command ${name}`);
    try {
      return await withTimeout(c.run(args), 10_000, "command timed out");
    } catch (e) {
      this.log("plugin command failed", { plugin: c.pluginId, command: name, error: String(e) });
      return "That command failed. The plugin author has been notified in the log.";
    }
  }

  private contextFor(m: PluginManifest, disposables: Disposable[]): PluginContext {
    const has = (p: string) => m.permissions.includes(p as never);
    return Object.freeze({
      id: m.id,
      log: (msg, extra) => this.log(`[${m.id}] ${msg}`, extra),
      commands: has("commands") ? {
        register: (name: string, run: (args: string[]) => Promise<string>) => {
          const full = `${m.id}.${name}`;                         // namespaced: plugins cannot hijack each other
          if (this.commands.has(full)) throw new Error(`duplicate command ${full}`);
          this.commands.set(full, { pluginId: m.id, run });
          const d = { dispose: () => this.commands.delete(full) };
          disposables.push(d);
          return d;
        },
      } : undefined,
      storage: has("storage") ? this.storageFor(m.id) : undefined,   // per-plugin namespace
      fetch: has("network") ? (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(10_000) }) : undefined,
    });
  }
}

function withTimeout<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), ms))]);
}
function safe(fn: () => void) { try { fn(); } catch { /* ignore dispose errors */ } }
```

The timeout does **not** stop runaway code in the same process: a plugin stuck in `while (true) {}` blocks the event loop and the timer never fires. That is the honest limit of in-process plugins in JavaScript. For third-party plugins, run each one in a `worker_thread` or child process and talk over messages, so the host can `terminate()` it, which is what VS Code's extension host and Raycast do.

## Python: plugins through entry points

Installed Python packages can advertise plugins through **entry points**; the host discovers them without importing every package. This is how pytest, Flake8 and many CLIs are extended.

```toml
# In the PLUGIN's pyproject.toml
[project.entry-points."mytool.plugins"]
csv_export = "mytool_csv:plugin"
```

Not run — check before use. (Python 3.10+ for the `group=` keyword on `entry_points`.)
```python
# mytool/plugins.py — host side
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from importlib.metadata import entry_points
from typing import Callable, Protocol

log = logging.getLogger(__name__)
HOST_API = 2

class Exporter(Protocol):
    name: str
    def export(self, rows: list[dict], path: str) -> None: ...

@dataclass
class Registry:
    exporters: dict[str, Exporter] = field(default_factory=dict)

    def add_exporter(self, exporter: Exporter) -> None:
        if exporter.name in self.exporters:
            raise ValueError(f"exporter {exporter.name!r} already registered")
        self.exporters[exporter.name] = exporter

@dataclass(frozen=True)
class PluginSpec:
    name: str
    min_host_api: int
    register: Callable[[Registry], None]

def load_plugins(registry: Registry, allowed: set[str] | None = None) -> list[str]:
    loaded: list[str] = []
    for ep in entry_points(group="mytool.plugins"):
        if allowed is not None and ep.name not in allowed:
            continue                                        # opt-in: only plugins the user enabled
        try:
            spec = ep.load()                                # imports the plugin module now
            if not isinstance(spec, PluginSpec):
                raise TypeError("entry point must be a PluginSpec")
            if spec.min_host_api > HOST_API:
                log.warning("plugin %s needs host API %s", ep.name, spec.min_host_api)
                continue
            spec.register(registry)
            loaded.append(ep.name)
        except Exception:
            log.exception("plugin %s failed to load; skipping", ep.name)   # one bad plugin never stops the tool
    return loaded
```

Not run — check before use.
```python
# mytool_csv/__init__.py — a plugin package (imports PluginSpec from the host's public API module)
import csv

from mytool.plugins import PluginSpec, Registry

class CsvExporter:
    name = "csv"
    def export(self, rows: list[dict], path: str) -> None:
        if not rows:
            open(path, "w").close()
            return
        with open(path, "w", newline="", encoding="utf-8") as fh:
            writer = csv.DictWriter(fh, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(rows)

plugin = PluginSpec(name="csv", min_host_api=2, register=lambda reg: reg.add_exporter(CsvExporter()))
```

Python has no in-process sandbox at all: an installed plugin can do anything the user can. Entry points are an **extension** mechanism for trusted packages, not a security boundary.

## Internal plugins: the cheapest win

Most apps never need third-party plugins, but they benefit from the **same shape internally**: each feature is a module with a manifest-like registration (`createXFeature`, a discord.py cog, a Roblox command module, a Godot scene added to a list) that the host loads from a list. The payoffs are the same: features can be switched off by config, deleted cleanly, and loaded lazily. Turning an internal feature registry into a public plugin API later is then a versioning exercise, not a rewrite ([[Composition Roots and Dependency Injection Design]], [[Modularity and Dependency Management]]).

| Product | Internal "plugin" unit | Registration |
|---|---|---|
| Discord bot (discord.js) | Feature folder exporting commands and event handlers | `features = [createLevels(deps), ...]` in the root |
| Discord bot (discord.py) | Cog / extension module | `await bot.load_extension("bot.features.levels")` |
| Web app | Feature module with routes, jobs and nav entries | Route/nav registry built from a feature list |
| Roblox | Command or system module returning a table with `Init/Start` | Bootstrap iterates a folder in a fixed order |
| Godot | Scene + script implementing `setup(deps)` | Main scene instantiates from an exported array |
| Unity | ScriptableObject "feature" assets | Bootstrap reads a list asset |

Games that want **user mods** have extra concerns (save compatibility, multiplayer cheating, asset loading); see [[Game Mods and Modding Tools Build Guide]].

## What great looks like

- [ ] The host can list every plugin's name, version, permissions and contributions without running plugin code.
- [ ] Each plugin sees only a capability object built for it; there is no route from a plugin to the container, the database or another plugin's state.
- [ ] Every registration returns a disposable the host tracks, and unloading a plugin leaves zero commands, handlers, timers or UI behind.
- [ ] One plugin that throws, hangs or returns garbage cannot crash start-up, freeze the UI, or break other plugins.
- [ ] The plugin API has a version number, a compatibility rule, and a test suite that runs a sample plugin against each supported version.
- [ ] Trust level is honest: in-process plugins are treated as fully trusted code; untrusted code runs out of process with limits.
- [ ] Security-sensitive apps (password managers, 2FA, encryption) do not load third-party code in-process.

## Telling an AI agent to keep the plugin boundary

```markdown
## Plugin rules
- Plugins only use the PluginContext / Registry API in core/plugins/types.*. Do not pass the app container, database,
  config object or other services to a plugin. If a plugin needs something new, add a narrow, permission-gated
  capability to the context and bump HOST_API_VERSION when it is a breaking change.
- Every register* call must return a disposable that the host tracks.
- Validate the manifest before importing any plugin code. Reject paths that leave the plugin folder.
- Wrap every call into plugin code with error handling and a timeout at the host boundary.
- Never add eval/new Function/dynamic require of user-supplied strings.
- Additive API changes only within a major version; document every change in docs/plugin-api-changelog.md.
```

### Common AI mistakes with plugin systems

| Mistake | Risk | Fix |
|---|---|---|
| Passes the whole app object to plugins "for flexibility" | Plugins depend on internals; any refactor breaks them; full access to user data | Capability context |
| `require(userProvidedPath)` without validation | Path traversal, arbitrary code | Manifest schema + folder check |
| No namespacing of commands/settings | Plugins overwrite each other | Prefix with plugin ID |
| Treats `vm` (Node) or a Python `exec` sandbox as security | Escapes are well known | Separate process with OS limits |
| Builds a plugin system no one asked for | A public API to maintain forever | Internal feature registry first |
| Changes an interface method signature in a minor release | Every plugin breaks | Additive changes; new versioned interface |

## Pitfalls

- **Exposing `IServiceProvider` to plugins.** They get your whole app. Expose narrow capabilities.
- **Copying the contracts DLL into the plugin folder** (`ExcludeAssets` missing) → "can't cast IPlugin to IPlugin".
- **Path traversal in manifests** (`entryAssembly: "..\\..\\evil.dll"`).
- **Unbounded plugin calls** on the UI thread. Every plugin call gets a timeout and runs off the UI thread.
- **Expecting collectible ALCs to unload.** Plan for "disable and restart".
- **Breaking the plugin API in a minor version** by adding an interface member without a default.
- **Scripting engines with CLR access enabled** (`AllowClr` in Jint) for untrusted scripts.
- **Believing a JavaScript `Promise.race` timeout stops a plugin.** It only stops waiting; a busy loop still blocks the process. Use workers or child processes for untrusted code.
- **Node's `vm` module or Python `exec` with restricted globals as a sandbox.** Neither is a security boundary.
- **Global command or setting names** that two plugins both claim. Namespace by plugin ID.

## Checklist

- [ ] Manifest declares id, version, `minHostApi`, contributions, activation and permissions.
- [ ] Host reads contributions without loading code.
- [ ] One bad plugin can't crash startup (try/catch per plugin, logged).
- [ ] All registrations are disposable and tracked per plugin.
- [ ] Script engines have time, statement, memory and recursion limits.
- [ ] Untrusted plugins run out of process with timeouts and a job object.
- [ ] The plugin catalogue and packages are signed, with a revocation list.
- [ ] No in-process third-party plugins in security-sensitive apps.

## Quick reference

| Need | API |
|---|---|
| Isolated load context | `AssemblyLoadContext(name, isCollectible: true)` |
| Resolve plugin deps | `AssemblyDependencyResolver(mainAssemblyPath)` |
| Plugin csproj | `<EnableDynamicLoading>true</EnableDynamicLoading>`, contracts with `<ExcludeAssets>runtime</ExcludeAssets>` |
| Unload | `ctx.Unload()` + `WeakReference` check |
| Lua sandbox | `new Script(CoreModules.Preset_SoftSandbox)` |
| JS limits (Jint 4.x) | `.LimitMemory()`, `.TimeoutInterval()`, `.MaxStatements()`, `.LimitRecursion()`, `.CancellationToken()` |
| JS limits (Jint 5, unreleased) | `new Options().ForUntrustedCode(UntrustedCodeLimits)` |
| RPC over pipe | `StreamJsonRpc.JsonRpc.Attach<T>(stream)`, `PipeOptions.CurrentUserOnly` |

## FAQ

**Should my small utility have a plugin system at all?**
Only when users or other developers clearly want extensions you won't build yourself. A plugin API is a public SDK you must keep stable; a settings page or an export format list is often enough.

**Is `AssemblyLoadContext` a security sandbox?**
No. It isolates dependencies and allows unloading, but plugin code runs with the host's full permissions. Use it only for code you trust.

**MoonSharp, Jint or out-of-process for user automations?**
MoonSharp (Lua) or Jint (JavaScript, 4.18.1 on NuGet as of 2026-11-28) with time, memory and statement limits for small rules; out-of-process for anything that needs more power or comes from strangers.

**Can an app that holds secrets (passwords, 2FA seeds, encryption keys) support plugins?**
Not in-process third-party ones, because they could read decrypted memory. Offer integrations out of process with a narrow, audited API, or none ([[Security Mistakes, Incidents and Threat Model]]).

**Why do VS Code and Obsidian use manifests?**
So the host can show commands, settings and activation rules without loading plugin code, which keeps start-up fast and lets the host refuse incompatible plugins early.

**How do I make plugin unloading actually work?**
No static references from the host into plugin types, unregister every callback through disposables the host tracks, and check with a `WeakReference` that the context was collected. See the unloadability guide in Sources.

**How should plugins be distributed?**
From a catalogue you review, signed, with a manifest that declares permissions. Side-loading can stay possible behind a clear warning ([[VS Code and Obsidian Plugins Build Guide]]).

**What's the Roblox equivalent?**
Command or feature modules loaded by a server-side host that enforces permissions and passes a narrow API, as in the worked example.

**How do Python tools discover plugins?**
Entry points declared in each plugin package's `pyproject.toml`, read with `importlib.metadata.entry_points(group=...)`, as in the Python section. Let users opt in to plugins rather than loading everything installed.

**Can a TypeScript app sandbox plugins in-process?**
Not reliably. Use a `worker_thread`, a child process, an iframe with a strict CSP (web), or a WebAssembly runtime with explicit imports for untrusted code ([[WebAssembly for App Developers]]).

## Unverified / changes fast

- Obsidian restricted mode wording; Figma and PowerToys Command Palette internals (from memory).
- `System.Text.Json` support for `Version`.
- MoonSharp timeouts / auto-yield. (Jint exception type names were confirmed 2026-11-28; see the table in the Jint section.)
- Job Object limit names.
- *(Added 2026-12-01, not run)* The TypeScript host and Python entry-point code are illustrative; `importlib.metadata.entry_points(group=)` signature (3.10+) and discord.py `load_extension` being async (2.x) are from memory.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — VS Code's extension host, Obsidian's full-access plugins with honest warnings, Raycast's React-to-native extensions.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Code - OSS, the Obsidian sample plugin and Raycast extensions to read.
- [[Reference Repos - Windows Desktop Apps]] — Flow Launcher's plugin system and PowerToys Command Palette extensions.
- [[Reference Repos - Roblox and Luau]] — Cmdr, the reference admin-command framework.
- [[Postmortems - Supply Chain and Update Failures]] — malicious packages and extensions: why catalogues need review and signing.
- VS Code, "Extension Host" — https://code.visualstudio.com/api/advanced-topics/extension-host
- Microsoft Learn, "Create a .NET application with plugins" — https://learn.microsoft.com/dotnet/core/tutorials/creating-app-with-plugin-support

## Sources

- https://code.visualstudio.com/api/advanced-topics/extension-host — extension host process.
- https://code.visualstudio.com/api/references/activation-events — lazy activation.
- https://docs.obsidian.md/Plugins/Getting+started/Anatomy+of+a+plugin — manifest and lifecycle.
- https://docs.obsidian.md/Reference/TypeScript+API/Plugin — `register*` helpers.
- https://raycast.com/blog/how-raycast-api-extensions-work — worker threads, JSON-RPC, React reconciler.
- https://developers.raycast.com/
- https://learn.microsoft.com/en-ie/dotnet/core/tutorials/creating-app-with-plugin-support — ALC plugin tutorial.
- https://learn.microsoft.com/dotnet/standard/assembly/unloadability — unloadability guide.
- https://learn.microsoft.com/dotnet/api/system.runtime.loader.assemblyloadcontext.unload
- https://packages.nuget.org/packages/MoonSharp/ — Lua 5.2 compatibility.
- https://github.com/nuskey8/Lua-CSharp
- https://www.nuget.org/packages/jint
- https://raw.githubusercontent.com/sebastienros/jint/main/README.md — Jint 5 `UntrustedCodeLimits`, `ForUntrustedCode`, security warning, 4.x maintenance line, checked 2026-11.
- https://github.com/sebastienros/jint/tree/v4.16.0/Jint/Runtime and `Jint/Constraints/*.cs` (tag `v4.16.0` and `main`) — limit exception class names, namespaces, base class `JintException`, which constraint throws which, checked 2026-11-28.
- https://sebastienros.github.io/jint/guide/errors — `JavaScriptException`, `PromiseRejectedException`, limit exceptions stay host control flow, checked 2026-11-28.
- https://api.nuget.org/v3-flatcontainer/jint/index.json — latest stable 4.18.1, checked 2026-11-28.

## Related

- [[Designing APIs and SDKs]] — versioning the plugin API
- [[IPC and Background Workers]] — named pipes
- [[Multi-Process Desktop Architecture]] — process roles, supervision and security boundaries for out-of-process hosts
- [[Composition Roots and Dependency Injection Design]] — a separate service container per plugin
- [[VS Code and Obsidian Plugins Build Guide]] · [[Raycast and PowerToys Command Palette Extensions]] · [[Stream Deck and OBS Plugins Build Guide]] — building for other hosts
- [[Modularity and Dependency Management]] — contracts packages
- [[Game Mods and Modding Tools Build Guide]] — user mods for games
- [[WebAssembly for App Developers]] — Wasm as a plugin sandbox
- [[Software Architecture MOC]]

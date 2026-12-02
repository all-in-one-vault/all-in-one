---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, launcher-extensions]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build keyboard-launcher extensions: Raycast (TypeScript + React, PR-reviewed MIT store, Windows 2.0 since 2026-08) and PowerToys Command Palette (C# out-of-process COM extensions, SDK 0.9.x preview, shipped via WinGet or the Store), plus legacy PowerToys Run plugins."
use-when: ["building a Raycast extension", "building a PowerToys Command Palette extension in C#", "adding launcher commands that drive your tray app", "publishing to the Raycast Store or WinGet", "deciding between Raycast, Command Palette and PowerToys Run"]
stack: [typescript, react, raycast-api, csharp, winrt, windows-app-sdk, powertoys]
level: intermediate
---

# Raycast and PowerToys Command Palette Extensions

> [!summary] TL;DR
> - Launchers are where power users live. An extension puts your feature one hotkey away with no window, tray icon or hotkey code of your own.
> - **Raycast**: TypeScript + React (`@raycast/api`, `@raycast/utils`), store = PR to `raycast/extensions`, **MIT licence required**. Raycast for Windows reached **2.0 (out of beta) on 2026-08-25**; set `"platforms": ["Windows", "macOS"]` only if it truly works on both. The Windows store is curated (Raycast tests what goes live).
> - **PowerToys Command Palette** (Win+Alt+Space): C# extensions as **out-of-process COM servers** using `Microsoft.CommandPalette.Extensions` (NuGet **0.9.260303001**, 2026-03-03 — still pre-1.0). **Build > Deploy**, then **Reload**. Publish via **WinGet** with the `windows-commandpalette-extension` tag, or the Microsoft Store.
> - **PowerToys Run** (Alt+Space) plugins are the older, community-only route; prefer Command Palette for new work.
> - Best business shape: a **free launcher companion** that drives your paid desktop app over a named pipe.

## Use this note when
- Your feature is "type a few letters, run a command": switch a profile, look something up, copy a code, open a project.
- Wrong note? Editor plugins are [[VS Code and Obsidian Plugins Build Guide]]; building your own plugin system is [[Plugin and Extension Architectures]]. Launcher UX ideas are in [[Productivity and Launcher Teardowns]].

Part of [[App Types Playbook MOC]].

---

## Compare

| | **Raycast** (macOS, Windows, iOS) | **PowerToys Command Palette** (Windows 11) | **PowerToys Run** (legacy) |
|---|---|---|---|
| Language | TypeScript + React (`@raycast/api`) | C# (WinRT, Windows App SDK, `Microsoft.CommandPalette.Extensions.Toolkit`) | C# (`IPlugin` from Wox.Plugin, from memory) |
| UI model | React components: `List`, `Grid`, `Detail`, `Form`, `ActionPanel` | Pages: `ListPage`, `DynamicListPage`, `ContentPage` (Markdown or Adaptive Card forms); commands (`InvokableCommand`) | Result list only |
| Process model | Raycast runs your JS in its Node runtime | Your exe is a separate COM server; a crash doesn't take down the palette | Loaded into the PowerToys process |
| Distribution | Raycast Store (PR to open-source `raycast/extensions`) | **WinGet** (recommended) or Microsoft Store (MSIX) | Manual copy into the plugins folder |
| Status (2026-11) | Mature on macOS; Windows 2.x since 2026-08, curated store | SDK pre-1.0, breaking changes possible | Community only, no official store |

## Decision guide
| If... | Build |
|---|---|
| Your users are on Mac and Windows, web-API driven | Raycast |
| Windows-only, you want C# and access to your .NET code | Command Palette |
| You need deep Windows APIs (display, audio, processes) | Command Palette calling your tray app |
| You want both | Put logic in your tray app; write two thin front ends |

---

## Raycast

### Scaffold and layout
```powershell
# Easiest: run Raycast's "Create Extension" command, which scaffolds from a template.
cd my-links
npm install
npm run dev        # loads the extension into Raycast in development mode
```
```text
my-links/
  package.json      # manifest: name, title, commands, preferences, platforms, license
  src/index.tsx     # one file per command (name matches the command's "name")
  assets/extension-icon.png   # 512x512
  CHANGELOG.md  README.md
```

### Minimal working example 1: quick links list
Not run — check before use.
```tsx
import { Action, ActionPanel, List } from "@raycast/api";

const links = [
  { title: "Steam Store", url: "https://store.steampowered.com" },
  { title: "My App Releases", url: "https://github.com/you/myapp/releases" },
];

export default function Command() {
  return (
    <List searchBarPlaceholder="Filter links">
      {links.map((l) => (
        <List.Item
          key={l.url}
          title={l.title}
          subtitle={l.url}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser url={l.url} />
              <Action.CopyToClipboard content={l.url} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
```
The command is declared in `package.json` under `commands`, with `name: "index"` and `mode: "view"`.

### Minimal working example 2: fetch data with a preference
Not run — check before use.
```tsx
// src/repos.tsx
import { Action, ActionPanel, List, getPreferenceValues, showToast, Toast } from "@raycast/api";
import { useFetch } from "@raycast/utils";

type Prefs = { githubUser: string };
type Repo = { id: number; name: string; html_url: string; stargazers_count: number };

export default function Command() {
  const { githubUser } = getPreferenceValues<Prefs>();
  const { data, isLoading } = useFetch<Repo[]>(
    `https://api.github.com/users/${encodeURIComponent(githubUser)}/repos?per_page=100`,
    {
      keepPreviousData: true,
      onError: (e) => showToast({ style: Toast.Style.Failure, title: "Couldn't load repos", message: e.message }),
    },
  );

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter repos">
      {data?.map((r) => (
        <List.Item
          key={r.id}
          title={r.name}
          accessories={[{ text: `${r.stargazers_count} stars` }]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser url={r.html_url} />
              <Action.CopyToClipboard title="Copy URL" content={r.html_url} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
```
`package.json` (relevant parts):

Not run — check before use.
```json
{
  "name": "my-links",
  "title": "My Links",
  "author": "your-raycast-username",
  "license": "MIT",
  "platforms": ["Windows", "macOS"],
  "categories": ["Developer Tools"],
  "commands": [
    { "name": "index", "title": "Open Link", "mode": "view" },
    { "name": "repos", "title": "Search My Repos", "mode": "view" }
  ],
  "preferences": [
    { "name": "githubUser", "type": "textfield", "required": true, "title": "GitHub User", "description": "Whose repos to list." }
  ],
  "dependencies": { "@raycast/api": "latest", "@raycast/utils": "latest" }
}
```
Pin real versions instead of `latest` (`npm i @raycast/api@latest` writes the current one).

### Key Raycast APIs
| Need | API |
|---|---|
| Views | `List`, `Grid`, `Detail` (Markdown), `Form` |
| Actions | `ActionPanel`, `Action.OpenInBrowser`, `Action.CopyToClipboard`, `Action.Paste`, `Action.Push` (sub-view) |
| No-UI command | `mode: "no-view"`, export an async function |
| Feedback | `showToast`, `showHUD` |
| Settings | `preferences` in `package.json` + `getPreferenceValues` |
| Storage | `LocalStorage`, `Cache` |
| Data | `useFetch`, `usePromise`, `useCachedPromise` from `@raycast/utils` |
| Auth | `OAuth.PKCEClient` (and OAuth utils in `@raycast/utils`) |
| System | `Clipboard`, `open`, `getSelectedText`, `getApplications` (platform support varies) |
| Menu bar | `mode: "menu-bar"` (macOS only, from memory) |

### Publish (Raycast)
1. `npm run build`, then `npm run lint`, then `npm run publish` (runs `npx @raycast/api@latest publish`). This opens a PR to the store repo; re-running pushes more commits to the same PR.
2. Store requirements: **`license: "MIT"`**, `author` = your Raycast username, a **512x512 PNG icon** that works in light and dark (default icons rejected), up to 6 screenshots at **2000x1250 PNG**, at least one Title Case category, a `CHANGELOG.md`, and `package-lock.json` in the PR.
3. **Windows:** set `"platforms": ["Windows", "macOS"]` only if it really works on both. Raycast's manual says it releases only extensions it has tested and verified on Windows, and that extensions relying on web APIs usually work. The manual also says Windows developer tooling comes "at a later stage" (may be outdated after 2.0). Windows-only extensions exist in the repo (e.g. a winget extension), but a separate Windows-only publishing path wasn't confirmed (**unverified**).
4. Private distribution: Raycast Teams can publish to the organisation's store.

### Updates (Raycast)
Merged store updates reach users automatically. Bump nothing manually; add a `CHANGELOG.md` entry with `{PR_MERGE_DATE}` placeholder style headings (from memory) and push.

---

## PowerToys Command Palette

### Create
Prerequisites: Windows 11, PowerToys, Visual Studio with the WinUI / Windows App SDK workloads, **Developer Mode** on.
1. Open Command Palette (Win+Alt+Space by default) and run **"Create a new extension"**.
2. Enter `ExtensionName` (a valid C# class name), a display name and an output path. A full solution is generated.
3. In Visual Studio use **Build > Deploy** (build alone doesn't update the package), then run **Reload** in Command Palette.

Remove `**/Properties/launchSettings.json` and `*.pubxml` from `.gitignore`. They are needed to deploy from a fresh clone.

### Layout of the generated solution (roughly)
```text
MyExtension/
  MyExtension.cs                  # the COM-visible IExtension; [Guid("...")] CLSID
  MyExtensionCommandsProvider.cs  # CommandProvider: TopLevelCommands()
  Pages/MyExtensionPage.cs        # ListPage
  Package.appxmanifest            # declares the COM server + com.microsoft.commandpalette app extension
  Assets/                         # icons
```

### Minimal working example 1: a page with two commands
**`Pages/<ExtensionName>Page.cs`**

Not run — check before use.
```csharp
public override IListItem[] GetItems()
{
    return [
        new ListItem(new OpenUrlCommand("https://github.com/you/myapp/releases"))
        {
            Title = "Open MyApp releases",
        },
        new ListItem(new ShowMessageCommand()),
    ];
}
```
**`Pages/ShowMessageCommand.cs`**

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

namespace MyExtension;

internal sealed partial class ShowMessageCommand : InvokableCommand
{
    public override string Name => "Show message";
    public override IconInfo Icon => new("");

    public override CommandResult Invoke()
    {
        _ = MessageBox(0, "Hello from Command Palette", "MyExtension", 0x00001000); // MB_SYSTEMMODAL
        return CommandResult.KeepOpen();
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int MessageBox(IntPtr hWnd, string text, string caption, uint type);
}
```
Built-in helpers seen in the docs include `OpenUrlCommand`, `CopyTextCommand` and `NoOpCommand`. A `ListPage` can be used as a command, which opens a sub-page.

### Minimal working example 2: searchable profiles that drive your tray app
Not run — check before use.
```csharp
using System.IO.Pipes;

namespace MyExtension;

internal sealed partial class ProfilesPage : DynamicListPage
{
    private readonly string[] _profiles = ["Speakers", "Headset", "Stream mix"];

    public ProfilesPage()
    {
        Title = "Audio profiles";
        Name = "Open";
        Icon = new IconInfo(""); // Segoe Fluent Icons glyph
    }

    // Called as the user types; ask the palette to re-read GetItems.
    public override void UpdateSearchText(string oldSearch, string newSearch) => RaiseItemsChanged();

    public override IListItem[] GetItems() =>
        _profiles
            .Where(p => p.Contains(SearchText ?? "", StringComparison.OrdinalIgnoreCase))
            .Select(p => (IListItem)new ListItem(new ApplyProfileCommand(p)) { Title = p, Subtitle = "Apply via tray app" })
            .ToArray();
}

internal sealed partial class ApplyProfileCommand(string profile) : InvokableCommand
{
    public override string Name => "Apply";

    public override CommandResult Invoke()
    {
        try
        {
            using var pipe = new NamedPipeClientStream(".", "AudioSwitcherTray", PipeDirection.Out);
            pipe.Connect(500);                         // ms; the tray app hosts the pipe server
            using var writer = new StreamWriter(pipe) { AutoFlush = true };
            writer.WriteLine($"apply {profile}");
        }
        catch (TimeoutException)
        {
            return CommandResult.ShowToast("The tray app isn't running.");
        }
        return CommandResult.Dismiss();
    }
}
```
`RaiseItemsChanged` may take an item-count argument and `ShowToast` may need a `ToastArgs` object in your SDK version (**unverified**; check IntelliSense). The pipe protocol matches [[IPC and Background Workers]]. Add `ProfilesPage` to `TopLevelCommands()` in the commands provider so it appears in the root list.

### Key Command Palette types
| Type | Role |
|---|---|
| `CommandProvider` | Supplies `TopLevelCommands()` (and fallback commands) |
| `ListPage` / `DynamicListPage` | Static list / list that reacts to search text |
| `ContentPage` | `MarkdownContent`, `FormContent` (Adaptive Card forms), `TreeContent` |
| `InvokableCommand` | Runs code in `Invoke()` |
| `CommandResult` | `Dismiss()`, `KeepOpen()`, `GoBack()`, `GoHome()`, `ShowToast(...)` (names from docs/memory) |
| `IconInfo` | Glyph, file path or URL icons |
| `ListItem` | Title, subtitle, tags, details, more commands (context menu) |

### Publish (Command Palette)
- **WinGet (recommended by Microsoft):** build an installer (the official guide uses Inno Setup), then create the manifest with WingetCreate. The manifest **must include the `windows-commandpalette-extension` tag**, which is how Command Palette discovers extensions. Keep the CLSID (`[Guid("...")]`) unique and identical across all files.
- **Microsoft Store:** Partner Center account (individual registration is free as of 2025, from memory, **unverified**). Upload the `.msix` as a new submission. Publishing to both gives the widest reach.
- Users find extensions from inside Command Palette (the "find and install extensions" flow searches WinGet).

### Updates (Command Palette)
WinGet: publish a new manifest version (`wingetcreate update`); users update with `winget upgrade` or from the palette. Store: automatic. The SDK is pre-1.0, so rebuild against new SDK versions when PowerToys updates (PowerToys 0.97 in 2026-01 fixed SDK packaging; 0.100 shipped 2026-06-09).

---

## PowerToys Run plugins (legacy)
Older community route, still used by many power users (from memory, **unverified** details):
- A .NET class library with a `Main` class implementing `IPlugin` (`Init(PluginInitContext)`, `Query(Query) -> List<Result>`), referencing `Wox.Plugin.dll` from the PowerToys install.
- A `plugin.json` with `ID` (GUID), `ActionKeyword`, `Name`, `Author`, `Version`, `Language: "csharp"`, `ExecuteFileName`, icon paths.
- Installed by copying the folder into `%LOCALAPPDATA%\Microsoft\PowerToys\PowerToys Run\Plugins\` and restarting PowerToys.
- Breaks when PowerToys updates its .NET version. New work should target Command Palette.

---

## Monetise
- **Raycast Store extensions are MIT-licensed open source**, so the listing isn't a product. The realistic model is a front end for **your** paid service or app. Whether paywalled features are allowed wasn't found in the docs read (**unverified**); check the Raycast guidelines. Raycast's own Pro/AI subscription is theirs, not a revenue share for you.
- **Command Palette:** you ship your own installer, so a licence key in your own app is possible; a Store MSIX can use Store purchases ([[Where to Sell Desktop Software]]).
- Best use for both: a **free companion** to a paid desktop utility ("Apply profile: Headset").

---

## Feature ideas for this type
1. **"Switch audio profile"**: list your output profiles and apply through your tray app ([[Hotkeys, Audio, Input and RGB]]).
2. **2FA code lookup**: search account names and copy a TOTP code. Security-sensitive: follow [[TOTP Authenticator Build Guide]] and [[Secure Clipboard and Auto-Clear]].
3. **Steam quick launch**: installed games from local manifests, launch with `steam://rungameid/<id>` ([[Steam Tools Build Guide]]).
4. **Clip to note**: a form page that appends text to an Obsidian daily note.
5. **Kill switch**: one command stops overlays and recorders before a competitive match.
6. **Audio output switcher** with per-device icons.
7. **Project opener**: lists git repos under a folder, opens in VS Code or a terminal.
8. **Colour picker history**: recent colours as `#RRGGBB` / RGB with copy actions ([[Colour & Palette Tools]]).
9. **Roblox place launcher**: open your experiences in Studio or the browser ([[Roblox Dev Tooling]]).
10. **Release checker**: shows the latest version and download count of each of your apps.

## Good existing examples to study
- Raycast store: **Brew**, **GitHub**, **Clipboard History** (built-in), **Spotify Player**, the **winget** extension (Windows).
- Command Palette: the built-in extensions in the PowerToys repo (`src/modules/cmdpal`), Microsoft's samples page.
- PowerToys Run community plugins list on GitHub (for ideas only).

## Worked example
**Build a small real one end to end: "Steam Launch", a Command Palette extension that lists your installed Steam games and launches one by typing a few letters.** It reads Steam's own local files (no API key, nothing sent anywhere), launches through `steam://rungameid/<appid>`, and ships through WinGet.

1. Command Palette > **Create a new extension**, `ExtensionName = SteamLaunch`, display name "Steam Launch".
2. Add `SteamLibrary.cs` (below) to read `libraryfolders.vdf` and every `appmanifest_*.acf`. A regex is enough for the few keys needed; use the full VDF parser from [[Steam Tools Build Guide]] if you grow it.
3. Replace the generated page with `GamesPage` (a `DynamicListPage`) and register it in `TopLevelCommands()`.
4. Build > Deploy, then **Reload** in the palette; type "steam" and a game name.
5. Package: Inno Setup installer (per the official guide), `wingetcreate new`, add the `windows-commandpalette-extension` tag, submit.

Not run — check before use.
```csharp
// SteamLibrary.cs
using System.Text.RegularExpressions;
using Microsoft.Win32;

internal sealed record SteamGame(string AppId, string Name, string InstallDir, long SizeBytes, DateTimeOffset LastUpdated);

internal static partial class SteamLibrary
{
    [GeneratedRegex("\"path\"\\s+\"(?<p>[^\"]+)\"")] private static partial Regex PathRx();
    [GeneratedRegex("\"(?<k>appid|name|installdir|SizeOnDisk|LastUpdated)\"\\s+\"(?<v>[^\"]*)\"")] private static partial Regex KeyRx();

    static string? SteamRoot() =>
        Registry.CurrentUser.OpenSubKey(@"Software\Valve\Steam")?.GetValue("SteamPath") as string;

    public static IReadOnlyList<SteamGame> Load()
    {
        var root = SteamRoot();
        if (root is null) return [];
        var vdf = Path.Combine(root, "steamapps", "libraryfolders.vdf");
        var libraries = File.Exists(vdf)
            ? PathRx().Matches(File.ReadAllText(vdf)).Select(m => m.Groups["p"].Value.Replace(@"\\", @"\")).ToList()
            : [root];

        var games = new List<SteamGame>();
        foreach (var lib in libraries.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            var apps = Path.Combine(lib, "steamapps");
            if (!Directory.Exists(apps)) continue;                 // unplugged external drive
            foreach (var acf in Directory.EnumerateFiles(apps, "appmanifest_*.acf"))
            {
                var kv = KeyRx().Matches(File.ReadAllText(acf))
                    .GroupBy(m => m.Groups["k"].Value).ToDictionary(g => g.Key, g => g.First().Groups["v"].Value);
                if (!kv.TryGetValue("appid", out var id) || !kv.TryGetValue("name", out var name)) continue;
                if (name.StartsWith("Steamworks Common Redistributables") || name.StartsWith("Proton")) continue;
                long.TryParse(kv.GetValueOrDefault("SizeOnDisk"), out var size);
                long.TryParse(kv.GetValueOrDefault("LastUpdated"), out var updated);
                games.Add(new SteamGame(id, name, Path.Combine(apps, "common", kv.GetValueOrDefault("installdir") ?? ""),
                                        size, DateTimeOffset.FromUnixTimeSeconds(updated)));
            }
        }
        return games.OrderBy(g => g.Name, StringComparer.OrdinalIgnoreCase).ToList();
    }
}
```

Not run — check before use.
```csharp
// Pages/GamesPage.cs
using Microsoft.CommandPalette.Extensions;
using Microsoft.CommandPalette.Extensions.Toolkit;

namespace SteamLaunch;

internal sealed partial class GamesPage : DynamicListPage
{
    private IReadOnlyList<SteamGame>? _games;      // loaded once per palette session, then cached

    public GamesPage()
    {
        Title = "Steam games";
        Name = "Open";
        PlaceholderText = "Search installed games";
        Icon = new IconInfo("\uE7FC");               // Segoe Fluent "Game" glyph
    }

    public override void UpdateSearchText(string oldSearch, string newSearch) => RaiseItemsChanged();

    public override IListItem[] GetItems()
    {
        _games ??= SteamLibrary.Load();
        if (_games.Count == 0)
            return [new ListItem(new NoOpCommand()) { Title = "No Steam games found", Subtitle = "Is Steam installed for this user?" }];

        var q = SearchText ?? "";
        return _games
            .Where(g => g.Name.Contains(q, StringComparison.OrdinalIgnoreCase))
            .Take(50)
            .Select(g => (IListItem)new ListItem(new OpenUrlCommand($"steam://rungameid/{g.AppId}") { Name = "Play" })
            {
                Title = g.Name,
                Subtitle = $"{g.SizeBytes / 1_073_741_824.0:0.#} GB · updated {g.LastUpdated:yyyy-MM-dd}",
                MoreCommands = [
                    new CommandContextItem(new OpenUrlCommand($"steam://nav/games/details/{g.AppId}") { Name = "Show in Steam library" }),
                    new CommandContextItem(new OpenUrlCommand(g.InstallDir) { Name = "Open install folder" }),
                    new CommandContextItem(new CopyTextCommand(g.AppId) { Name = "Copy App ID" }),
                ],
            })
            .ToArray();
    }
}
```
In `SteamLaunchCommandsProvider.TopLevelCommands()` return `[new CommandItem(new GamesPage()) { Title = "Steam games", Subtitle = "Launch an installed game" }]`. Property and constructor names (`PlaceholderText`, `MoreCommands`, `CommandContextItem`, whether `OpenUrlCommand` accepts a folder path) come from the docs and samples but the SDK is pre-1.0, so check IntelliSense (**unverified**). The `steam://nav/games/details/` URI form is also **unverified**; `steam://rungameid/` is well established.

Not run — check before use.
```powershell
# After building the Inno Setup installer and uploading it to a GitHub release:
wingetcreate new https://github.com/you/steamlaunch/releases/download/v0.1.0/SteamLaunch-Setup-0.1.0.exe
# In the generated .locale.en-US.yaml add:
#   Tags:
#   - windows-commandpalette-extension
winget validate .\manifests\y\YourName\SteamLaunch\0.1.0
wingetcreate submit .\manifests\y\YourName\SteamLaunch\0.1.0
```
Same idea in Raycast: a `List` of games with `Action.Open` on `steam://rungameid/...`; on macOS the library file lives under `~/Library/Application Support/Steam/steamapps/`. Ship the C# version first since it serves your Windows users.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| First paint | List shows within 100 ms using cached data (`useCachedPromise` / in-memory cache), then refreshes; `isLoading` spinner only while fetching |
| Search | Typing filters instantly; server search debounced (~250 ms) with `throttle`/`onSearchTextChange`; empty query shows recent or favourite items |
| Actions | Primary action is the obvious one (Enter), secondary on Cmd/Ctrl+Enter; every item has Copy and Open-in-browser where relevant; destructive actions use `Action.Style.Destructive` and confirm |
| States | Distinct empty view ("No matches for 'abc'"), error toast with a retry action, signed-out state with a sign-in action |
| Shortcuts | Consistent keyboard shortcuts for common actions (copy, open, refresh); no conflicts with host shortcuts |
| Settings | Required preferences prompted on first run; optional ones have defaults; secrets as `password` preferences or OAuth, never plain text |
| Speed | No work at import time; commands that call your app over a pipe time out in ~1 s with a clear message |
| Visuals | 512×512 icon for light and dark; item icons consistent (SF Symbols-like `Icon.*` in Raycast, Fluent glyphs in Command Palette) |
| Store | Meets Raycast store guidelines (MIT, Title Case, screenshots 2000×1250, CHANGELOG) or WinGet tags for Command Palette |

## What the best launcher extensions do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Search-as-you-type over a remote service with caching | Raycast GitHub, Linear, Jira extensions | Feels local even though it is an API |
| Detail pane with Markdown preview | Raycast Clipboard History, Notion | Users decide without opening the app |
| Quicklinks with arguments | Raycast Quicklinks, Alfred web searches | One-liners that save minutes daily |
| Menu-bar commands showing live state | Raycast menu-bar extensions (macOS) | Ambient info without a separate app |
| AI tools exposed to the launcher's AI | Raycast AI Extensions (`tools`) | Your extension becomes callable by natural language |
| Fallback commands ("search X for …" when nothing matches) | Raycast fallback commands, Command Palette fallback items | Capture intent even on a miss |
| Window/process management | Raycast Window Management, Kill Process, PowerToys Command Palette built-ins | System utilities are the most-installed category |
| Multiple accounts / workspaces switcher | Slack, Linear extensions | Power users have more than one account |

## Raycast: a Form with validation and a submit action
Not run — check before use.
```tsx
import { Action, ActionPanel, Form, showToast, Toast, popToRoot } from "@raycast/api";
import { useForm, FormValidation } from "@raycast/utils";

type Values = { title: string; priority: string; notes: string };

export default function CreateTask() {
  const { handleSubmit, itemProps } = useForm<Values>({
    async onSubmit(values) {
      const toast = await showToast({ style: Toast.Style.Animated, title: "Creating task" });
      try {
        await createTask(values);                       // your API or app pipe
        toast.style = Toast.Style.Success; toast.title = "Task created";
        await popToRoot();
      } catch (e) {
        toast.style = Toast.Style.Failure; toast.title = "Could not create task"; toast.message = String(e);
      }
    },
    validation: { title: FormValidation.Required, priority: FormValidation.Required },
    initialValues: { priority: "normal" },
  });
  return (
    <Form actions={<ActionPanel><Action.SubmitForm title="Create Task" onSubmit={handleSubmit} /></ActionPanel>}>
      <Form.TextField title="Title" placeholder="Fix login bug" {...itemProps.title} />
      <Form.Dropdown title="Priority" {...itemProps.priority}>
        <Form.Dropdown.Item value="low" title="Low" />
        <Form.Dropdown.Item value="normal" title="Normal" />
        <Form.Dropdown.Item value="high" title="High" />
      </Form.Dropdown>
      <Form.TextArea title="Notes" {...itemProps.notes} />
    </Form>
  );
}
declare function createTask(v: Values): Promise<void>;
```

## Raycast AI Extensions (tools)
Raycast lets an extension expose **tools** the built-in AI can call (for example "@myapp create a task for tomorrow"). Each tool is a file in `src/tools/` exporting a default async function with a typed input; the AI fills the input from the user's request. Shape from memory of 2025 docs (**unverified**; check the AI Extensions guide):

Not run — check before use.
```ts
// src/tools/create-task.ts
type Input = {
  /** Short task title, imperative, under 80 characters */
  title: string;
  /** Due date in ISO 8601 (YYYY-MM-DD), if the user gave one */
  due?: string;
};
export default async function (input: Input) {
  const task = await createTask({ title: input.title, priority: "normal", notes: input.due ? `Due ${input.due}` : "" });
  return { id: task.id, url: task.url };                 // returned data goes back to the AI
}
// Destructive tools can export a `confirmation` function so Raycast asks the user before running (from memory).
declare function createTask(v: { title: string; priority: string; notes: string }): Promise<{ id: string; url: string }>;
```
```json
// package.json excerpt
"tools": [{ "name": "create-task", "title": "Create Task", "description": "Create a task in MyApp with an optional due date" }]
```
JSDoc comments on input fields are what the model reads: write them like API docs. Keep tools small and single-purpose. The same design applies to MCP servers ([[AI Agents and MCP Servers as an App Type Build Guide]]).

## Command Palette: dynamic search page (server-side filtering)
For large or remote data, filter as the user types instead of returning everything.

Not run — check before use.
```csharp
using Microsoft.CommandPalette.Extensions;
using Microsoft.CommandPalette.Extensions.Toolkit;

internal sealed partial class IssueSearchPage : DynamicListPage
{
    private IListItem[] _items = [];
    private CancellationTokenSource? _cts;

    public IssueSearchPage()
    {
        Icon = new IconInfo("");        // Segoe Fluent search glyph
        Title = "Search issues";
        Name = "Search";
        PlaceholderText = "Type to search issues…";
    }

    public override void UpdateSearchText(string oldSearch, string newSearch)
    {
        _cts?.Cancel();
        _cts = new CancellationTokenSource();
        var ct = _cts.Token;
        IsLoading = true;
        _ = Task.Run(async () =>
        {
            await Task.Delay(250, ct);         // debounce
            var results = await IssueApi.SearchAsync(newSearch, ct);
            _items = results.Select(r => (IListItem)new ListItem(new OpenUrlCommand(r.Url))
            {
                Title = r.Title,
                Subtitle = $"{r.Key} · {r.Status}",
                MoreCommands = [new CommandContextItem(new CopyTextCommand(r.Url) { Name = "Copy link" })],
            }).ToArray();
            IsLoading = false;
            RaiseItemsChanged(_items.Length);
        }, ct);
    }

    public override IListItem[] GetItems() => _items;
}
// IssueApi: your HTTP client with a cached token; keep calls under ~1 s or show IsLoading.
```
Type and member names (`DynamicListPage`, `UpdateSearchText`, `RaiseItemsChanged`, `CommandContextItem`) are from the toolkit as remembered for SDK 0.9.x (**unverified**; the SDK is pre-1.0 and changes).

## Second worked example: "Search your SaaS" Raycast extension with OAuth PKCE (web/SaaS)
A different kind of project: the launcher front-end for a web product (an issue tracker, CRM or docs site). Users sign in once with OAuth PKCE (no client secret in the extension), then search, open and copy links.

Not run — check before use.
```tsx
// src/search-issues.tsx
import { Action, ActionPanel, Icon, List, OAuth } from "@raycast/api";
import { OAuthService, useFetch, withAccessToken, getAccessToken } from "@raycast/utils";
import { useState } from "react";

const client = new OAuth.PKCEClient({
  redirectMethod: OAuth.RedirectMethod.Web,
  providerName: "Acme",
  providerIcon: "icon.png",
  description: "Connect your Acme account",
});
const acme = new OAuthService({
  client,
  clientId: "YOUR_PUBLIC_CLIENT_ID",
  scope: "issues:read",
  authorizeUrl: "https://acme.example/oauth/authorize",
  tokenUrl: "https://acme.example/oauth/token",
});

type Issue = { id: string; key: string; title: string; status: string; url: string };

function SearchIssues() {
  const [query, setQuery] = useState("");
  const { token } = getAccessToken();
  const { data, isLoading, revalidate } = useFetch<{ items: Issue[] }>(
    `https://api.acme.example/v1/issues?q=${encodeURIComponent(query)}&limit=30`,
    { headers: { Authorization: `Bearer ${token}` }, keepPreviousData: true },
  );
  return (
    <List isLoading={isLoading} onSearchTextChange={setQuery} throttle searchBarPlaceholder="Search issues">
      <List.EmptyView icon={Icon.MagnifyingGlass} title={query ? `No issues match "${query}"` : "Type to search"} />
      {data?.items.map((i) => (
        <List.Item key={i.id} title={i.title} subtitle={i.key} accessories={[{ tag: i.status }]}
          actions={
            <ActionPanel>
              <Action.OpenInBrowser url={i.url} />
              <Action.CopyToClipboard title="Copy Link" content={i.url} shortcut={{ modifiers: ["cmd"], key: "." }} />
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={revalidate} shortcut={{ modifiers: ["cmd"], key: "r" }} />
            </ActionPanel>
          } />
      ))}
    </List>
  );
}

export default withAccessToken(acme)(SearchIssues);
```
Server side, the SaaS must support OAuth PKCE with Raycast's redirect URI (Raycast documents a proxy redirect for web redirect methods, **unverified** details) and scoped, revocable tokens ([[Auth Protocols OAuth OIDC JWT and Passkeys]]). `OAuthService`/`withAccessToken` names are from `@raycast/utils` as remembered (**unverified**). The same feature on Windows-only users: a Command Palette extension using the `DynamicListPage` above and a token from Windows Credential Manager.

## Other launchers worth knowing
| Launcher | Platform | Extension model |
|---|---|---|
| **Alfred** | macOS | Workflows: Script Filter returns JSON items (any language) |
| **Flow Launcher** | Windows | Open-source; plugins in C#, Python or JS (from memory) |
| **Ulauncher / Albert / KRunner** | Linux | Python extensions (Ulauncher), C++/Python (Albert), Plasma runners (KDE) |
| **Spotlight / Shortcuts** | macOS/iOS | App Intents expose your app's actions to Spotlight and Siri |

An Alfred Script Filter is the cheapest cross-tool pattern: a CLI that prints `{"items":[{"title":"…","arg":"…"}]}` ([[CLI Tools Build Guide]]).

## Common AI mistakes on launcher extensions
1. **Fetching on every keystroke** without throttle/debounce or cancellation.
2. **No cached first render**, so every open shows an empty list and a spinner.
3. **Using `latest` versions in `package.json`** for `@raycast/api`; pin what `npm i` installs.
4. **Plain-text token preferences** where OAuth PKCE is available.
5. **Claiming `"platforms": ["Windows", "macOS"]`** without testing Windows-specific APIs (`getSelectedText`, AppleScript-based features fail).
6. **Forgetting Build > Deploy** for Command Palette and debugging a stale package.
7. **Blocking `GetItems()`** with synchronous network calls in Command Palette.
8. **Huge, multi-purpose AI tools** with vague descriptions, so the AI calls them wrongly.
9. **Default or missing icons**, rejected in review.
10. **No empty and error states.**

---

## Pitfalls
- **Raycast:** `npm run publish` fails after someone else edits your extension on GitHub until you pull their changes. Only mention platforms that are in `platforms`. Naming follows the Apple Style Guide (nouns for extensions, `<verb> <noun>` for commands).
- **Raycast Windows:** macOS-only APIs (AppleScript, menu bar) fail; test on Windows before adding it to `platforms`.
- **Command Palette:** it doesn't notice redeploys, so always **Reload**. SDK is preview; pin versions. CLSID must be stable and identical everywhere.
- **Keep commands instant.** Launchers are judged on speed; cache results and load in the background.
- **Security:** launcher commands that copy secrets must clear the clipboard and mark it excluded from history ([[Clipboard Managers Build Guide]]).
- **AppleScript and macOS-only APIs** in extensions marked for Windows.
- **AI tools without confirmation** for destructive actions.
- **Pre-1.0 Command Palette SDK**: pin the NuGet version and re-test on each PowerToys release.
- **Token expiry**: handle 401 by re-running the OAuth flow instead of showing a raw error.

## Checklist
- [ ] Raycast: MIT licence, author, 512x512 icon, screenshots 2000x1250, CHANGELOG, lint passes
- [ ] Raycast: `platforms` honest; tested on each listed OS
- [ ] Command Palette: Deploy + Reload tested from a fresh clone
- [ ] Command Palette: WinGet manifest has the `windows-commandpalette-extension` tag
- [ ] Both: commands return in well under 200 ms (cache) and fail with a clear toast
- [ ] Cached first render; debounced search with cancellation
- [ ] Empty, error and signed-out states
- [ ] OAuth PKCE (or `password` preferences) for credentials
- [ ] AI tools (if any) have precise JSDoc input docs and confirmations for destructive actions

## Quick reference
| Task | How |
|---|---|
| Raycast dev | `npm run dev` |
| Raycast publish | `npm run publish` |
| Open Command Palette | Win+Alt+Space (default) |
| New CmdPal extension | Command Palette > "Create a new extension" |
| Update CmdPal ext | Visual Studio Build > Deploy, then "Reload" in the palette |
| SDK package | `Microsoft.CommandPalette.Extensions` (0.9.260303001 as of 2026-03-03) |

## FAQ
**Raycast or Command Palette first?**
For a Windows C# developer, Command Palette: your .NET code and Windows APIs work directly and WinGet distribution is free. Add a Raycast front end when Mac users or web-API features matter.

**Does publishing cost anything?**
Raycast Store: free, via a PR, MIT licence required. WinGet: free PR to `microsoft/winget-pkgs`. Microsoft Store: individual Partner Center registration free since 2025 (**unverified**), company accounts have a fee.

**Can I charge for a Raycast extension?**
The extension code must be MIT open source, so sell the service or desktop app behind it. Whether in-extension paywalls are allowed was not confirmed (**unverified**); read Raycast's guidelines first.

**Why does my Command Palette change not show up?**
Build alone does not update the package. Use Build > Deploy, then run Reload in the palette.

**Will SDK updates break my extension?**
Possibly: the Command Palette SDK is 0.9.x and pre-1.0. Pin the NuGet version, read PowerToys release notes, and rebuild after major PowerToys updates.

**How fast must commands be?**
Results should appear in well under 200 ms. Cache expensive lists (like the Steam library above) and refresh in the background.

**Do launchers need special permissions?**
No for Command Palette (it is your own COM server running as the user). Raycast on macOS may ask for Accessibility for some APIs like `getSelectedText`.

**Can an extension talk to my running tray app?**
Yes: a named pipe (as in example 2) is the simplest. Keep the protocol small and versioned ([[IPC and Background Workers]]).
**Can my Raycast extension be used by Raycast AI?**
Yes, by declaring `tools` in `package.json` and implementing them in `src/tools/`. Describe inputs precisely; the AI relies on those descriptions.

**What about Alfred and Flow Launcher users?**
Ship a CLI that prints launcher-friendly JSON and a thin workflow/plugin for each launcher; the engine stays in one place.

**How do I authenticate users of my SaaS inside Raycast?**
OAuth PKCE through Raycast's `OAuth.PKCEClient` and `@raycast/utils` helpers, with a public client ID and scoped tokens.

---

## Unverified / changes fast
- Raycast Windows developer tooling status after 2.0; Windows-only extension publishing; paywalls in store extensions.
- Command Palette SDK APIs (`RaiseItemsChanged` signature, `ShowToast` overloads); whether a newer SDK than 0.9.260303001 shipped after 2026-03.
- Microsoft Store individual developer registration fee.
- PowerToys Run plugin interface details.
- Raycast AI Extensions `tools` file layout and `confirmation` export; `OAuthService`/`withAccessToken` helper names.
- Command Palette toolkit member names for dynamic pages; Flow Launcher plugin languages.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — PowerToys and launcher-style repos to study.
- [[Reference Repos - Windows Desktop Apps]] — Windows utilities with good keyboard-first UX.
- [[Productivity and Launcher Teardowns]] — what makes launchers feel fast.
- [[Template - .NET Solution Conventions]] — project layout for the shared engine behind the extension.
- PowerToys Command Palette docs: https://learn.microsoft.com/windows/powertoys/command-palette/overview
- Raycast developer docs: https://developers.raycast.com/
- Raycast extensions repo: https://github.com/raycast/extensions

## Sources
- https://developers.raycast.com/basics/publish-an-extension — publish flow (checked 2026-11).
- https://developers.raycast.com/basics/prepare-an-extension-for-store — store requirements.
- https://manual.raycast.com/windows/extension-store — curated Windows store, `platforms` field (checked 2026-11).
- https://www.raycast.com/changelog/windows/2 — Raycast for Windows 2.0, out of beta, 2026-08-25.
- https://raycast.com/changelog/windows — Windows changelog (v2.12, 2026-11-13).
- https://cmd-k.hackclub.com/guide/windows — community guide (Windows-only publishing claim).
- https://learn.microsoft.com/en-us/windows/powertoys/command-palette/creating-an-extension — create, Deploy, Reload.
- https://learn.microsoft.com/en-us/windows/powertoys/command-palette/adding-commands — commands and pages.
- https://learn.microsoft.com/en-in/windows/powertoys/command-palette/publish-extension-winget — WinGet tag requirement.
- https://learn.microsoft.com/en-in/windows/powertoys/command-palette/publish-extension-store — Store route.
- https://www.nuget.org/packages/microsoft.commandpalette.extensions — SDK 0.9.260303001 (2026-03-03).
- https://devblogs.microsoft.com/commandline/powertoys-0-97-is-here-a-big-command-palette-update-and-a-new-mouse-utility/ — 0.97 (2026-01-20) SDK packaging fixes.
- https://devblogs.microsoft.com/commandline/powertoys-0-100-is-here-new-shortcut-guide-command-palette-improvements-and-much-more/ — 0.100 (2026-06-09).
- https://www.mintlify.com/microsoft/powertoys/dev/command-palette-extensions — third-party mirror: preview status.
- https://developers.raycast.com/ai/create-an-ai-extension — Raycast AI Extensions and tools (from memory, not re-fetched 2026-12-01).
- https://developers.raycast.com/utils-reference/oauth — OAuth utilities (from memory).
- https://developers.raycast.com/basics/prepare-an-extension-for-store — store guidelines (from memory).
- https://learn.microsoft.com/windows/powertoys/command-palette/extensibility-overview — Command Palette extensibility (from memory).

## Related
- [[AI Agents and MCP Servers as an App Type Build Guide]] — exposing the same commands to AI hosts as an MCP server
- [[Productivity and Launcher Teardowns]] — what good launchers do
- [[IPC and Background Workers]] — the named pipe to your tray app
- [[Tray Utilities and Background Helpers Build Guide]] · [[VS Code and Obsidian Plugins Build Guide]]
- [[TOTP Authenticator Build Guide]] · [[Clipboard Managers Build Guide]]
- [[App Types Playbook MOC]]

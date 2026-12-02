---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, tabs, multi-window, docking, layout, session-restore, wpf, winui3, avalonia, electron, tauri]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Choosing between single-window, tabbed, multi-window and docking-pane layouts for a desktop app, and building them well in 2026: a workspace model separate from windows, tab behaviour rules (MRU switching, reopen closed, dirty marks, overflow, tear-out), WinUI 3 TabView tear-out, WPF AvalonDock 5.1, Avalonia Dock 12.2, Electron WebContentsView tabs, Tauri multi-window, layout and session restore, per-tab memory and accessibility."
use-when: ["deciding whether an app needs tabs, multiple windows or dockable panels", "building a tab strip with drag reorder, close, reopen and tear-out into a new window", "adding dockable/floating tool panes like an IDE or editor", "saving and restoring open documents, tabs and layout between sessions", "managing app lifetime and shared state across several windows", "keeping memory under control when many tabs are open"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, avalondock, dock-avalonia, electron, tauri, typescript]
level: intermediate
verified: 2026-12-01
---

# Tabs, Multiple Windows and Docking Layouts in Desktop Apps

> [!summary] TL;DR
> - **Pick the simplest layout that fits:** single window for utilities and settings-style apps; **tabs** when users work on several documents of the same kind (editors, terminals, browsers, database clients); **multiple windows** when users compare things side by side across monitors; **docking panes** only for tool-heavy apps (IDEs, level editors, trading/monitoring dashboards). Docking adds weeks of work and a "reset layout" support burden.
> - **Model the workspace, not the controls:** a `Workspace` holds documents, windows, tab groups and pane layout as plain data. Windows and tab strips render it. This makes tear-out, session restore, "move tab to new window" and tests straightforward.
> - **Tabs users expect in 2026:** Ctrl+Tab / Ctrl+Shift+Tab, Ctrl+1..9, Ctrl+W (and middle-click) to close, **Ctrl+Shift+T to reopen**, a dirty dot, close-confirmation for unsaved tabs, drag to reorder, overflow handling, context menu (Close others / to the right, Copy path, Reveal in Explorer), and tear-out to a new window where the framework supports it.
> - **Framework support:** WinUI 3 `TabView` has built-in tear-out (`CanTearOutTabs`, `TabTearOutWindowRequested`, `TabTearOutRequested`; added in the Windows App SDK 1.6 timeframe). WPF has no tear-out tabs or docking built in: use **Dirkster.AvalonDock 5.1.0** (2026-11-26) for docking. Avalonia: **Dock.Avalonia 12.2.0** (MIT, 2026-11-23). Electron: one `BaseWindow` with several **`WebContentsView`**s (BrowserView is deprecated). Tauri 2: multiple windows are stable; multiple webviews in one window are behind the `unstable` feature (**verify**).
> - **Restore sessions safely:** save the layout as versioned JSON next to recovery data, restore lazily (create tab headers immediately, load content when a tab is first shown), and fall back to a default layout if the saved one is invalid or references missing files.
> - **Memory scales with open tabs:** unload heavy content in background tabs (WebView2 instances, large images, video), and cap "recently closed" history.

## Use this note when
- A single-document app is growing into "users want several files open".
- You are building an editor, viewer, database or API client, terminal, log viewer, level editor or dashboard with side panels.
- Users ask for "drag the tab out to my second monitor" or "remember my layout".
- **Read instead:**
  - Window placement, DPI, multi-monitor and bring-to-front → [[Window Management for Desktop Apps]].
  - Document open/save/dirty tracking and recovery → [[Document Files - Open, Save, Recent Files and Autosave]].
  - Shortcuts and menus for tab commands → [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]].
  - Navigation patterns (sidebars, master-detail) → [[Navigation and Information Architecture]] and [[App Layout Patterns - Dashboards, Settings and Tray Popups]].
  - Large lists inside tabs → [[Large Lists, Virtualisation and Data Grids in Desktop Apps]].
  - Multi-process architectures (process per window/tab) → [[Multi-Process Desktop Architecture]].

## Decision guide

| App | Layout | Why |
|---|---|---|
| Tray utility, small tool, settings app | Single window (maybe with a sidebar) | Nothing to juggle |
| Notes, Markdown editor, text editor | Tabs in one window; optional "open in new window" | Many small documents, quick switching |
| Image/diagram editor | Tabs + a few fixed panels (layers, properties) with collapse | Tools matter, but full docking is optional |
| IDE, level editor, audio workstation, trading/monitoring console | Docking panes + document tabs + floating windows | Users arrange tools per task and monitor setup |
| Database / API client, SSH/terminal | Tabs, split panes inside a tab | Parallel sessions |
| Media library, email, chat | Single main window + detached "pop-out" windows for items | Main list stays put; items open separately |
| Comparison tools | Two panes side by side or two windows | Explicit comparison |

If unsure: start with tabs + a collapsible sidebar. Add docking only when users ask to rearrange tools.

## The workspace model

```mermaid
classDiagram
    class Workspace { +List~WindowState~ Windows; +List~ClosedTab~ RecentlyClosed; +int Version }
    class WindowState { +Guid Id; +WindowPlacement Placement; +List~TabGroup~ Groups; +string? DockLayoutJson }
    class TabGroup { +Guid Id; +List~TabState~ Tabs; +Guid? ActiveTabId; +List~Guid~ Mru }
    class TabState { +Guid Id; +string Kind; +string? DocumentPath; +bool Pinned; +string? ViewStateJson }
    Workspace --> WindowState
    WindowState --> TabGroup
    TabGroup --> TabState
```

- **`TabState.Kind`** identifies the view type ("markdown", "settings", "query"); a factory maps kinds to view models.
- **`ViewStateJson`** holds scroll position, selection, zoom: whatever makes reopening feel seamless.
- **MRU list** per group drives Ctrl+Tab order and which tab activates after closing the current one.
- Documents are shared: two tabs (or windows) can show the same document; the document object is owned by a `DocumentService`, not by the tab.

Not run — check before use. .NET 10.

```csharp
// Workspace/WorkspaceModel.cs
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record WindowPlacementData(int Left, int Top, int Width, int Height, bool Maximized, string? MonitorDeviceName);

public sealed class TabState
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Kind { get; init; }
    public string? DocumentPath { get; set; }
    public bool Pinned { get; set; }
    public string? ViewStateJson { get; set; }
}

public sealed class TabGroup
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public List<TabState> Tabs { get; } = [];
    public Guid? ActiveTabId { get; set; }
    public List<Guid> Mru { get; } = [];   // most recent first

    public void Activate(Guid tabId)
    {
        ActiveTabId = tabId;
        Mru.Remove(tabId);
        Mru.Insert(0, tabId);
    }

    public Guid? NextAfterClose(Guid closing) =>
        Mru.FirstOrDefault(id => id != closing && Tabs.Any(t => t.Id == id)) is var g && g != Guid.Empty ? g : null;
}

public sealed class WindowState
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public WindowPlacementData? Placement { get; set; }
    public List<TabGroup> Groups { get; } = [new TabGroup()];
    public string? DockLayoutXml { get; set; }    // e.g. AvalonDock serialised layout
}

public sealed record ClosedTab(TabState Tab, Guid WindowId, int Index, DateTimeOffset ClosedAt);

public sealed class Workspace
{
    public const int CurrentVersion = 2;
    public int Version { get; set; } = CurrentVersion;
    public List<WindowState> Windows { get; } = [];
    public List<ClosedTab> RecentlyClosed { get; } = [];   // cap at ~25

    public event Action? Changed;
    public void NotifyChanged() => Changed?.Invoke();

    public (TabState tab, TabGroup group, WindowState window)? Find(Guid tabId)
    {
        foreach (var w in Windows)
            foreach (var g in w.Groups)
                if (g.Tabs.FirstOrDefault(t => t.Id == tabId) is { } t) return (t, g, w);
        return null;
    }

    public void MoveTab(Guid tabId, TabGroup target, int index)
    {
        if (Find(tabId) is not var (tab, source, _)) return;
        source.Tabs.Remove(tab);
        source.Mru.Remove(tab.Id);
        target.Tabs.Insert(Math.Clamp(index, 0, target.Tabs.Count), tab);
        target.Activate(tab.Id);
        NotifyChanged();
    }

    public void CloseTab(Guid tabId)
    {
        if (Find(tabId) is not var (tab, group, window)) return;
        var index = group.Tabs.IndexOf(tab);
        var next = group.NextAfterClose(tabId);
        group.Tabs.Remove(tab);
        group.Mru.Remove(tabId);
        group.ActiveTabId = next;
        RecentlyClosed.Insert(0, new ClosedTab(tab, window.Id, index, DateTimeOffset.UtcNow));
        if (RecentlyClosed.Count > 25) RecentlyClosed.RemoveAt(RecentlyClosed.Count - 1);
        NotifyChanged();
    }

    public TabState? ReopenLastClosed()
    {
        if (RecentlyClosed.Count == 0) return null;
        var c = RecentlyClosed[0];
        RecentlyClosed.RemoveAt(0);
        var window = Windows.FirstOrDefault(w => w.Id == c.WindowId) ?? Windows.First();
        var group = window.Groups[0];
        group.Tabs.Insert(Math.Min(c.Index, group.Tabs.Count), c.Tab);
        group.Activate(c.Tab.Id);
        NotifyChanged();
        return c.Tab;
    }
}

// Workspace/WorkspaceStore.cs: versioned, atomic, tolerant
public sealed class WorkspaceStore(string path)
{
    static readonly JsonSerializerOptions Json = new() { WriteIndented = true, DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull };

    public Workspace LoadOrDefault()
    {
        try
        {
            if (!File.Exists(path)) return Default();
            var ws = JsonSerializer.Deserialize<Workspace>(File.ReadAllText(path), Json);
            if (ws is null || ws.Version > Workspace.CurrentVersion) return Default(); // from a newer app version
            Migrate(ws);
            // drop tabs whose files vanished, but keep untitled/non-file tabs
            foreach (var g in ws.Windows.SelectMany(w => w.Groups))
                g.Tabs.RemoveAll(t => t.DocumentPath is not null && !File.Exists(t.DocumentPath));
            return ws.Windows.Count == 0 ? Default() : ws;
        }
        catch (Exception) { return Default(); }   // log and back up the bad file
    }

    public void Save(Workspace ws)
    {
        var tmp = path + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(ws, Json));
        File.Move(tmp, path, overwrite: true);     // atomic enough for a layout file; see the document-files note
    }

    static void Migrate(Workspace ws) { /* v1 -> v2 changes */ ws.Version = Workspace.CurrentVersion; }
    static Workspace Default() { var w = new Workspace(); w.Windows.Add(new WindowState()); return w; }
}
```

Note: `System.Text.Json` needs settable properties or constructors for the collections above to round-trip; adjust (for example `public List<TabState> Tabs { get; init; } = [];`) when you implement it.

Save the workspace on a debounce (2–5 s after changes) and on exit; store it in `%LOCALAPPDATA%\App\workspace.json` ([[Windows Paths Registry and Protocol Handlers Reference]]).

## Tab behaviour specification

| Behaviour | Rule |
|---|---|
| Open | New tab opens to the right of the current one (browsers) or at the end (editors): pick one and be consistent |
| Preview tabs (optional) | Single-click in a file list opens a temporary italic tab that is replaced by the next preview; editing or double-click pins it (VS Code pattern) |
| Switch | Ctrl+Tab / Ctrl+Shift+Tab: MRU order with a switcher popup while Ctrl is held (editors) or left-to-right order (browsers); Ctrl+PgDn/PgUp always positional; Ctrl+1..8 = nth tab, Ctrl+9 = last |
| Close | Ctrl+W, Ctrl+F4, middle-click, × button (visible on hover and on the active tab; always visible for touch) |
| Close unsaved | Save / Don't Save / Cancel ([[Document Files - Open, Save, Recent Files and Autosave]]); "Close all" lists every unsaved document once |
| Reopen | Ctrl+Shift+T reopens the last closed tab with its view state |
| Dirty | A dot replacing the × until hover, plus `*` or "Edited" in the accessible name |
| Pin | Pinned tabs on the left, icon only, not closed by "Close others" |
| Overflow | Scroll arrows plus a dropdown listing all tabs, or shrink to a minimum width (~100 px) then scroll; never wrap into multiple rows unless it's a deliberate design |
| Titles | File name; disambiguate duplicates with the parent folder (`index.md — docs` vs `index.md — blog`); full path in tooltip |
| Context menu | Close, Close others, Close to the right, Close saved, Pin, Copy path, Reveal in Explorer/Finder, Move to new window |
| Drag | Reorder within strip; drop into another window's strip; drop outside to tear out; Esc cancels |
| Last tab closed | Editors: show an empty state ("Open a file" + recent files), don't close the window; browsers: close the window |
| New-tab button | `+` at the end of the strip; Ctrl+T |

## WinUI 3: TabView with tear-out

`TabView` (Windows App SDK 2.x) supports reordering, close buttons, an add button, keyboard shortcuts and **tear-out**: set `CanTearOutTabs="True"`, handle `TabTearOutWindowRequested` (create the new window and give its `AppWindow.Id` back) and `TabTearOutRequested` (move the tab items into it). Merging torn-out tabs back into another window uses `ExternalTornOutTabsDropping` / `ExternalTornOutTabsDropped` (**verify** event names and flow in the current "Tab view → Tab tear-out" doc). The feature appeared in the Windows App SDK 1.6 experimental channel with a known DPI-scaling pointer issue at the time; test on 125–200% displays.

Not run — check before use.

```xml
<!-- DocumentWindow.xaml -->
<TabView x:Name="Tabs"
         TabItemsSource="{x:Bind Vm.Tabs, Mode=OneWay}"
         SelectedItem="{x:Bind Vm.SelectedTab, Mode=TwoWay}"
         AddTabButtonClick="Tabs_AddTabButtonClick"
         TabCloseRequested="Tabs_TabCloseRequested"
         CanReorderTabs="True"
         CanDragTabs="True"
         CanTearOutTabs="True"
         TabTearOutWindowRequested="Tabs_TabTearOutWindowRequested"
         TabTearOutRequested="Tabs_TabTearOutRequested"
         ExternalTornOutTabsDropping="Tabs_ExternalTornOutTabsDropping"
         ExternalTornOutTabsDropped="Tabs_ExternalTornOutTabsDropped">
  <TabView.TabItemTemplate>
    <DataTemplate x:DataType="vm:TabViewModel">
      <TabViewItem Header="{x:Bind Title, Mode=OneWay}"
                   IconSource="{x:Bind Icon}"
                   IsClosable="{x:Bind IsClosable, Mode=OneWay}"
                   ToolTipService.ToolTip="{x:Bind FullPath, Mode=OneWay}"
                   AutomationProperties.Name="{x:Bind AccessibleName, Mode=OneWay}">
        <ContentControl Content="{x:Bind Content, Mode=OneWay}" />
      </TabViewItem>
    </DataTemplate>
  </TabView.TabItemTemplate>
  <TabView.KeyboardAccelerators>
    <KeyboardAccelerator Key="T" Modifiers="Control" Invoked="NewTab_Invoked"/>
    <KeyboardAccelerator Key="W" Modifiers="Control" Invoked="CloseTab_Invoked"/>
    <KeyboardAccelerator Key="T" Modifiers="Control,Shift" Invoked="ReopenTab_Invoked"/>
  </TabView.KeyboardAccelerators>
</TabView>
```

```csharp
// DocumentWindow.xaml.cs (excerpt)
private DocumentWindow? _pendingTearOutWindow;

private void Tabs_TabTearOutWindowRequested(TabView sender, TabViewTabTearOutWindowRequestedEventArgs args)
{
    // create (but don't show) the destination window; TabView moves it with the pointer
    _pendingTearOutWindow = new DocumentWindow(_services, new WindowState());
    args.NewWindowId = _pendingTearOutWindow.AppWindow.Id;
}

private void Tabs_TabTearOutRequested(TabView sender, TabViewTabTearOutRequestedEventArgs args)
{
    if (_pendingTearOutWindow is null) return;
    foreach (var item in args.Items.Cast<TabViewModel>().ToList())
    {
        Vm.Tabs.Remove(item);                         // view model collections, not UI elements
        _pendingTearOutWindow.Vm.Tabs.Add(item);
        _workspace.MoveTab(item.Id, _pendingTearOutWindow.Vm.Group, int.MaxValue);
    }
    _pendingTearOutWindow.Activate();
    _pendingTearOutWindow = null;
    if (Vm.Tabs.Count == 0) Close();                  // dragging the only tab out moves the window instead in some designs
}

private void Tabs_ExternalTornOutTabsDropping(TabView sender, TabViewExternalTornOutTabsDroppingEventArgs args)
    => args.AllowDrop = true;

private void Tabs_ExternalTornOutTabsDropped(TabView sender, TabViewExternalTornOutTabsDroppedEventArgs args)
{
    var index = Math.Min(args.DropIndex, Vm.Tabs.Count);
    foreach (var item in args.Items.Cast<TabViewModel>().ToList())
    {
        // find the window that currently owns this tab via your own registry of open windows
        var source = DocumentWindow.OwnerOf(item.Id);
        source?.Vm.Tabs.Remove(item);
        Vm.Tabs.Insert(index++, item);
        _workspace.MoveTab(item.Id, Vm.Group, index - 1);
        if (source is not null && source.Vm.Tabs.Count == 0) source.Close();
    }
}
```

The drop handler above is a sketch: keep a static registry of open `DocumentWindow`s keyed by window ID so you can find and update the source window. **Bind tabs to view models**, not to `TabViewItem`s you create in code; moving view models between windows is safe, moving UI elements between XAML roots is not.

Title bar integration: put the `TabView` in a custom title bar (`ExtendsContentIntoTitleBar`, `SetTitleBar` with drag regions) like Windows Terminal. See [[Modern Windows Look and Fluent Design]] and [[Window Management for Desktop Apps]] for drag regions and snap layouts.

## WPF: tabs and docking with AvalonDock

WPF's `TabControl` has no close buttons, drag reorder, overflow dropdown or tear-out. Options:

| Need | Option |
|---|---|
| Simple tabs with close buttons | Style `TabControl` with a close button in the header template; WPF-UI provides a styled `TabControl` (**verify** WPF-UI 4.3 tab features) |
| Reorder by drag | Attached drag behaviour on `TabItem`s (move items in the bound collection) |
| Tear-out and docking | **Dirkster.AvalonDock** 5.1.0 (2026-11-26; MS-PL licence per the project: **verify**) |
| Old "Dragablz" library | Last NuGet release 2022-09; treat as unmaintained |

AvalonDock gives document tabs, tool panes (anchorable to sides, auto-hide, floating windows), layout serialisation and themes (VS2013, Metro, and community themes).

Not run — check before use.

```xml
<!-- MainWindow.xaml -->
<Window ... xmlns:ad="https://github.com/Dirkster99/AvalonDock">
  <ad:DockingManager x:Name="Dock"
                     DocumentsSource="{Binding Documents}"
                     AnchorablesSource="{Binding Tools}"
                     ActiveContent="{Binding ActiveItem, Mode=TwoWay}"
                     DocumentClosing="Dock_DocumentClosing">
    <ad:DockingManager.Theme><ad:Vs2013DarkTheme/></ad:DockingManager.Theme>
    <ad:DockingManager.LayoutItemContainerStyleSelector>
      <local:PaneStyleSelector>
        <local:PaneStyleSelector.DocumentStyle>
          <Style TargetType="{x:Type ad:LayoutItem}">
            <Setter Property="Title" Value="{Binding Model.Title}"/>
            <Setter Property="ToolTip" Value="{Binding Model.FullPath}"/>
            <Setter Property="ContentId" Value="{Binding Model.ContentId}"/>
            <Setter Property="CloseCommand" Value="{Binding Model.CloseCommand}"/>
          </Style>
        </local:PaneStyleSelector.DocumentStyle>
        <local:PaneStyleSelector.ToolStyle>
          <Style TargetType="{x:Type ad:LayoutAnchorableItem}">
            <Setter Property="Title" Value="{Binding Model.Title}"/>
            <Setter Property="ContentId" Value="{Binding Model.ContentId}"/>
            <Setter Property="Visibility" Value="{Binding Model.IsVisible, Mode=TwoWay, Converter={StaticResource BoolToVis}}"/>
          </Style>
        </local:PaneStyleSelector.ToolStyle>
      </local:PaneStyleSelector>
    </ad:DockingManager.LayoutItemContainerStyleSelector>
  </ad:DockingManager>
</Window>
```

```csharp
// Save and restore the dock layout (ContentId links layout entries to your view models)
using AvalonDock.Layout.Serialization;

public void SaveLayout(string path)
{
    var serializer = new XmlLayoutSerializer(Dock);
    using var writer = new StreamWriter(path);
    serializer.Serialize(writer);
}

public void RestoreLayout(string path)
{
    if (!File.Exists(path)) return;
    var serializer = new XmlLayoutSerializer(Dock);
    serializer.LayoutSerializationCallback += (_, e) =>
    {
        // map saved ContentId back to a live view model; cancel unknown or missing ones
        e.Content = _vm.ResolveContent(e.Model.ContentId);
        if (e.Content is null) e.Cancel = true;
    };
    try { using var reader = new StreamReader(path); serializer.Deserialize(reader); }
    catch (Exception) { /* log; keep the default layout; offer Window > Reset Layout */ }
}
```

- Store the layout per app version, and keep a **Window → Reset layout** command; corrupted or confusing layouts are the top docking support issue.
- Floating panes are separate windows: handle per-monitor DPI and off-screen restore ([[Window Management for Desktop Apps]]).
- Give every pane a stable `ContentId` (`"tool:properties"`, `"doc:<path-hash>"`).

## Avalonia 12: Dock

`Dock.Avalonia` 12.2.0 (MIT, 2026-11-23) by Wiesław Šoltés provides an MVVM-friendly docking model (documents, tools, proportional splits, floating windows, serialisation) with a factory that builds the layout from view models. Use its samples as the starting point; API names shift between majors, so pin the version. For simple tabs, Avalonia's `TabControl` plus a close-button template is enough.

## Multiple windows

### Rules that keep multi-window apps sane

| Rule | Detail |
|---|---|
| One process, many windows | Use single-instance hand-off so double-clicking a file opens a tab/window in the running app ([[Tray Startup Single Instance and Hotkeys]]) |
| Shared services, per-window view models | Document service, settings, workspace are singletons; each window gets its own shell view model (DI scope per window) |
| UI threads | WPF and WinUI 3 windows normally share one UI thread; don't block it. WPF *can* run windows on separate threads, but cross-window data binding then needs dispatching everywhere: avoid unless isolating a heavy window |
| App lifetime | Decide: "close last window = exit" (editors, browsers) or "keep running in tray" (utilities). WPF `ShutdownMode=OnLastWindowClose`; WinUI 3 exits when the last window closes unless you keep one |
| Window menu | List open windows (macOS Window menu; on Windows a "Window" menu or Alt+Tab is enough) |
| New window commands | Ctrl+Shift+N (new window), "Move tab to new window", "Open in new window" in context menus |
| Placement | New windows cascade 30 px from the current one, on the same monitor, within the work area |
| Ownership | Tool windows (find dialog, palettes) are owned by the document window so they minimise with it |
| Focus and activation | Opening from a link or file activates the target window (`SetForegroundWindow` rules apply: see the window note) |
| Close semantics | Closing a window with unsaved documents prompts once for that window's documents |

### Per-window DI scope (Generic Host)

Not run — check before use.

```csharp
public sealed class WindowFactory(IServiceProvider root, Workspace workspace)
{
    private readonly List<(DocumentWindow Window, IServiceScope Scope)> _open = [];

    public DocumentWindow Create(WindowState state)
    {
        var scope = root.CreateScope();
        var vm = ActivatorUtilities.CreateInstance<ShellViewModel>(scope.ServiceProvider, state);
        var window = new DocumentWindow(vm);
        window.Closed += (_, _) =>
        {
            workspace.Windows.Remove(state);
            workspace.NotifyChanged();
            scope.Dispose();
            _open.RemoveAll(x => x.Window == window);
        };
        if (!workspace.Windows.Contains(state)) workspace.Windows.Add(state);
        _open.Add((window, scope));
        return window;
    }

    public IReadOnlyList<DocumentWindow> OpenWindows => _open.Select(x => x.Window).ToList();
}
```

See [[MVVM and Dependency Injection]] and [[Composition Roots and Dependency Injection Design]].

## Electron 45: tabs with WebContentsView

`BrowserView` is deprecated; use `BaseWindow` (or `BrowserWindow`) with `WebContentsView` children. A common structure: one view for the tab strip/chrome (your UI) and one `WebContentsView` per tab, with only the active one attached (or visible).

Not run — check before use.

```ts
// main/tabs.ts
import { BaseWindow, WebContentsView } from 'electron';
import { join } from 'node:path';

type Tab = { id: string; view: WebContentsView; url: string };

export class TabbedWindow {
  readonly win = new BaseWindow({ width: 1200, height: 800, title: 'Docs Viewer' });
  private chrome = new WebContentsView({ webPreferences: { preload: join(__dirname, 'chrome-preload.js'), contextIsolation: true, sandbox: true } });
  private tabs: Tab[] = [];
  private active?: Tab;
  private readonly chromeHeight = 40;

  constructor() {
    this.win.contentView.addChildView(this.chrome);
    this.chrome.webContents.loadFile(join(__dirname, 'chrome.html'));
    this.win.on('resize', () => this.layout());
    this.layout();
  }

  open(url: string) {
    const view = new WebContentsView({ webPreferences: { contextIsolation: true, sandbox: true } });
    view.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); // route new windows through your own logic
    view.webContents.loadURL(url);
    const tab = { id: crypto.randomUUID(), view, url };
    this.tabs.push(tab);
    this.activate(tab.id);
    return tab.id;
  }

  activate(id: string) {
    const tab = this.tabs.find(t => t.id === id);
    if (!tab) return;
    if (this.active) this.win.contentView.removeChildView(this.active.view);
    this.win.contentView.addChildView(tab.view);
    this.active = tab;
    this.layout();
    this.pushState();
  }

  close(id: string) {
    const i = this.tabs.findIndex(t => t.id === id);
    if (i < 0) return;
    const [tab] = this.tabs.splice(i, 1);
    if (this.active === tab) {
      this.win.contentView.removeChildView(tab.view);
      this.active = undefined;
      const next = this.tabs[i] ?? this.tabs[i - 1];
      if (next) this.activate(next.id);
    }
    tab.view.webContents.close(); // free the renderer process
    this.pushState();
  }

  private layout() {
    const { width, height } = this.win.getContentBounds();
    this.chrome.setBounds({ x: 0, y: 0, width, height: this.chromeHeight });
    this.active?.view.setBounds({ x: 0, y: this.chromeHeight, width, height: height - this.chromeHeight });
  }

  private pushState() {
    this.chrome.webContents.send('tabs:state', {
      activeId: this.active?.id,
      tabs: this.tabs.map(t => ({ id: t.id, title: t.view.webContents.getTitle() || t.url })),
    });
  }
}
```

Each `WebContentsView` is a renderer process: memory adds up quickly. Discard background tabs after a period (keep URL and scroll position, recreate on activation) the way browsers do. For tabs that are just parts of your own UI (not separate web pages), render them in a single renderer with your UI framework instead; you don't need a `WebContentsView` per tab.

## Tauri 2

- **Multiple windows:** `WebviewWindow` (JS) or `WebviewWindowBuilder` (Rust) with unique labels; give each window only the capabilities it needs (capabilities are matched by window label).
- **Tabs:** render tabs in your frontend framework within one webview (the normal approach).
- **Multiple webviews in one window** (`Window::add_child`): behind the `unstable` Cargo feature in Tauri 2 (**verify** for 2.12); avoid for production unless you need isolated web content per tab.
- **Tear-out:** not built in; implement as "drag tab outside the strip → create a new window at the pointer and move the tab's state" with your own drag logic, or offer "Move to new window" in the context menu (simpler and accessible).
- **Window state:** `tauri-plugin-window-state` saves and restores size/position per window label.

## Session restore

| Step | Detail |
|---|---|
| What to save | Windows (placement, monitor), tab groups, tab order, active tab, MRU, view state per tab, dock layout, recently closed (optional) |
| When | Debounced on change and on clean exit; recovery data for unsaved content is separate ([[Document Files - Open, Save, Recent Files and Autosave]]) |
| Startup | Show windows with tab headers immediately; load the active tab's content first; others on first activation |
| Missing files | Drop the tab, or keep it with a "File not found: Locate… / Close" state (editors often keep it) |
| Different monitors | Clamp placement to visible work areas ([[Window Management for Desktop Apps]]) |
| Opt-out | Setting "Restore previous session on start" (default on for editors, off for privacy-sensitive apps) |
| Privacy | Session files can reveal what users worked on; keep in LocalAppData, exclude from logs and diagnostics bundles unless the user agrees |

## Performance with many tabs

| Problem | Fix |
|---|---|
| Start-up slow with 40 restored tabs | Lazy content creation; restore view state on activation |
| Memory grows with each tab | Unload heavy visuals of tabs not shown for N minutes (keep model, rebuild view); share one WebView2 environment; dispose WebView2 controls of closed tabs |
| Switching tabs is slow | Keep the 2–3 most recent tabs' views alive; cache rendered previews |
| Layout thrash in WPF `TabControl` (rebuilds content on each switch) | Use a "keep alive" tab template (a panel that holds all realised contents and toggles visibility) for the few heaviest tabs |
| Electron renderer count | Discard background `WebContentsView`s; cap concurrently live tabs |

Measure with the performance tools in [[Performance and Startup Time for Desktop Apps]].

## Accessibility

- Tab strips expose a **tab list** with selected state; WinUI `TabView` does this; custom WPF strips need `TabControl` semantics or proper automation peers.
- Accessible names include state: "notes.md, edited, tab 3 of 7".
- **F6 / Shift+F6** moves focus between major regions (sidebar, tab strip, editor, panels); **Ctrl+F6** cycles document windows/panes in docking apps.
- Every drag action (reorder, tear-out, dock) has a keyboard/menu alternative: "Move tab left/right", "Move to new window", "Dock to left/right/bottom".
- Floating panes and torn-out windows must be reachable by Alt+Tab and listed in the Window menu.
- See [[Accessibility for Desktop Apps]].

## Testing

| Test | How |
|---|---|
| Workspace logic | Unit tests: move/close/reopen tabs, MRU order, next-tab-after-close, migrations of old workspace JSON |
| Layout restore | Fixture layouts (valid, from older version, corrupted, referencing missing files) → app starts with a sensible layout |
| Tear-out and merge | Manual on 100%, 150% and 200% scaling, across two monitors with different DPI |
| Unsaved changes | Close window with 3 dirty tabs in two groups: one prompt listing all; Cancel keeps everything |
| Memory | Open 50 tabs, cycle through, check memory returns after closing them |
| Keyboard-only | All tab and pane operations without a mouse |
| UI automation | FlaUI tests for Ctrl+T / Ctrl+W / Ctrl+Shift+T ([[Desktop Testing Crash Reporting and CI]]) |

## Checklist
- [ ] Layout choice justified (single, tabs, multi-window, docking); simplest that fits.
- [ ] Workspace model separate from UI; tabs bound to view models.
- [ ] Tab behaviours: MRU switching, Ctrl+W, middle-click, Ctrl+Shift+T, dirty indicator, overflow, context menu, disambiguated titles.
- [ ] Unsaved-changes flow per tab, per window and on exit.
- [ ] Tear-out or "Move to new window"; merge back if supported.
- [ ] Docking: stable content IDs, versioned layout, Reset layout command.
- [ ] Session restore: lazy, tolerant of missing files and monitors, opt-out.
- [ ] Per-window DI scopes disposed on close; app lifetime rule decided.
- [ ] Background tab memory controlled.
- [ ] Keyboard and screen-reader access to tabs and panes.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Feel | Tabs behave like the best editors/browsers users already know; no surprises on close or reopen |
| Continuity | Quit and relaunch: same windows, tabs, scroll positions and panels, in under 2 seconds for 20 tabs |
| Robustness | Corrupt or outdated layout never prevents start-up; Reset layout always works |
| Multi-monitor | Torn-out tabs and floating panes land where dropped, at the right DPI, and come back sensibly when a monitor is unplugged |
| Resources | Memory with 30 tabs open stays within budget; closing tabs releases it |
| Accessibility | Everything doable by drag is doable by keyboard and announced correctly |

## Worked example: a WinUI 3 Markdown editor with tabs and tear-out

**Context:** a WinUI 3 (Windows App SDK 2.7) Markdown editor sold on the Microsoft Store and the web.

1. **Layout:** tabs in the title bar (like Windows Terminal) + a collapsible file tree on the left + optional preview split inside each tab. No docking.
2. **Model:** `Workspace` as above; each `TabViewModel` wraps a `DocumentViewModel` from the shared `DocumentService` (two tabs on the same file share the document and its undo stack).
3. **Tab rules:** new tabs open to the right of the current; MRU Ctrl+Tab with a switcher popup; Ctrl+Shift+T reopens with scroll position and cursor; duplicate names show the parent folder.
4. **Tear-out:** `CanTearOutTabs` with the handlers above; on 150% scaling QA found the new window initially sized at 100% DIPs; fixed by setting the size from the source window's `AppWindow.Size` after creation.
5. **Session restore:** windows and tabs restored lazily; the active tab loads first. Files that moved show "File not found: Locate… / Close".
6. **Exit:** closing the last window exits; closing a window with dirty tabs prompts once listing them.
7. **Accessibility:** tab names include "edited"; F6 cycles file tree → tabs → editor → preview; "Move tab to new window" in the tab context menu for keyboard users.

## Worked example 2: an Avalonia telemetry dashboard for a game server admin tool (docking)

**Context:** a cross-platform Avalonia 12 admin tool for indie multiplayer game servers: live player list, logs, charts, console, map view. Admins run it on two monitors during events.

1. **Docking justified:** different admins want different arrangements (logs big vs map big), and event days need floating panes on a second monitor. `Dock.Avalonia` 12.2.0.
2. **Panes:** tools = Players, Console, Logs, Metrics, Map; documents = one per connected server. Each pane view model is created by the Dock factory with a stable ID (`tool:logs`, `server:<id>`).
3. **Layouts:** "Default", "Event day" and "Debugging" presets plus user-saved layouts; saved as JSON per app version; Reset layout in the Window menu.
4. **Performance:** Logs pane virtualises rows and batches updates every 100 ms ([[Large Lists, Virtualisation and Data Grids in Desktop Apps]]); hidden panes pause their chart rendering.
5. **Multi-monitor:** floating panes remember their monitor; if it's gone at start, they dock back into the main window instead of opening off-screen.
6. **Keyboard:** Ctrl+F6 cycles panes; "Show pane" commands for each tool in the command palette ([[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]]).
7. **Related systems:** the backend side of these tools is in [[Game Server Admin Panels and Dedicated Server Tools Build Guide]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding docking to an app that needs simple tabs | Start with tabs + collapsible sidebar |
| Storing state in `TabViewItem`/`TabItem` controls | Bind to view models; move view models between windows |
| Closing the window when the last editor tab closes (in an editor) | Show an empty state |
| Restoring every tab's content at start-up | Lazy load; active tab first |
| Persisting dock layouts without versioning or reset | Version the layout, catch errors, add Reset layout |
| Forgetting unsaved-changes prompts on window close with several dirty tabs | One prompt per window listing all dirty documents |
| Using deprecated Electron `BrowserView` | `WebContentsView` in a `BaseWindow` |
| One `WebContentsView` per tab of your own UI | Render your own tabs in one renderer |
| Tab titles that are all "Untitled" or identical file names | Number untitled docs; disambiguate with folders |
| Drag-only operations | Menu/keyboard alternatives |

## FAQ

**Should Ctrl+Tab be MRU or positional?** Editors (VS Code, Visual Studio) use MRU with a switcher; browsers use positional. Choose based on what your users already use most, and keep Ctrl+PgUp/PgDn positional either way.

**Can a WPF app have tear-out tabs without AvalonDock?** Yes, with custom drag logic that creates a new window and moves the view model, but it's substantial work; AvalonDock's floating documents cover most needs.

**How do I restore a layout on a different screen setup?** Save monitor identity and relative position; on restore, if the monitor is missing, clamp to the primary monitor's work area or dock floating panes back in.

**Do I need one process per window?** Rarely. Browsers do it for isolation. For most apps, one process is simpler and lighter; see [[Multi-Process Desktop Architecture]] for when isolation is worth it.

**How many tabs is "many"?** Plan for 50+ in editors and 200+ in browsers-like tools; that's where lazy loading and discarding matter.

## Pitfalls
- **Cross-window bindings** to view models from another window's DI scope that gets disposed.
- **Tear-out at mixed DPI** producing wrongly sized windows.
- **Layout files growing forever** (recently closed history, removed panes) without caps.
- **Docking themes** not following light/dark/high contrast; check every theme.
- **Floating panes stealing focus** or staying on top of other apps unexpectedly.
- **Lost work on tab close** when the "close others" command skips the unsaved prompt.

## Unverified / changes fast
- WinUI 3 `TabView` tear-out events and merge-back (`ExternalTornOutTabsDropping/Dropped`) flow and the DPI issue status in Windows App SDK 2.7: **verify** in Microsoft's Tab view doc.
- Dirkster.AvalonDock 5.1.0 (2026-11-26) and Dock.Avalonia 12.2.0 (2026-11-23) from NuGet on 2026-12-01; AvalonDock licence (MS-PL) not shown in the NuGet catalogue entry: **verify**.
- Tauri 2.12 multiple-webviews-per-window status (`unstable` feature): **verify**.
- WPF-UI 4.3 tab control features: **verify**.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — Windows Terminal (TabView in title bar), Files (tabs), PowerToys.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — editor architectures with workspaces.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tab and tear-out behaviour specs.
- AvalonDock: https://github.com/Dirkster99/AvalonDock
- Dock for Avalonia: https://github.com/wieslawsoltes/Dock
- Microsoft: Tab view guidance (WinUI), including tab tear-out.

## Sources
- https://learn.microsoft.com/windows/windows-app-sdk/api/winrt/microsoft.ui.xaml.controls.tabview.tabtearoutwindowrequested — tear-out events, `CanTearOutTabs` default false (search results, checked 2026-12-01)
- https://learn.microsoft.com/windows/apps/windows-app-sdk/experimental-channel — tear-out introduced in the 1.6 experimental channel with a DPI pointer known issue (search results, checked 2026-12-01)
- https://api.nuget.org — Dirkster.AvalonDock 5.1.0 (2026-11-26), Dock.Avalonia 12.2.0 MIT (2026-11-23), Dragablz 0.0.3.234 (2022-09-09), Microsoft.WindowsAppSDK 2.7.0 (2026-11-17) (checked 2026-12-01)
- https://www.electronjs.org/docs/latest/api/web-contents-view — WebContentsView and BaseWindow replacing BrowserView (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/ — multiple windows, window-state plugin (general knowledge; not re-fetched 2026-12)

## Related
- [[Desktop App Engineering MOC]]
- [[Window Management for Desktop Apps]] · [[Document Files - Open, Save, Recent Files and Autosave]] · [[Menus, Keyboard Shortcuts and Command Routing in Desktop Apps]]
- [[MVVM and Dependency Injection]] · [[Composition Roots and Dependency Injection Design]] · [[Multi-Process Desktop Architecture]]
- [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] · [[WebView2 in WPF and WinUI 3 Apps]] · [[Performance and Startup Time for Desktop Apps]]
- [[Modern Windows Look and Fluent Design]] · [[Accessibility for Desktop Apps]] · [[Navigation and Information Architecture]]

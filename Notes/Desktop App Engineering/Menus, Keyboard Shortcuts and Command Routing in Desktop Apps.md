---
created: 2026-12-01
updated: 2026-12-01
tags: [desktop, menus, keyboard-shortcuts, commands, command-palette, accessibility, wpf, winui3, avalonia, electron, tauri]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How to wire every action in a desktop app once and expose it through the menu bar, context menus, toolbars, an in-app command palette and keyboard shortcuts: a command registry pattern, platform-standard shortcuts for Windows, macOS and Linux, keyboard-layout and AltGr traps, customisable shortcuts with conflict detection, access keys, and complete code for WPF, WinUI 3, Avalonia, Electron and Tauri 2."
use-when: ["adding a menu bar, context menus or toolbar to a desktop app", "choosing keyboard shortcuts that don't clash with OS or keyboard-layout conventions", "building an in-app command palette (Ctrl+Shift+P / Ctrl+K)", "letting users customise shortcuts", "fixing menu items that stay disabled, shortcuts that fire twice or only work when a certain control has focus", "making menus and shortcuts accessible and discoverable"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, avalonia, communitytoolkit-mvvm, electron, tauri, typescript, rust]
level: intermediate
verified: 2026-12-01
---

# Menus, Keyboard Shortcuts and Command Routing in Desktop Apps

> [!summary] TL;DR
> - **Define each action once** as a command with an ID, title, icon, default shortcut, "can execute" rule and handler, in a **command registry**. Menus, context menus, toolbars, the tray menu, the command palette and the shortcut handler all read from it. This is what stops "the menu says Ctrl+S but the toolbar button doesn't save the same way".
> - **Use platform-standard shortcuts** (Ctrl on Windows/Linux, ⌘ on macOS) for standard actions and pick custom ones from the safe set: Ctrl+letter not already standard, Ctrl+Shift+letter, F-keys. **Avoid Ctrl+Alt+letter on Windows** (it equals AltGr on many European layouts and types characters like `@`, `€`, `{`) and shortcuts on punctuation keys that move or need Shift on other layouts.
> - **Scope matters:** shortcuts are either **window-wide** (Save, New, palette) or **focus-scoped** (Delete in a list vs Delete in a text box). Text inputs must keep their own editing keys (Ctrl+A, Ctrl+Z, arrows, Delete).
> - **A command palette** (Ctrl+Shift+P or Ctrl+K) with fuzzy search over the registry gives discoverability for free and is expected in developer, creative and productivity tools in 2026.
> - **Customisable shortcuts** = stored overrides (not a full copy), conflict detection against app and OS-reserved shortcuts, reset per command and reset all, and shortcut text shown everywhere from the same source.
> - **Accessibility:** every command reachable by keyboard, menus with access keys (Alt+F → File), context menus on Shift+F10 / the Menu key, shortcut names exposed to screen readers (`AutomationProperties.AcceleratorKey`, WinUI `KeyboardAccelerator` tooltips).

## Use this note when
- Building the main window's menu bar, toolbar and right-click menus.
- Users report "Ctrl+something types a character instead" or "the shortcut only works after clicking the list".
- You want a command palette or a "Keyboard shortcuts" settings page.
- **Read instead:**
  - System-wide hotkeys that work when the app isn't focused (`RegisterHotKey`) → [[Tray Startup Single Instance and Hotkeys]].
  - Undoable commands and history → [[Undo Redo and Command History]].
  - MVVM `RelayCommand` and DI basics → [[MVVM and Dependency Injection]].
  - Launcher-style extensions for PowerToys Command Palette or Raycast → [[Raycast and PowerToys Command Palette Extensions]].
  - Search box and result-list UX → [[Search UX - Search Boxes, Results and Filters]].
  - Keyboard access and focus in general → [[Accessibility for Desktop Apps]].

## The command registry pattern

```mermaid
flowchart LR
    R[(Command registry)] --> MB[Menu bar]
    R --> CM[Context menus]
    R --> TB[Toolbar / ribbon]
    R --> CP[Command palette]
    R --> SK[Shortcut dispatcher]
    R --> TR[Tray menu]
    S[(User shortcut overrides)] --> SK
    S --> MB
    S --> CP
    VM[View models / services] -- CanExecute changes --> R
```

| Field | Example | Used by |
|---|---|---|
| `Id` | `file.save`, `edit.duplicate`, `view.toggleSidebar` | Settings storage, telemetry, tests |
| `Title` | "Save", "Duplicate", "Toggle sidebar" (localised) | Menus, palette, tooltips |
| `Category` | File, Edit, View, Go, Help | Palette grouping, settings page |
| `Icon` | Fluent icon glyph / symbol name | Toolbar, menus |
| `DefaultShortcut` | `Ctrl+S` / `Cmd+S` | Dispatcher, menu text |
| `Scope` | Window, Editor, List, Global | Dispatcher (which focus area) |
| `CanExecute` | "document is dirty", "selection not empty" | Enable/disable everywhere |
| `Execute` | Calls a service; async allowed | Everything |
| `ShowInPalette` | false for "Escape" style actions | Palette |
| `IsToggle` / `IsChecked` | View options | Menu checkmarks, toolbar toggle state |

### C# registry (works for WPF, WinUI 3 and Avalonia view models)

Not run — check before use. .NET 10, CommunityToolkit.Mvvm 8.4.2.

```csharp
// Commands/AppCommand.cs
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

public enum CommandScope { Window, Editor, List }

public sealed partial class AppCommand : ObservableObject
{
    public required string Id { get; init; }
    public required string Title { get; init; }          // localised via resx at registration time
    public string Category { get; init; } = "General";
    public string? Glyph { get; init; }                  // e.g. "" (Segoe Fluent Icons Save)
    public KeyChord? DefaultShortcut { get; init; }
    public CommandScope Scope { get; init; } = CommandScope.Window;
    public bool ShowInPalette { get; init; } = true;
    public required IAsyncRelayCommand Command { get; init; }

    [ObservableProperty] private KeyChord? _shortcut;    // effective (default or user override)
    [ObservableProperty] private bool _isChecked;        // for toggles

    public string ShortcutText => Shortcut?.ToDisplayString() ?? "";
    partial void OnShortcutChanged(KeyChord? value) => OnPropertyChanged(nameof(ShortcutText));
}

// Commands/KeyChord.cs
[Flags] public enum Mods { None = 0, Ctrl = 1, Shift = 2, Alt = 4, Meta = 8 }

public sealed record KeyChord(Mods Modifiers, string Key)  // Key = virtual-key name: "S", "F2", "Delete", "OemComma"
{
    public static KeyChord Parse(string s)
    {
        var parts = s.Split('+', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var mods = Mods.None;
        foreach (var p in parts[..^1])
            mods |= p.ToLowerInvariant() switch
            {
                "ctrl" or "control" => Mods.Ctrl,
                "shift" => Mods.Shift,
                "alt" => Mods.Alt,
                "win" or "meta" or "cmd" => Mods.Meta,
                _ => throw new FormatException($"Unknown modifier {p}")
            };
        return new KeyChord(mods, parts[^1]);
    }

    public string ToDisplayString()
    {
        var parts = new List<string>();
        if (Modifiers.HasFlag(Mods.Ctrl)) parts.Add("Ctrl");
        if (Modifiers.HasFlag(Mods.Shift)) parts.Add("Shift");
        if (Modifiers.HasFlag(Mods.Alt)) parts.Add("Alt");
        if (Modifiers.HasFlag(Mods.Meta)) parts.Add("Win");
        parts.Add(Key switch { "OemComma" => ",", "OemPeriod" => ".", "Delete" => "Del", _ => Key });
        return string.Join("+", parts);
    }

    public override string ToString() => ToDisplayString();
}

// Commands/CommandRegistry.cs
public sealed class CommandRegistry
{
    private readonly Dictionary<string, AppCommand> _byId = new(StringComparer.Ordinal);
    public IReadOnlyCollection<AppCommand> All => _byId.Values;

    public AppCommand Add(AppCommand cmd)
    {
        if (!_byId.TryAdd(cmd.Id, cmd)) throw new InvalidOperationException($"Duplicate command id {cmd.Id}");
        cmd.Shortcut = cmd.DefaultShortcut;
        return cmd;
    }

    public AppCommand this[string id] => _byId[id];

    public void ApplyOverrides(IReadOnlyDictionary<string, string?> overrides)
    {
        foreach (var c in _byId.Values) c.Shortcut = c.DefaultShortcut;
        foreach (var (id, chord) in overrides)
            if (_byId.TryGetValue(id, out var c)) c.Shortcut = chord is null ? null : KeyChord.Parse(chord);
    }

    public IEnumerable<(AppCommand A, AppCommand B)> Conflicts() =>
        _byId.Values.Where(c => c.Shortcut is not null)
            .GroupBy(c => (c.Shortcut, c.Scope))
            .Where(g => g.Count() > 1)
            .SelectMany(g => g.Skip(1).Select(b => (g.First(), b)));

    public AppCommand? Match(KeyChord chord, CommandScope focusScope) =>
        // most specific scope first, then window-wide
        _byId.Values.FirstOrDefault(c => c.Shortcut == chord && c.Scope == focusScope && c.Command.CanExecute(null))
        ?? _byId.Values.FirstOrDefault(c => c.Shortcut == chord && c.Scope == CommandScope.Window && c.Command.CanExecute(null));
}
```

```csharp
// Registration (in a composition root / start-up module)
public static class EditorCommands
{
    public static void Register(CommandRegistry r, IDocumentService docs, IShell shell, Strings s)
    {
        r.Add(new AppCommand
        {
            Id = "file.save", Title = s.Save, Category = s.File, Glyph = "",
            DefaultShortcut = KeyChord.Parse("Ctrl+S"),
            Command = new AsyncRelayCommand(docs.SaveAsync, () => docs.Current?.IsDirty == true),
        });
        r.Add(new AppCommand
        {
            Id = "edit.duplicate", Title = s.Duplicate, Category = s.Edit,
            DefaultShortcut = KeyChord.Parse("Ctrl+D"), Scope = CommandScope.List,
            Command = new AsyncRelayCommand(docs.DuplicateSelectionAsync, () => docs.Current?.HasSelection == true),
        });
        r.Add(new AppCommand
        {
            Id = "app.commandPalette", Title = s.CommandPalette, Category = s.View,
            DefaultShortcut = KeyChord.Parse("Ctrl+Shift+P"), ShowInPalette = false,
            Command = new AsyncRelayCommand(shell.ShowCommandPaletteAsync),
        });
        // CanExecute must be re-queried when state changes:
        docs.CurrentChanged += (_, _) => { foreach (var c in r.All) c.Command.NotifyCanExecuteChanged(); };
    }
}
```

`AsyncRelayCommand` disables itself while running by default (prevents double Save). Call `NotifyCanExecuteChanged()` when the inputs to `CanExecute` change; WPF's `CommandManager.RequerySuggested` doesn't drive MVVM Toolkit commands.

## Standard shortcuts by platform

| Action | Windows / Linux | macOS | Notes |
|---|---|---|---|
| New / Open / Save / Save As | Ctrl+N / Ctrl+O / Ctrl+S / Ctrl+Shift+S | ⌘N / ⌘O / ⌘S / ⇧⌘S | |
| Close tab/document / Close window | Ctrl+W (Ctrl+F4) / Alt+F4 | ⌘W / ⇧⌘W | |
| Quit | (Alt+F4 on last window); Ctrl+Q common on Linux | ⌘Q | Don't bind Ctrl+Q to quit on Windows without confirmation |
| Undo / Redo | Ctrl+Z / Ctrl+Y (also Ctrl+Shift+Z) | ⌘Z / ⇧⌘Z | Support both redo forms on Windows |
| Cut / Copy / Paste / Select all | Ctrl+X/C/V/A | ⌘X/C/V/A | |
| Find / Find next / Replace | Ctrl+F / F3 / Ctrl+H | ⌘F / ⌘G / ⌥⌘F | |
| Print | Ctrl+P | ⌘P | Palette often uses Ctrl+Shift+P for this reason |
| Settings / Preferences | Ctrl+, | ⌘, | Common in modern apps |
| Rename | F2 | Return (Finder) | |
| Refresh | F5 / Ctrl+R | ⌘R | |
| Delete | Del | ⌘⌫ (Finder: move to trash) | |
| Zoom in/out/reset | Ctrl+= / Ctrl+- / Ctrl+0 | ⌘= / ⌘- / ⌘0 | Bind `OemPlus` and `Add` (numpad) |
| Full screen | F11 | ⌃⌘F | |
| Help | F1 | ⌘? | |
| Switch tabs | Ctrl+Tab / Ctrl+Shift+Tab, Ctrl+1..9 | ⌃Tab, ⌘1..9 | See [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] |
| Command palette | Ctrl+Shift+P (VS Code), Ctrl+K (many web/SaaS apps) | ⇧⌘P / ⌘K | Pick one; show it in Help |
| Context menu | Shift+F10, Menu key | Ctrl+click | |

### Reserved and risky combinations

| Avoid | Why |
|---|---|
| Ctrl+Alt+letter / number on Windows | Ctrl+Alt is treated as **AltGr** on many layouts (German, French, Polish, Nordic…): Ctrl+Alt+Q types `@` on German keyboards |
| Win+anything | Reserved by Windows shell; apps can't reliably use them |
| Alt alone / Alt+letter in menus | Alt opens the menu bar / access keys |
| Ctrl+Shift+Esc, Ctrl+Alt+Del, Alt+Tab, Win+L | System |
| Shortcuts on punctuation (`/`, `\`, `[`, `]`, `` ` ``, `;`) | Located elsewhere or need Shift/AltGr on non-US layouts; offer alternatives or let users rebind |
| Ctrl+Shift+digit | Some layouts/IMEs (input language switching uses Ctrl+Shift or Alt+Shift) |
| F-keys only | Many laptops need Fn; always have a menu path too |
| macOS: ⌘H, ⌘M, ⌘Q, ⌘Tab, ⌃⌘Space, ⌘Space | System/app standard |

**Physical key vs character:** on AZERTY the letter Z sits where QWERTY has W, and users expect Ctrl+Z to follow the printed letter, not the physical position. Windows virtual keys already follow the active layout for letters, so matching on virtual keys (WPF `Key`, WinUI `VirtualKey`, browser `event.key`) does the right thing; matching on scan codes or browser `event.code` does not (use those only for position-based controls such as WASD camera movement). Practical rule: letter shortcuts follow the character the user sees (most frameworks do this by virtual key mapped from the active layout); punctuation shortcuts are fragile, so avoid them or provide alternatives. Test with US, UK, German (QWERTZ), French (AZERTY) and a non-Latin layout (Russian, where the framework should fall back to the Latin virtual key).

## WPF

### Menu bar, context menu and key bindings from the registry

Not run — check before use.

```xml
<!-- MainWindow.xaml (excerpt) -->
<Window x:Class="Notes.MainWindow" ...
        xmlns:vm="clr-namespace:Notes.ViewModels">
  <Window.InputBindings>
    <!-- window-wide shortcuts are added from code (see below) so user overrides apply -->
  </Window.InputBindings>
  <DockPanel>
    <Menu DockPanel.Dock="Top" ItemsSource="{Binding MenuGroups}">
      <Menu.ItemContainerStyle>
        <Style TargetType="MenuItem">
          <Setter Property="Header" Value="{Binding Header}" />        <!-- "_File" for Alt+F -->
          <Setter Property="ItemsSource" Value="{Binding Items}" />
        </Style>
      </Menu.ItemContainerStyle>
    </Menu>
    <!-- ... -->
  </DockPanel>
</Window>
```

```xml
<!-- A menu item template bound to AppCommand -->
<DataTemplate x:Key="CommandMenuItem" DataType="{x:Type cmd:AppCommand}">
  <MenuItem Header="{Binding Title}"
            Command="{Binding Command}"
            InputGestureText="{Binding ShortcutText}"
            IsCheckable="{Binding IsToggle}" IsChecked="{Binding IsChecked}"
            AutomationProperties.AcceleratorKey="{Binding ShortcutText}" />
</DataTemplate>
```

```csharp
// Shell/ShortcutDispatcher.cs: one PreviewKeyDown handler for the whole window
public sealed class ShortcutDispatcher
{
    private readonly CommandRegistry _registry;
    public ShortcutDispatcher(Window window, CommandRegistry registry)
    {
        _registry = registry;
        window.PreviewKeyDown += OnPreviewKeyDown;
    }

    private async void OnPreviewKeyDown(object sender, KeyEventArgs e)
    {
        var key = e.Key == Key.System ? e.SystemKey : e.Key;           // Alt combos arrive as Key.System
        if (key is Key.LeftCtrl or Key.RightCtrl or Key.LeftShift or Key.RightShift or Key.LeftAlt or Key.RightAlt) return;

        var mods = Mods.None;
        if (Keyboard.Modifiers.HasFlag(ModifierKeys.Control)) mods |= Mods.Ctrl;
        if (Keyboard.Modifiers.HasFlag(ModifierKeys.Shift)) mods |= Mods.Shift;
        if (Keyboard.Modifiers.HasFlag(ModifierKeys.Alt)) mods |= Mods.Alt;
        if (mods == (Mods.Ctrl | Mods.Alt)) return;                     // AltGr: let it type

        var focused = Keyboard.FocusedElement as DependencyObject;
        var scope = FocusScopeOf(focused);
        bool inTextInput = focused is TextBoxBase or PasswordBox;

        // let text inputs keep editing keys
        if (inTextInput && mods is Mods.None or Mods.Shift) return;
        if (inTextInput && mods == Mods.Ctrl && key is Key.A or Key.C or Key.V or Key.X or Key.Z or Key.Y or Key.Left or Key.Right or Key.Back or Key.Delete) return;

        var chord = new KeyChord(mods, key.ToString());
        var cmd = _registry.Match(chord, scope);
        if (cmd is null) return;
        e.Handled = true;
        await cmd.Command.ExecuteAsync(null);
    }

    private static CommandScope FocusScopeOf(DependencyObject? d)
    {
        for (; d is not null; d = VisualTreeHelper.GetParent(d) ?? LogicalTreeHelper.GetParent(d))
            if (d is FrameworkElement fe && fe.Tag is CommandScope s) return s;   // mark regions with Tag or an attached property
        return CommandScope.Window;
    }
}
```

Why a dispatcher instead of many `KeyBinding`s: user overrides change at runtime, scopes need custom rules, and AltGr must be let through. If you prefer XAML `KeyBinding`s, regenerate `Window.InputBindings` from the registry whenever overrides change.

### Routed commands: the focus trap

WPF's built-in `ApplicationCommands.Copy/Paste/Undo` are **routed commands**: they route from the focused element upward. Menus and toolbars are separate **focus scopes**, so a menu item bound to `ApplicationCommands.Paste` targets the element that had keyboard focus in the main scope. That's why "Paste is disabled in the menu" until something focusable has focus. Fixes: give the main content focus on load, set `CommandTarget`, or use MVVM commands (as above) and keep routed commands only for text-box editing.

### Context menus

- Build from the registry: `ContextMenu.ItemsSource = registry.All.Where(c => c.Category == "Edit" && c.Scope == CommandScope.List)`.
- Open with right-click, **Shift+F10** and the **Menu key** (WPF raises `ContextMenuOpening` for all; make sure the menu positions at the selected item, not at 0,0, when opened by keyboard).
- Selection rule: right-clicking an unselected item selects it first; right-clicking inside a multi-selection keeps the selection (Explorer behaviour).
- Disabled vs hidden: disable items that sometimes apply (with a tooltip why, if possible); hide items that never apply in this context.

## WinUI 3 (Windows App SDK 2.x)

Not run — check before use.

```xml
<!-- MainWindow.xaml (excerpt) -->
<Grid>
  <Grid.RowDefinitions><RowDefinition Height="Auto"/><RowDefinition/></Grid.RowDefinitions>
  <MenuBar>
    <MenuBarItem Title="File" AccessKey="F">
      <MenuFlyoutItem Text="Save" Command="{x:Bind Vm.Save}" AccessKey="S">
        <MenuFlyoutItem.Icon><FontIcon Glyph="&#xE74E;"/></MenuFlyoutItem.Icon>
        <MenuFlyoutItem.KeyboardAccelerators>
          <KeyboardAccelerator Modifiers="Control" Key="S"/>
        </MenuFlyoutItem.KeyboardAccelerators>
      </MenuFlyoutItem>
      <MenuFlyoutSeparator/>
      <MenuFlyoutItem Text="Exit" Command="{x:Bind Vm.Exit}" AccessKey="X"/>
    </MenuBarItem>
    <MenuBarItem Title="Edit" AccessKey="E">
      <MenuFlyoutItem Text="Duplicate" Command="{x:Bind Vm.Duplicate}">
        <MenuFlyoutItem.KeyboardAccelerators>
          <KeyboardAccelerator Modifiers="Control" Key="D" ScopeOwner="{x:Bind ItemsList}"/>
        </MenuFlyoutItem.KeyboardAccelerators>
      </MenuFlyoutItem>
    </MenuBarItem>
  </MenuBar>
  <ListView x:Name="ItemsList" Grid.Row="1" ...>
    <ListView.ContextFlyout>
      <MenuFlyout>
        <MenuFlyoutItem Text="Duplicate" Command="{x:Bind Vm.Duplicate}"/>
        <MenuFlyoutItem Text="Delete" Command="{x:Bind Vm.Delete}"/>
      </MenuFlyout>
    </ListView.ContextFlyout>
  </ListView>
</Grid>
```

- `KeyboardAccelerator` shows the shortcut text in menu items and tooltips automatically (`KeyboardAcceleratorPlacementMode`), and is announced by Narrator.
- `ScopeOwner` limits an accelerator to when focus is inside that element.
- `XamlUICommand` / `StandardUICommand` (Cut, Copy, Paste, Delete, Save…) bundle label, icon, accelerator and description: good building blocks for a registry in WinUI.
- **Access keys:** set `AccessKey` on `MenuBarItem`s and items; pressing Alt shows key tips.
- **Runtime-changed shortcuts:** build `KeyboardAccelerator`s in code from the registry (`item.KeyboardAccelerators.Clear(); item.KeyboardAccelerators.Add(new KeyboardAccelerator { Key = VirtualKey.S, Modifiers = VirtualKeyModifiers.Control })`), or handle `ProcessKeyboardAccelerators` on the root.
- Known issue class: accelerators on items inside closed flyouts are still active (that's by design for menu items), but accelerators on elements not in the live tree are not; register window-wide ones on the root `Grid` (**verify** behaviour in your Windows App SDK version).

## Avalonia 12

- `Menu` / `MenuItem` with `Command`, `InputGesture` (display text) and `HotKey` (actually binds the key).
- `NativeMenu` gives a real macOS menu bar (and is ignored or rendered in-window elsewhere): put `NativeMenu.Menu` on the `Window`, and put About/Preferences/Quit in the app menu on macOS.
- `KeyBindings` on `Window`/`UserControl` with `KeyGesture` strings like `"Ctrl+S"`; Avalonia maps `Ctrl` to ⌘ only if you use the platform's `PlatformHotkeyConfiguration` (`TopLevel.PlatformSettings.HotkeyConfiguration.CommandModifiers`): use that instead of hard-coding Ctrl (**verify** API name in Avalonia 12).

## Electron 45

Not run — check before use.

```ts
// main/menu.ts
import { app, Menu, BrowserWindow, MenuItemConstructorOptions } from 'electron';

type Cmd = { id: string; label: string; accelerator?: string; enabled?: boolean };

export function buildMenu(cmds: Record<string, Cmd>, send: (id: string) => void) {
  const isMac = process.platform === 'darwin';
  const item = (id: string, extra: Partial<MenuItemConstructorOptions> = {}): MenuItemConstructorOptions => ({
    id, label: cmds[id].label, accelerator: cmds[id].accelerator, enabled: cmds[id].enabled ?? true,
    click: () => send(id), ...extra,
  });

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ label: app.name, submenu: [
      { role: 'about' }, { type: 'separator' },
      item('app.settings', { accelerator: 'Cmd+,' }),
      { type: 'separator' }, { role: 'services' }, { type: 'separator' },
      { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' },
    ] } as MenuItemConstructorOptions] : []),
    { label: '&File', submenu: [
      item('file.new'), item('file.open'), { type: 'separator' }, item('file.save'), item('file.saveAs'),
      ...(isMac ? [] : [{ type: 'separator' } as const, item('app.settings', { accelerator: 'Ctrl+,' }), { role: 'quit' } as const]),
    ] },
    { label: '&Edit', submenu: [
      { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'pasteAndMatchStyle' }, { role: 'selectAll' },
    ] },
    { label: '&View', submenu: [ item('app.commandPalette'), { type: 'separator' }, { role: 'togglefullscreen' },
      { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' } ] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [ item('help.shortcuts') ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Usage: accelerators use 'CmdOrCtrl+S' style strings
export const defaultCommands: Record<string, Cmd> = {
  'file.new': { id: 'file.new', label: 'New', accelerator: 'CmdOrCtrl+N' },
  'file.open': { id: 'file.open', label: 'Open…', accelerator: 'CmdOrCtrl+O' },
  'file.save': { id: 'file.save', label: 'Save', accelerator: 'CmdOrCtrl+S' },
  'file.saveAs': { id: 'file.saveAs', label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S' },
  'app.settings': { id: 'app.settings', label: 'Settings…' },
  'app.commandPalette': { id: 'app.commandPalette', label: 'Command Palette…', accelerator: 'CmdOrCtrl+Shift+P' },
  'help.shortcuts': { id: 'help.shortcuts', label: 'Keyboard Shortcuts', accelerator: 'CmdOrCtrl+/' },
};
```

- `role` items get native behaviour and localisation (Edit menu roles route to the focused web content).
- `send(id)` posts to the focused window's renderer (`BrowserWindow.getFocusedWindow()?.webContents.send('command', id)`); the renderer runs the same handler the palette uses.
- To enable/disable items, rebuild the menu or update `Menu.getApplicationMenu()?.getMenuItemById(id)!.enabled` when state changes (renderer → main via IPC).
- Renderer-only shortcuts (inside the page) can use a keydown handler; keep one source of truth so menus show the same accelerators.

## Tauri 2

Not run — check before use. Menu APIs live in `@tauri-apps/api/menu` (JS) and `tauri::menu` (Rust).

```ts
// src/menu.ts
import { Menu, Submenu, MenuItem, PredefinedMenuItem } from '@tauri-apps/api/menu';
import { platform } from '@tauri-apps/plugin-os';

export async function installMenu(run: (id: string) => void) {
  const mac = platform() === 'macos';
  const mk = (id: string, text: string, accelerator?: string) =>
    MenuItem.new({ id, text, accelerator, action: () => run(id) });

  const file = await Submenu.new({ text: 'File', items: [
    await mk('file.new', 'New Level', 'CmdOrCtrl+N'),
    await mk('file.open', 'Open…', 'CmdOrCtrl+O'),
    await mk('file.save', 'Save', 'CmdOrCtrl+S'),
    await PredefinedMenuItem.new({ item: 'Separator' }),
    ...(mac ? [] : [await PredefinedMenuItem.new({ item: 'Quit' })]),
  ] });
  const edit = await Submenu.new({ text: 'Edit', items: [
    await PredefinedMenuItem.new({ item: 'Undo' }), await PredefinedMenuItem.new({ item: 'Redo' }),
    await PredefinedMenuItem.new({ item: 'Separator' }),
    await PredefinedMenuItem.new({ item: 'Cut' }), await PredefinedMenuItem.new({ item: 'Copy' }),
    await PredefinedMenuItem.new({ item: 'Paste' }), await PredefinedMenuItem.new({ item: 'SelectAll' }),
  ] });
  const view = await Submenu.new({ text: 'View', items: [
    await mk('app.commandPalette', 'Command Palette…', 'CmdOrCtrl+Shift+P'),
    await mk('view.grid', 'Toggle Grid', 'CmdOrCtrl+G'),
  ] });

  const items = mac
    ? [await Submenu.new({ text: 'Level Editor', items: [
        await PredefinedMenuItem.new({ item: 'About' }), await PredefinedMenuItem.new({ item: 'Separator' }),
        await mk('app.settings', 'Settings…', 'Cmd+,'), await PredefinedMenuItem.new({ item: 'Separator' }),
        await PredefinedMenuItem.new({ item: 'Quit' }) ] }), file, edit, view]
    : [file, edit, view];

  const menu = await Menu.new({ items });
  await menu.setAsAppMenu();
}
```

On macOS, Copy/Paste only work in webview text fields if the Edit menu with predefined items exists. On Windows/Linux, Tauri's menu is per window; check `setAsWindowMenu` vs `setAsAppMenu` semantics for your version (**verify**). Context menus: `Menu.popup()` at the cursor from a `contextmenu` event (call `preventDefault()` on the web event).

## In-app command palette

| Feature | Detail |
|---|---|
| Open | Ctrl+Shift+P or Ctrl+K; also from View menu and a toolbar search box |
| Search | Fuzzy match on title, category and aliases ("prefs" → Settings); highlight matched characters |
| Ranking | Exact prefix > word-start > fuzzy; boost recently and frequently used commands |
| Rows | Icon, title, category, shortcut text right-aligned, disabled commands greyed with reason (or hidden) |
| Keyboard | Up/Down, Enter runs, Esc closes, Tab to switch modes (commands / files / symbols) if you have more providers |
| Providers | Commands now; later files, settings, recent documents, help topics |
| Accessibility | Search box labelled; list is a listbox with `aria-activedescendant` (web) or UIA selection (XAML); announce result count |
| Performance | Filter in memory (hundreds of commands are instant); virtualise if you add thousands of files |

Not run — check before use. A small, dependency-free fuzzy scorer (C#):

```csharp
public static class Fuzzy
{
    // returns -1 if no match; higher is better
    public static int Score(string query, string text)
    {
        if (string.IsNullOrEmpty(query)) return 0;
        int qi = 0, score = 0, streak = 0;
        for (int ti = 0; ti < text.Length && qi < query.Length; ti++)
        {
            if (char.ToLowerInvariant(text[ti]) == char.ToLowerInvariant(query[qi]))
            {
                bool wordStart = ti == 0 || text[ti - 1] is ' ' or '-' or '_' or '.' || (char.IsUpper(text[ti]) && char.IsLower(text[ti - 1]));
                score += 1 + (wordStart ? 8 : 0) + streak * 3;
                streak++; qi++;
            }
            else streak = 0;
        }
        if (qi < query.Length) return -1;
        if (text.StartsWith(query, StringComparison.OrdinalIgnoreCase)) score += 50;
        return score - text.Length / 10; // prefer shorter titles
    }
}

// palette filtering
var results = registry.All
    .Where(c => c.ShowInPalette)
    .Select(c => (c, s: Math.Max(Fuzzy.Score(q, c.Title), Fuzzy.Score(q, $"{c.Category}: {c.Title}"))))
    .Where(x => x.s >= 0)
    .OrderByDescending(x => x.s + recentBoost(x.c.Id))
    .Take(50)
    .Select(x => x.c);
```

Web UIs can use `cmdk` (React) or `fuse.js`; see [[Search UX - Search Boxes, Results and Filters]].

## Customisable shortcuts

1. **Store overrides only:** `{ "file.save": "Ctrl+S", "edit.duplicate": null }` (null = unassigned) in settings with a schema version ([[Notifications Settings Logging and System Integration]] covers settings migrations). New default shortcuts in updates then reach users who didn't override them.
2. **Recorder control:** focus it, press the chord, show it; Esc cancels, Backspace clears. Reject bare letters (unless the app is a modal editor), modifiers alone, OS-reserved chords and AltGr combinations.
3. **Conflicts:** when a chord is already used in the same scope, show "Already used by *Duplicate*. Replace?" and unassign the other on confirm.
4. **Reset:** per command and "Reset all".
5. **Import/export** as JSON for power users and teams.
6. **Display everywhere from the registry:** menus, tooltips, palette, cheat sheet.
7. **Chords (two-step, like Ctrl+K Ctrl+S)**: powerful but harder to discover and implement; only for apps with hundreds of commands. Show a status hint after the first part.

## Discoverability and onboarding

- Shortcut text in menus and tooltips ("Save (Ctrl+S)").
- A **Keyboard shortcuts** sheet (Help menu, Ctrl+/ or F1 → section) generated from the registry, grouped by category, printable.
- A one-time tip after a user does something by mouse several times ("Tip: Ctrl+D duplicates").
- Telemetry (opt-in, counted events): which commands are used via menu vs shortcut vs palette helps decide defaults ([[Logging and Telemetry for Desktop Apps]]).

## Accessibility

| Requirement | How |
|---|---|
| Every command reachable without a mouse | Registry + menus/palette guarantee it |
| Access keys | `_File` (WPF), `AccessKey="F"` (WinUI), `&File` (Electron/Win32); unique per menu level |
| Screen readers read shortcuts | WPF `AutomationProperties.AcceleratorKey`/`AccessKey`; WinUI `KeyboardAccelerator` exposes them; Electron menus are native |
| Context menu by keyboard | Shift+F10 and Menu key, positioned at the focused item |
| Don't steal assistive-tech keys | Avoid Caps Lock / Insert combos (Narrator/NVDA modifiers) |
| Sticky Keys and one-handed use | Avoid shortcuts needing three modifiers simultaneously for common actions |
| Customisable | WCAG 2.1.4 (Character Key Shortcuts) applies to single-key shortcuts: allow turning them off or remapping |

See [[Accessibility for Desktop Apps]].

## Testing

| Test | How |
|---|---|
| Registry consistency | Unit test: no duplicate IDs; no conflicts in default shortcuts per scope; every command has a title in every shipped language |
| Menus match registry | Snapshot test of generated menu structure (titles, shortcut text) ([[Snapshot Testing with Verify]]) |
| Keyboard layouts | Manual pass on US, UK, German, French, Russian layouts: shortcuts fire, AltGr characters still type in text boxes |
| Focus scopes | In a text box: Ctrl+A selects text, not all items; in the list: Ctrl+A selects all items |
| CanExecute | Save disabled when clean; enabled after an edit, in menu, toolbar and palette |
| UI automation | FlaUI: open menu via Alt+F, invoke Save via shortcut, verify file written ([[Desktop Testing Crash Reporting and CI]]) |
| macOS | App menu has About/Settings/Quit; ⌘ used, not Ctrl; Edit menu present so copy/paste works in web content |

## Checklist
- [ ] Command registry is the single source for menus, context menus, toolbars, palette and shortcuts.
- [ ] Platform-standard shortcuts; macOS uses ⌘ and the app menu.
- [ ] No Ctrl+Alt+letter defaults on Windows; punctuation shortcuts have alternatives.
- [ ] Focus-scoped shortcuts don't break text editing keys.
- [ ] CanExecute refreshed on state changes; async commands can't double-run.
- [ ] Context menus open by keyboard at the right position; selection rules match Explorer.
- [ ] Command palette with fuzzy search and recent commands.
- [ ] Shortcut customisation with conflict detection, reset and export (if the app has many commands).
- [ ] Access keys and accessible shortcut names.
- [ ] Shortcut cheat sheet generated from the registry.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Consistency | The same action has the same name, icon, shortcut and enabled state in every surface |
| Keyboard | A keyboard-only user can do everything; power users rarely touch the mouse |
| International | Works on QWERTZ, AZERTY and non-Latin layouts; AltGr never hijacked |
| Discoverability | New users find any action in the palette within seconds; shortcuts visible in menus and tooltips |
| Platform feel | Windows app feels like Windows (Alt access keys, F2 rename); Mac build feels like a Mac app (⌘, app menu) |
| Robustness | No double-firing shortcuts, no stuck disabled items, no crashes on unassigned shortcuts |

## Worked example: a WPF Markdown notes app with a command palette

**Context:** a paid WPF (.NET 10, WPF-UI 4.3) notes app with a tree of notes and an editor.

1. **Registry:** ~60 commands across File, Edit, Format, View, Go and Help, registered in modules; titles from resx (English, German, French).
2. **Scopes:** `Editor` (Format commands: Ctrl+B bold, Ctrl+I italic, Ctrl+K link), `List` (Del moves note to trash, F2 rename, Ctrl+D duplicate), `Window` (Ctrl+N new note, Ctrl+O open vault, Ctrl+P print, Ctrl+Shift+P palette, Ctrl+Shift+F search all notes).
3. **Conflict caught by the unit test:** Ctrl+K was both "Insert link" (Editor) and "Command palette" (Window) in an early draft. Editor scope won when the editor had focus, so the palette was unreachable while typing; the palette moved to Ctrl+Shift+P.
4. **AltGr bug found by a German tester:** the app used Ctrl+Alt+7, Ctrl+Alt+8 and Ctrl+Alt+9 for heading levels 1–3. On QWERTZ those chords are AltGr+7/8/9, which type `{`, `[` and `]`, so the tester could no longer type brackets in the editor. Headings moved to Ctrl+1..3 (Editor scope), and the dispatcher now ignores Ctrl+Alt.
5. **Menus:** WPF `Menu` built from registry categories with `_File`-style access keys; toolbar shows 8 commands; right-click in the tree shows List-scope commands.
6. **Palette:** a WPF-UI flyout with a search box and a virtualised `ListBox`; recent commands boost; Enter runs; results announce "12 results" via a live region.
7. **Settings → Keyboard:** list of commands with recorder controls, conflict prompts, reset, export JSON.

## Worked example 2: a Tauri 2 level editor for an indie game (customisable shortcuts, macOS menu)

**Context:** a cross-platform tile-map level editor (Tauri 2 + TypeScript + canvas) used by a small game team on Windows and macOS.

1. **Registry in TypeScript:** `commands.ts` exports `{ id, title, category, defaultKey, when, run }` objects; `when` is a predicate on editor state (`hasSelection`, `canvasFocused`).
2. **Key handling:** a single `keydown` listener on the window computes a chord from `event.code` for letter keys on the canvas (so WASD-style camera movement uses physical positions, which game developers expect) and `event.key` for text-like commands; ignores events from inputs/textareas except for window-level commands.
3. **Menus:** native menus via `@tauri-apps/api/menu` (as above), macOS app menu with Settings (⌘,), Edit menu with predefined items so copy/paste work in the properties panel's inputs.
4. **Customisation:** `shortcuts.json` overrides in the app config directory; the settings page detects conflicts and blocks system-reserved combos per OS (⌘Q, ⌘H, Alt+F4, Win+…).
5. **Tool keys:** single-letter tool shortcuts (B brush, E eraser, G fill) like art tools; per WCAG 2.1.4 they can be turned off or remapped, and they're inactive while a text field has focus.
6. **Palette:** ⌘/Ctrl+Shift+P with fuzzy search, plus "Go to layer…" and "Go to entity…" providers.
7. **Team sharing:** export/import shortcut sets so the whole team uses the same bindings.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Wiring the same action separately in menu click handlers, toolbar buttons and key handlers | One command object used everywhere |
| Hard-coding "Ctrl+S" text in menu headers | `InputGestureText`/accelerators from the registry |
| Using Ctrl+Alt+letter defaults on Windows | Ctrl+Shift+letter or Ctrl+letter; let AltGr through |
| Handling shortcuts in `KeyDown` of one control | Window-level `PreviewKeyDown` dispatcher or framework accelerators with scopes |
| Stealing Ctrl+A/Ctrl+Z from text boxes | Skip editing keys when a text input has focus |
| Using Ctrl on macOS | ⌘ (`CmdOrCtrl` in Electron/Tauri, platform hotkey config in Avalonia) |
| Forgetting the macOS Edit menu in Electron/Tauri | Without it, copy/paste in web inputs breaks on macOS |
| Routed `ApplicationCommands.Paste` in a menu staying disabled | Ensure focus target or use MVVM commands |
| Context menu opening at (0,0) via keyboard | Position at the focused item |
| Storing the full shortcut table in settings | Store overrides only |

## FAQ

**Ribbon or menu bar?** Menu bar + toolbar for most apps; a ribbon only for very feature-dense Office-style tools. WPF has a ribbon control; WinUI 3 doesn't ship one (use a CommandBar).

**Hamburger menu instead of a menu bar?** Acceptable for simple apps and touch-first designs, but power users expect a menu bar (or at least Alt access) in desktop productivity apps. A command palette covers much of the gap.

**How do I show shortcuts in tooltips?** WinUI does it automatically with `KeyboardAccelerator`; in WPF set `ToolTip="{Binding TooltipText}"` where the view model composes "Save (Ctrl+S)".

**Global shortcuts when the app is in the background?** That's `RegisterHotKey`, covered in [[Tray Startup Single Instance and Hotkeys]]; keep them few and user-configurable.

**How many commands belong in the toolbar?** The 5–10 most frequent, by telemetry or user research; everything else in menus and the palette.

**Should the palette run disabled commands?** No. Either hide them or show them greyed with a reason ("Save: no changes to save").

## Pitfalls
- **Double firing:** a `KeyBinding` and a dispatcher both handling the same chord.
- **Stale enabled state:** forgetting `NotifyCanExecuteChanged` after selection changes.
- **Localised menu titles breaking access keys:** translators must choose unique access letters per menu; pseudo-localise to catch it ([[Localisation for Desktop Apps]]).
- **Shortcuts that type characters on some layouts:** test with real layouts, not just US English.
- **Menus built once at start-up** that never reflect user overrides or language changes.

## Unverified / changes fast
- WinUI 3 `KeyboardAccelerator` scope behaviour inside flyouts and on non-live elements in Windows App SDK 2.7: **verify**.
- Avalonia 12 `PlatformHotkeyConfiguration` and `NativeMenu` API names: **verify**.
- Tauri 2.12 menu API (`setAsAppMenu` vs per-window menus on Windows/Linux): **verify**.
- Electron role names (`pasteAndMatchStyle`, `windowMenu`) are long-standing; re-check for Electron 45.
- Office's Ctrl+Shift+V "paste text only" availability across versions: **unverified**.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Files and other apps with command systems.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — menu and context-menu behaviour.
- [[Cookbook - WPF and WinUI UI Recipes]] — key bindings and accelerators.
- VS Code's command and keybinding model (open source) is a well-documented example of a registry + `when` clauses + palette.
- Microsoft: "Keyboard accelerators" and "Access keys" (Windows apps design docs).
- Apple: Human Interface Guidelines, "Keyboards" and "The menu bar".

## Sources
- https://learn.microsoft.com/en-us/windows/apps/design/input/keyboard-accelerators — KeyboardAccelerator, ScopeOwner, tooltips (general knowledge; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/apps/design/input/access-keys — access keys (general knowledge)
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/asyncrelaycommand — AsyncRelayCommand behaviour (general knowledge; Mvvm 8.4.2 version from the MOC baseline, 2026-11-28)
- https://www.electronjs.org/docs/latest/api/menu — menu template, roles, accelerators (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/learn/window-menu/ — Tauri 2 menus (general knowledge; not re-fetched 2026-12)
- https://www.w3.org/TR/WCAG22/#character-key-shortcuts — 2.1.4 Character Key Shortcuts (general knowledge)

## Related
- [[Desktop App Engineering MOC]]
- [[MVVM and Dependency Injection]] · [[Undo Redo and Command History]] · [[Tray Startup Single Instance and Hotkeys]]
- [[Accessibility for Desktop Apps]] · [[Localisation for Desktop Apps]] · [[Modern Windows Look and Fluent Design]]
- [[Clipboard and Drag-and-Drop Data Exchange in Desktop Apps]] · [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]]
- [[Raycast and PowerToys Command Palette Extensions]] · [[Search UX - Search Boxes, Results and Filters]] · [[Cookbook - WPF and WinUI UI Recipes]]

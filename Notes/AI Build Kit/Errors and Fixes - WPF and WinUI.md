---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, errors, wpf, winui, xaml, troubleshooting]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Searchable catalogue of ~100 WPF and WinUI 3 errors (XAML parse, binding output errors, resources, InitializeComponent, designer, Windows App SDK bootstrap and runtime, COMException HRESULTs, Dispatcher threading, DPI blur, tray icon loss, animation CPU) with causes, fixes and prevention."
use-when: ["a WPF or WinUI app throws XamlParseException or a COMException with an HRESULT", "bindings silently do nothing and the Output window shows binding errors", "an unpackaged WinUI 3 app fails to start or says the Windows App Runtime is missing", "the UI freezes, is blurry on high-DPI screens, or burns CPU", "the tray icon vanishes after Explorer restarts"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, xaml]
level: intermediate
---

# Errors and Fixes - WPF and WinUI

> [!summary] TL;DR: the five you will hit most
> - **"The calling thread cannot access this object because a different thread owns it."** (WPF) / **RPC_E_WRONG_THREAD 0x8001010E** (WinUI): you touched UI from a background thread. `await` back to the UI thread, or use `Dispatcher.InvokeAsync` (WPF) / `DispatcherQueue.TryEnqueue` (WinUI).
> - **`System.Windows.Data Error: 40 : BindingExpression path error`**: the property name is wrong or the DataContext isn't what you think. Check the `DataItem=` part of the message.
> - **XamlParseException "Provide value on 'StaticResourceHolder' threw an exception"**: a `StaticResource` key isn't found at that point. Check the spelling, the merge order in `App.xaml`, or switch to `DynamicResource`.
> - **"The name 'InitializeComponent' does not exist in the current context"**: `x:Class` and the code-behind namespace/class don't match, or the XAML build action isn't `Page`.
> - **WinUI unpackaged won't start (REGDB_E_CLASSNOTREG, or "This application requires the Windows App Runtime")**: install the matching Windows App Runtime, or set `<WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>`.

## Use this note when
- A WPF or WinUI 3 app crashes in XAML, a binding does nothing, or the UI freezes, blurs or eats CPU.
- General .NET exceptions (DI, EF, HttpClient, native DLLs) are in [[Errors and Fixes - .NET Build and Runtime]].
- MSIX install codes (0x80073CF3 and others) and signing errors are in [[Errors and Fixes - Git, CI and Windows Packaging]].
- For architecture read [[MVVM and Dependency Injection]] and [[Windows Desktop Stack Picks]]. For looks read [[Modern Windows Look and Fluent Design]].

**Always read `InnerException`.** WPF wraps most constructor and resource errors in `XamlParseException`. The real cause is one or two levels down. In Visual Studio, turn on **Debug → Windows → Exception Settings → Common Language Runtime Exceptions** so it breaks where the exception is thrown.

## Contents
1. [XAML parse and resource errors](#1-xaml-parse-and-resource-errors)
2. [Build, InitializeComponent and designer errors](#2-build-initializecomponent-and-designer-errors)
3. [Binding errors (WPF Output window)](#3-binding-errors-wpf-output-window)
4. [Threading and the Dispatcher](#4-threading-and-the-dispatcher)
5. [WPF control and window errors](#5-wpf-control-and-window-errors)
6. [WinUI 3 and Windows App SDK startup](#6-winui-3-and-windows-app-sdk-startup)
7. [WinUI 3 runtime and COMException codes](#7-winui-3-runtime-and-comexception-codes)
8. [DPI, rendering, CPU and tray problems](#8-dpi-rendering-cpu-and-tray-problems)
9. [Crashes with no message](#9-crashes-with-no-message)
10. [More errors (added 2026-11-28)](#10-more-errors-added-2026-11-28): frozen Freezables, duplicate DependencyProperty, `{DisconnectedItem}`, MC3089, CS0263, render-thread failure, MVVMTK0034/0045, WPF0001, WMC1110, RPC_E_CHANGED_MODE, NETSDK1135

---

## 1. XAML parse and resource errors

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **XamlParseException** "'Provide value on 'System.Windows.Markup.StaticResourceHolder' threw an exception.' Line number '12' and line position '9'." | A `{StaticResource Key}` couldn't be found while loading. | 1. Key typo (keys are case-sensitive). 2. Resource defined *after* its first use in the same dictionary. 3. Dictionary not merged in `App.xaml`. 4. Merge order: a dictionary uses a key from another merged later. 5. Library resource referenced with a bad pack URI. | Fix the key; move the definition earlier; merge dictionaries in dependency order (colours → brushes → styles); or use `{DynamicResource}` for theme values. | One `Themes/` folder with a fixed merge order. See [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]. |
| **ResourceReferenceKeyNotFoundException** "'X' resource not found." / "Cannot find resource named 'X'. Resource names are case sensitive." | `FindResource("X")` in code, or a StaticResource, failed. | Same as above, from code-behind. | Use `TryFindResource` and handle null; check merge. | Constants class for resource keys. |
| **XamlParseException** "'The invocation of the constructor on type 'MyApp.MainWindow' that matches the specified binding constraints threw an exception.' Line number '3' and line position '9'." | The window/control's constructor threw. XAML is fine. | 1. Code in the constructor after `InitializeComponent` threw (DI, file read, null). 2. View model constructor threw. 3. Missing native DLL used by a control. | Read `InnerException`. Move slow or risky work to `Loaded` or an async `InitializeAsync`. | Constructors only wire things up. |
| **IOException** "Cannot locate resource 'views/settingswindow.xaml'." | WPF can't find the BAML for a URI. | 1. `StartupUri` points to a moved/renamed file. 2. Build action isn't `Page`. 3. Pack URI to another assembly missing `;component`. | Fix `StartupUri`; set build action `Page`; use `pack://application:,,,/OtherAssembly;component/Themes/Dark.xaml`. | Prefer creating windows in code (`new MainWindow()`) from `OnStartup`. |
| **XamlParseException** "Cannot create unknown type '{clr-namespace:MyApp.Controls}Badge'." | XAML can't find the class. | 1. Namespace mapping wrong. 2. Class in another assembly without `;assembly=Name`. 3. Class not public or has no public parameterless constructor. | `xmlns:c="clr-namespace:MyApp.Controls;assembly=MyApp.Controls"`; make it public with a default constructor. | Use `XmlnsDefinition` attributes in control libraries. |
| **XamlParseException** "Set property 'System.Windows.Controls.Image.Source' threw an exception." → inner "Cannot locate resource" / FileNotFoundException | Image path doesn't resolve. | 1. Image build action is `Content`/`None` instead of `Resource`. 2. Path relative to the wrong folder. | Build action `Resource` and `Source="/Assets/logo.png"` (leading slash = assembly root). | Keep all images in `Assets/` with `Resource` build action. |
| **XamlParseException** "'X' is not a valid value for property 'Y'." / "Token is not valid." | A string couldn't be converted. | 1. Colour like `#GG0000`. 2. `Margin="5,5,5"` (3 values). 3. Enum value typo. | Fix the literal. | XAML Styler / IntelliSense. |
| **InvalidOperationException** "'X' name cannot be found in the name scope of 'System.Windows.Controls.ControlTemplate'." | Storyboard/Trigger `TargetName` not inside the same template or scope. | Animating an element outside the template. | Put the trigger inside the template, or use `Storyboard.Target` binding. | Keep visual states inside the control's template. |
| WinUI **XamlParseException** "XAML parsing failed." / WinRT originate error "Cannot find a Resource with the Name/Key X" | WinUI equivalent of the StaticResource error. | 1. Key typo. 2. Theme resource only defined inside `ThemeDictionaries` for one theme. 3. `XamlControlsResources` missing from `App.xaml`. | Define the key for `Default`, `Light` and `HighContrast` dictionaries; keep `<XamlControlsResources xmlns="using:Microsoft.UI.Xaml.Controls" />` as the first merged dictionary. | Start from the WinUI template's `App.xaml`. |

---

## 2. Build, InitializeComponent and designer errors

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **CS0103** "The name 'InitializeComponent' does not exist in the current context" | The generated `.g.cs` partial class doesn't match your code-behind. | 1. `x:Class="MyApp.Views.Settings"` but code-behind namespace is `MyApp.Settings`. 2. Build action not `Page` (WPF) or file not included. 3. Class not `partial`. 4. Build failed earlier in XAML. | Make `x:Class`, the namespace and the class name identical; set build action `Page`; `partial class`; fix the first XAML error, then rebuild. Delete `obj/` if stale. | Rename files with the IDE refactor, not by hand. |
| **CS0103** "The name 'MyButton' does not exist in the current context" | `x:Name` element not generated. | Same as above, or the element is inside a `DataTemplate`/`ControlTemplate` (names there are not fields). | Fix as above; for templates use `GetTemplateChild` or bindings. | Bind, don't reach into templates. |
| **MC3074** "The tag 'X' does not exist in XML namespace 'clr-namespace:Y'." | XAML compiler can't find a type. | 1. Type in the same project that doesn't compile yet. 2. Missing `;assembly=`. 3. Wrong namespace. | Fix other errors first, rebuild; add `;assembly=`. | Same as above. |
| **MC3072** "The property 'X' does not exist in XML namespace '…'." | Property doesn't exist on that type. | 1. WinUI property name used in WPF (or the reverse, e.g. `CornerRadius` on a WPF `Button`). 2. Attached property missing prefix. | Use the right platform's property; for WPF button corners, use a style/template. | Don't copy XAML between WPF and WinUI blindly. |
| **MC1000** "Unknown build error, 'Cannot resolve dependency to assembly …'" | XAML compiler (markup compile pass) failed loading a dependency. | 1. Referenced assembly targets a different framework or architecture. 2. Corrupt `obj`. | Clean `bin/obj`, rebuild; align TFMs. | Keep all projects on the same TFM. |
| **XDG0008** "The name 'X' does not exist in the namespace 'clr-namespace:Y'." (designer only, build succeeds) | The VS XAML designer can't load your type. | 1. Project not built yet. 2. Designer runs a different platform (AnyCPU vs x64). 3. Designer shadow cache stale. | Build once; switch to `x64`/`AnyCPU` that matches; close VS, delete `.vs` and `obj`. | Ignore designer-only errors if the build and run are fine. |
| **XDG0062** "Cannot find resource named 'X'" / other designer exceptions | Designer couldn't evaluate something at design time. | Resources added in code at runtime; constructor that calls services. | Guard design-time code with `DesignerProperties.GetIsInDesignMode(this)`; provide `d:DataContext="{d:DesignInstance vm:MainViewModel, IsDesignTimeCreatable=False}"`. | Keep constructors free of I/O. |
| **XLS0414** "The type 'X' was not found. Verify that you are not missing an assembly reference and that all referenced assemblies have been built." | IntelliSense/designer can't see the type. | Same as XDG0008. | Same. | Same. |
| WinUI: no visual designer | WinUI 3 has no XAML design surface in VS. | By design. | Use XAML Hot Reload and Live Visual Tree while debugging. | Plan for it. |
| WinUI **MSB3073** "The command "…\XamlCompiler.exe" "obj\…\input.json" "obj\…\output.json"" exited with code 1." | The WinUI XAML compiler crashed with no useful message. | 1. XAML syntax error the compiler can't report. 2. Mixed WinUI 2 (`Windows.UI.Xaml`) and WinUI 3 (`Microsoft.UI.Xaml`) namespaces. 3. Path too long. 4. Windows App SDK / SDK build tools version mismatch. | Build with `-v:detailed` and read the lines above; undo the last XAML edit; check `obj\…\output.json`; shorten the repo path. | Commit small XAML changes; keep packages aligned. **Unverified**: newer SDKs report better errors. |
| WinUI "The project doesn't know how to run the profile with name 'MyApp (Package)' and command 'MsixPackage'." | `launchSettings.json` profile doesn't match the project's packaging mode. | Switched `WindowsPackageType` without updating profiles. | For unpackaged use `"commandName": "Project"`; for packaged `"commandName": "MsixPackage"`. | Keep both profiles and pick in the toolbar. |
| WinUI **DEP0700** "Registration of the app failed. [0x80073CF6] …" / "… [0x80073D02] …" | VS couldn't register the debug MSIX. | 1. App still running (0x80073D02 = resources in use). 2. Manifest error (0x80073CF6). 3. An installed version from a different signature. | Close the app; uninstall the old package (`Get-AppxPackage *MyApp* \| Remove-AppxPackage`); check Event Viewer → AppXDeployment-Server. | See MSIX codes in [[Errors and Fixes - Git, CI and Windows Packaging]]. |

---

## 3. Binding errors (WPF Output window)

WPF binding errors don't throw. They print to the **Output** window (Debug) and the **XAML Binding Failures** panel in VS 2022+. Turn on more detail per binding with `PresentationTraceSources.TraceLevel=High`.

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| "System.Windows.Data Error: 40 : BindingExpression path error: 'UserName' property not found on 'object' ''MainViewModel' (HashCode=123)'. BindingExpression:Path=UserName; DataItem='MainViewModel'; target element is 'TextBox' (Name=''); target property is 'Text' (type 'String')" | The DataContext exists but has no such *public property*. | 1. Typo or renamed property. 2. It's a field, not a property. 3. Property is private/internal. 4. CommunityToolkit `[ObservableProperty]` on `_userName` generates `UserName` (so binding to `_userName` or `userName` fails). | Bind to the generated/public property name. Check `DataItem=` to see what the DataContext really is. | Compiled-ish safety: `d:DataContext` gives IntelliSense and squiggles. |
| "Error: 40 … property not found on 'object' ''String'" or ''Window'" | The DataContext is the wrong object. | 1. DataContext inherited from parent, not set where you think. 2. Inside an `ItemTemplate`, DataContext is the item, not the view model. | Inside templates use `{Binding DataContext.SaveCommand, RelativeSource={RelativeSource AncestorType=ListBox}}`. | Name the view model property you need on each item. |
| "System.Windows.Data Error: 4 : Cannot find source for binding with reference 'RelativeSource FindAncestor, AncestorType='System.Windows.Controls.ListBox', AncestorLevel='1''." | RelativeSource lookup failed. | 1. Element not in the visual tree yet or at all (ContextMenu, ToolTip, Popup live in their own tree). 2. Wrong ancestor type. | For ContextMenu use `PlacementTarget.DataContext` (`{Binding PlacementTarget.DataContext, RelativeSource={RelativeSource AncestorType=ContextMenu}}`). | Know which controls live in a separate tree: ContextMenu, ToolTip, Popup. |
| "System.Windows.Data Error: 2 : Cannot find governing FrameworkElement or FrameworkContentElement for target element. … target element is 'DataGridTextColumn'" | `DataGridColumn` isn't in the visual tree, so it has no DataContext. | Binding `Header` or `Visibility` of a column to the view model. | Use a `BindingProxy : Freezable` resource (code below) and bind through `{Binding Data.ShowEmail, Source={StaticResource Proxy}}`. | Keep one BindingProxy class in your toolkit. |
| "System.Windows.Data Error: 5 : Value produced by BindingExpression is not valid for target property. Value='<null>'" | Converted value is the wrong type. | 1. Null into a non-nullable target (e.g. `Visibility`). 2. Converter returns wrong type. | Add `TargetNullValue`/`FallbackValue`, or fix the converter. | Converters return the target type always. |
| "System.Windows.Data Error: 23/7 : Cannot convert 'X' from type 'Y' to type 'Z' … ConvertBack cannot convert value" | Two-way binding can't convert back. | Binding a `TextBox` to `int`/`decimal` and the user types text. | Validation with `INotifyDataErrorInfo`, or bind to a string property and parse. | See [[Forms and Validation UX]]. |
| **InvalidOperationException** "A TwoWay or OneWayToSource binding cannot work on the read-only property 'FullName' of type 'MainViewModel'." | Two-way binding (default for `TextBox.Text`, `IsChecked`, `SelectedItem`) on a get-only property. | Computed property bound to an editable control. | `Mode=OneWay`, or add a setter. | Read-only display → `TextBlock`. |
| Binding never updates (no error) | The value changed but no notification fired. | 1. Class doesn't implement `INotifyPropertyChanged`. 2. Setting the backing field, not the property. 3. Replacing a `List<T>` (use `ObservableCollection<T>`). 4. `OnPropertyChanged("Wrong name")`. | Use CommunityToolkit.Mvvm `[ObservableProperty]` and `[NotifyPropertyChangedFor]`. | Never raise names by string: use `nameof` or generators. |
| `TextBox` value not reaching view model until focus leaves | `UpdateSourceTrigger` default is `LostFocus` for `TextBox.Text`. | Expected live updates. | `UpdateSourceTrigger=PropertyChanged`. | Same. |
| WinUI `{x:Bind}` compile error "Invalid binding path 'X' : Property 'X' not found on type 'MainPage'." | `x:Bind` is compiled and resolves against the page/control, not DataContext. | Expected DataContext semantics. | Add `public MainViewModel ViewModel { get; }` on the page and bind `{x:Bind ViewModel.X, Mode=OneWay}`. | Remember: `x:Bind` default mode is `OneTime`. |
| WinUI `{x:Bind}` shows the first value but never updates | Default `Mode=OneTime`. | Forgot `Mode=OneWay`. | Add `Mode=OneWay` (or `TwoWay`). | Snippet with `Mode=OneWay` built in. |

Not run — check before use.
```csharp
// BindingProxy: lets elements outside the visual tree (DataGridColumn, ContextMenu items) reach the DataContext.
public sealed class BindingProxy : Freezable
{
    protected override Freezable CreateInstanceCore() => new BindingProxy();

    public object Data
    {
        get => GetValue(DataProperty);
        set => SetValue(DataProperty, value);
    }

    public static readonly DependencyProperty DataProperty =
        DependencyProperty.Register(nameof(Data), typeof(object), typeof(BindingProxy));
}
// XAML: <local:BindingProxy x:Key="Proxy" Data="{Binding}" />
//       <DataGridTextColumn Visibility="{Binding Data.ShowEmail, Source={StaticResource Proxy}, Converter={StaticResource BoolToVis}}" />
```

---

## 4. Threading and the Dispatcher

See [[Concurrency Models - .NET, TypeScript, Python and Luau]] and [[IPC and Background Workers]].

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **InvalidOperationException** "The calling thread cannot access this object because a different thread owns it." (WPF) | A `DispatcherObject` was touched off its owning (UI) thread. | 1. Setting a bound property from `Task.Run`, a timer (`System.Timers.Timer`), a `FileSystemWatcher` or socket callback. 2. `ConfigureAwait(false)` in view-model code, then touching UI. 3. Creating a `BitmapImage`/`Brush` on a worker thread and using it on the UI thread. | `await` the work and update afterwards; or `Application.Current.Dispatcher.InvokeAsync(() => ...)`. Call `.Freeze()` on brushes/bitmaps made off-thread. Use `DispatcherTimer` for UI timers. | Workers return data; only the UI thread sets bound properties. No `ConfigureAwait(false)` in view models. |
| **NotSupportedException** "This type of CollectionView does not support changes to its SourceCollection from a thread different from the Dispatcher thread." | `ObservableCollection` modified off the UI thread. | Adding items in a background loop. | Marshal adds to the Dispatcher, or call `BindingOperations.EnableCollectionSynchronization(collection, lockObj)` once and lock when you modify. | Build a `List<T>` in the background, then swap in one UI update. |
| **InvalidOperationException** "The calling thread must be STA, because many UI components require this." | UI created on an MTA thread. | 1. Creating a window/clipboard access from `Task.Run`. 2. Custom `Main` without `[STAThread]`. 3. Unit test creating WPF controls. | Add `[STAThread]` to `Main`; create UI on the UI thread; in tests run on an STA thread. | UI creation only on the UI thread. |
| **COMException** "The application called an interface that was marshalled for a different thread. (0x8001010E (RPC_E_WRONG_THREAD))" (WinUI) | WinUI object touched off the UI thread. | Same as the WPF case. | `DispatcherQueue.TryEnqueue(() => ...)`. Capture `DispatcherQueue.GetForCurrentThread()` on the UI thread at startup. | Same as WPF. |
| WinUI **NullReferenceException** on `this.Dispatcher` / `Window.Dispatcher` | In WinUI 3, `CoreDispatcher` (`Dispatcher`) is null; use `DispatcherQueue`. | Copied UWP code. | `this.DispatcherQueue.TryEnqueue(...)`. CommunityToolkit has `EnqueueAsync` helpers. | Search the codebase for `.Dispatcher.` when porting UWP. |
| **InvalidOperationException** "Dispatcher processing has been suspended, but messages are still being processed." | `ShowDialog`/`MessageBox.Show` or a nested message loop during layout/render. | 1. MessageBox inside `SizeChanged`, `LayoutUpdated` or a converter. 2. Showing a dialog in a `Loaded` handler of a window that's still being laid out. | Defer: `Dispatcher.BeginInvoke(() => MessageBox.Show(...), DispatcherPriority.Background)`. | No dialogs in layout events or converters. |
| UI freezes, no error | The UI thread is blocked. | 1. `.Result`/`.Wait()` deadlock. 2. Heavy work in a click handler. 3. Synchronous file/network I/O. 4. Huge `ItemsSource` without virtualisation. | `async`/`await` and `Task.Run` for CPU work; turn on virtualisation (`VirtualizingPanel.IsVirtualizing="True"`, don't wrap ListBox in a ScrollViewer). | Profile with the VS Performance Profiler. See [[Performance and Startup Time for Desktop Apps]]. |

---

## 5. WPF control and window errors

| Error text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **InvalidOperationException** "Items collection must be empty before using ItemsSource." | Both `Items` and `ItemsSource` used. | 1. Child elements inside `<ListBox>` plus `ItemsSource`. 2. `ItemTemplate` written without the `<ListBox.ItemTemplate>` wrapper, so the template became an item. | Wrap the template in `<ListBox.ItemTemplate>`; remove inline items. | Common XAML typo; check property-element tags. |
| **InvalidOperationException** "Specified element is already the logical child of another element. Disconnect it first." | One UI element placed in two parents. | Reusing a control instance (e.g. in a resource without `x:Shared="False"`, or adding the same view to two containers). | Create a new instance, or `x:Shared="False"` on the resource. | Put data in view models; let templates create views. |
| **InvalidOperationException** "Cannot set Visibility or call Show, ShowDialog, or WindowInteropHelper.EnsureHandle after a Window has closed." | A closed window can't be reopened. | Caching a settings window and showing it again. | Create a new window each time, or hide (`e.Cancel = true; Hide();` in `Closing`) instead of closing. | Window-factory service. See [[Window Management for Desktop Apps]]. |
| **InvalidOperationException** "Window must be the root of the tree. Cannot add Window as a child of Visual." | A `Window` used as content. | Put a Window inside another control. | Use a `UserControl` for embeddable content. | Pages/UserControls for content, Window only as top level. |
| **InvalidOperationException** "'EditItem' is not allowed for this view." | DataGrid editing on a non-editable collection. | `ItemsSource` is an array, `IEnumerable`, or LINQ query. | Bind to `ObservableCollection<T>` or `List<T>`. | Same. |
| **InvalidOperationException** "'DeferRefresh' is not allowed during an AddNew or EditItem transaction." | Changing the collection/filter while a DataGrid row is in edit. | Refreshing a view while editing. | `dataGrid.CommitEdit(DataGridEditingUnit.Row, true)` (or `CancelEdit`) first. | Refresh after `RowEditEnding` completes. |
| **ArgumentException** "'X' is not a valid value for property 'Y'." from a DependencyProperty | Validation callback rejected the value. | NaN/negative width, invalid enum. | Validate in the view model. | None. |
| App exits when a dialog closes, or never exits | `ShutdownMode` mismatch. | 1. Default `OnLastWindowClose`, and the first window closed before main showed. 2. Tray app with no windows needs `OnExplicitShutdown`. | Set `ShutdownMode="OnExplicitShutdown"` for tray apps and call `Application.Current.Shutdown()` from Exit. | See [[Tray Startup Single Instance and Hotkeys]]. |
| Two main windows open | `StartupUri` plus manual `new MainWindow().Show()` in `OnStartup`. | Added DI startup but kept `StartupUri`. | Remove `StartupUri` from `App.xaml`. | Pick one startup style. |

---

## 6. WinUI 3 and Windows App SDK startup

Unpackaged WinUI apps need the **Windows App Runtime** (framework package) on the machine, found by the **bootstrapper** at startup. Either ship it (installer or self-contained) or package as MSIX with the framework dependency.

| Error text / symptom | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| Dialog: "This application requires the Windows App Runtime Version 1.x (MSIX package version >= …). Do you want to install a compatible Windows App Runtime now?" | The bootstrapper didn't find the runtime version your NuGet package needs. | 1. Runtime not installed on the user's PC. 2. Installed runtime is older than the `Microsoft.WindowsAppSDK` NuGet version. 3. Wrong architecture runtime. | Ship the matching `WindowsAppRuntimeInstall-x64.exe` in your installer (run `--quiet`), or go self-contained (below). | Self-contained for direct-download apps. |
| **COMException** "Class not registered (0x80040154 (REGDB_E_CLASSNOTREG))" on start, unpackaged | WinRT classes from the runtime can't be activated. | 1. `<WindowsPackageType>None</WindowsPackageType>` but auto-initialisation disabled and no `Bootstrap.Initialize` call. 2. Runtime missing. 3. Running the exe from `obj` or with a missing `resources.pri`. | Keep auto-init (default) or call `Microsoft.Windows.ApplicationModel.DynamicDependency.Bootstrap.Initialize(...)` first in `Main`; install the runtime or set self-contained. | Start from the "unpackaged" template settings. |
| **0x80670016** in Event Viewer: "Bootstrapper initialization failed while looking for version 1.x (MSIX package version >= …)" | Bootstrapper couldn't find a matching framework package. | Runtime version older than the NuGet package (most likely; Microsoft Q&A answers point at this, **unverified** as the only cause). | Install the runtime that matches the NuGet version, or downgrade the NuGet package to what's installed. | Pin the NuGet version and the runtime installer you ship together. |
| App starts on your PC, crashes immediately on others (unpackaged) | Your dev PC has the runtime from VS; the user doesn't. | Not shipping the runtime. | Self-contained, or chain the runtime installer. | Test in Windows Sandbox. |
| **InvalidOperationException / COMException** "The process has no package identity. (0x80073D54)" | API needs package identity (unpackaged apps have none). | `Windows.Storage.ApplicationData.Current`, `Windows.ApplicationModel.Package.Current`, some notifications/background tasks. | Use `%LocalAppData%` paths instead of `ApplicationData`; check `Package`-dependent features; or package with MSIX / sparse package ("packaged with external location"). | Wrap identity APIs behind an interface with an unpackaged fallback. |
| **COMException** "ResourceMap Not Found. (0x80073B1F)" | MRT can't find `resources.pri`. | 1. `resources.pri` not copied next to the exe (single-file, custom copy). 2. Running from a different folder. | Keep `<app>.pri`/`resources.pri` beside the exe; avoid single-file for WinUI unless confirmed supported. | Test the published folder, not `bin/Debug`. |
| Self-contained build fails or app crashes on ARM64 | Architecture-specific runtime pieces. | AnyCPU build with WinUI. | Set `<Platforms>x64;ARM64</Platforms>` and `RuntimeIdentifier`; WinUI doesn't support AnyCPU. | [[Windows on ARM64 for Desktop Apps]]. |

Not run — check before use.
```xml
<!-- Unpackaged, self-contained WinUI 3 app: no runtime install needed on the user's PC -->
<PropertyGroup>
  <OutputType>WinExe</OutputType>
  <TargetFramework>net9.0-windows10.0.19041.0</TargetFramework>
  <UseWinUI>true</UseWinUI>
  <WindowsPackageType>None</WindowsPackageType>
  <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>
  <SelfContained>true</SelfContained>
  <Platforms>x64;ARM64</Platforms>
  <RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>
</PropertyGroup>
```

---

## 7. WinUI 3 runtime and COMException codes

WinUI throws `COMException` with an HRESULT. Search the hex code. A crash with **exception code `0xc000027b`** in Event Viewer (`Microsoft.UI.Xaml.dll`) is a *stowed exception*: an unhandled error inside WinUI. Hook `Application.UnhandledException` to log the message before it dies.

| HRESULT / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **0x80070578** "Invalid window handle." from `FileOpenPicker.PickSingleFileAsync()` | Desktop WinUI pickers need an owner HWND. | Copied UWP picker code. | `WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(window));` (code below). Windows App SDK 1.8+ adds `Microsoft.Windows.Storage.Pickers` that take a window ID (**unverified** version). | Wrap pickers in a service that always sets the HWND. |
| **ArgumentException** "Value does not fall within the expected range." from `ContentDialog.ShowAsync()` | `XamlRoot` not set. | WinUI 3 needs `dialog.XamlRoot = this.Content.XamlRoot;`. | Set `XamlRoot` before `ShowAsync`. | Dialog service that sets it. |
| **COMException** "An async operation was not properly started. Only a single ContentDialog can be open at any time." (0x80000019) | A second ContentDialog while one is open. | Double-click on a button; error dialog during another dialog. | Queue dialogs; disable the button while showing; track an `isDialogOpen` flag. | Dialog service with a semaphore. |
| **0x8000FFFF** "Catastrophic failure" | Generic WinUI failure, often wrong-state calls. | 1. Using a control before it's loaded. 2. Calling APIs after the window closed. 3. Activating the window twice. | Defer to `Loaded`; check `IsLoaded`; guard against double `Activate`. | Keep window lifetimes simple. |
| **0x80004005** "Unspecified error" / "E_FAIL" with "Error HRESULT E_FAIL has been returned from a call to a COM component." | Generic. | Layout cycle, bad template, invalid property value. | Look at the stowed exception text in the debugger's Output; bisect recent XAML changes. | Small changes, run often. |
| **0x802B000A** "Layout cycle detected. Layout could not complete." | Measure/arrange keeps invalidating. | `SizeChanged` handler that changes size; binding width to `ActualWidth` of itself. | Remove size feedback loops. | Never set size inside `SizeChanged` unconditionally. |
| **0x80070490** "Element not found." | Lookup failed (resource, theme, setting). | Missing resource; `ApplicationData` settings key in unpackaged app. | See §6 identity notes. | Same. |
| **0x88000FA8** / **0x80070057** "The parameter is incorrect." | Bad argument to a WinRT API. | Invalid URI, out-of-range values, wrong enum. | Validate inputs; the doc page for the API lists the conditions. | None. |
| Mica/Acrylic backdrop not showing | Not an error; the backdrop silently falls back. | 1. Windows 10 (Mica is Windows 11 only). 2. A `Background` set on the root grid hides it. 3. Battery saver / transparency effects off. | `SystemBackdrop = new MicaBackdrop();` and `Background="Transparent"` on the root; check `MicaController.IsSupported()`. | [[Modern Windows Look and Fluent Design]]. |
| Title bar customisation ignored | `ExtendsContentIntoTitleBar` without `SetTitleBar`. | Missing drag region. | `ExtendsContentIntoTitleBar = true; SetTitleBar(AppTitleBar);`. | Template title bar component. |

Not run — check before use.
```csharp
// WinUI 3 desktop: pickers need the window handle.
var picker = new Windows.Storage.Pickers.FileOpenPicker();
picker.FileTypeFilter.Add(".json");
var hwnd = WinRT.Interop.WindowNative.GetWindowHandle(App.MainWindow);
WinRT.Interop.InitializeWithWindow.Initialize(picker, hwnd);
var file = await picker.PickSingleFileAsync(); // null if the user cancels

// ContentDialog needs a XamlRoot.
var dialog = new ContentDialog { Title = "Delete profile?", PrimaryButtonText = "Delete", CloseButtonText = "Cancel" };
dialog.XamlRoot = App.MainWindow.Content.XamlRoot;
var result = await dialog.ShowAsync();
```

---

## 8. DPI, rendering, CPU and tray problems

| Symptom | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **Blurry text/UI on a 150% screen or after moving to another monitor** | Windows is bitmap-stretching the app. | 1. App isn't Per-Monitor V2 DPI aware. 2. WinForms/Win32 interop window inside WPF. 3. Raster icons scaled up. | WPF on .NET is per-monitor aware by default for the main window, but set it explicitly in `app.manifest` (below); use vector icons (Path/`FontIcon`) or multi-size `.ico`. For WinForms add `<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>`. | Test at 100%, 150% and 200% on two monitors. See [[Accessibility for Desktop Apps]]. |
| **Fuzzy text or 1px lines in WPF** | Sub-pixel layout positions. | Fractional margins, transforms, `Effect`s. | `UseLayoutRounding="True"` on the root; `TextOptions.TextFormattingMode="Display"` for small text; `SnapsToDevicePixels` for borders. | Set on the window style once. |
| **High CPU/GPU while the app is idle** | Something renders every frame. | 1. `RepeatBehavior="Forever"` storyboard (spinner, pulsing glow) still running when hidden or minimised. 2. `DropShadowEffect`/`BlurEffect` on large or animated elements (software-rendered per frame). 3. Animating `Width`/`Height`/`Margin` (layout each frame) instead of `RenderTransform`/`Opacity`. 4. `DispatcherTimer` at 16 ms updating bindings. 5. GIF control. | Stop storyboards on `IsVisibleChanged`/minimise; animate `RenderTransform` and `Opacity` only; cache effects with `CacheMode="BitmapCache"` or bake shadows into images; lower `Timeline.DesiredFrameRate="30"`; throttle timers to what users can see. | Rule: nothing animates while hidden. Check with Task Manager GPU column and WPF Performance Suite / PerfView. See [[Motion and Micro-interactions]]. |
| **Memory grows over hours** | A leak. | 1. Event handler on a long-lived object (static event, singleton service) never removed. 2. `DispatcherTimer` never stopped (it roots its handler). 3. Bindings to non-INPC objects (WPF holds `PropertyDescriptor` references). 4. Images loaded without `CacheOption = OnLoad` + `Freeze()`. | Unsubscribe in `Unloaded`/`Closed`; use `WeakReferenceMessenger`; stop timers; implement INPC on bound objects. | Snapshot heap before/after opening and closing a window 10 times. [[Profiling CPU and Memory]]. |
| **Tray icon disappears after Explorer crashes or restarts** | The taskbar was recreated and forgot your icon. | You never re-add the icon when the `TaskbarCreated` message arrives. | Register `RegisterWindowMessage("TaskbarCreated")` and re-add the icon (`Shell_NotifyIcon(NIM_ADD, …)`) when it arrives. WinForms `NotifyIcon` handles this itself; H.NotifyIcon handles it too (**unverified** for all versions); hand-rolled P/Invoke code often doesn't. | Test by killing `explorer.exe` and restarting it. See [[Tray Utilities and Background Helpers Build Guide]]. |
| **Ghost tray icon stays after the app exits** (vanishes on mouse-over) | Icon not removed on exit. | Process killed or exited without `NIM_DELETE` / `notifyIcon.Dispose()`. | Dispose the icon in `Exit`/`OnExit` and in crash handlers. | Single `Shutdown()` path that disposes it. |
| **Tray icon blurry or wrong size** | A single-size icon scaled. | 32×32 only. | Provide a multi-resolution `.ico` (16, 20, 24, 32, 40, 48) and load with the system small-icon size for the current DPI. | Icon pipeline: [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]. |
| **Window opens off-screen** | Saved position is on a monitor that's gone. | Restoring saved `Left`/`Top` blindly. | Validate against `Screen`/`DisplayArea` work areas before restoring. | [[Window Management for Desktop Apps]]. |
| **Hotkey registration fails** ("RegisterHotKey failed", Win32 error 1409 ERROR_HOTKEY_ALREADY_REGISTERED) | Another app owns that hotkey. | Common combos (Ctrl+Shift+S etc.). | Tell the user and let them rebind. | [[Hotkeys, Audio, Input and RGB]]. |

Not run — check before use.
```xml
<!-- app.manifest: Per-Monitor V2 DPI awareness for WPF/WinForms -->
<application xmlns="urn:schemas-microsoft-com:asm.v3">
  <windowsSettings>
    <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
    <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
    <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>
  </windowsSettings>
</application>
```

---

## 9. Crashes with no message

| Symptom | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| App closes instantly, no dialog | Unhandled exception before any handler, or in a background thread. | Exception in `App` constructor/`OnStartup`, static initialiser, or `async void`. | Check Event Viewer → Windows Logs → Application (".NET Runtime" error 1026 has the stack). Add global handlers (below). | Global handlers + file logging from the first line of `OnStartup`. See [[Logging and Telemetry for Desktop Apps]]. |
| WinUI app closes, Event Viewer shows `0xc000027b` in `Microsoft.UI.Xaml.dll` | Stowed exception in WinUI. | XAML/runtime error not surfaced. | `UnhandledException += (s, e) => Log(e.Exception);` in `App`; reproduce with the debugger attached and "break on all CLR exceptions". | Same. |
| Works in debug, crashes in release/published | Different build output. | Trimming, single-file paths, missing `resources.pri`, missing native DLL. | See §6 and [[Errors and Fixes - .NET Build and Runtime]] §10. | Test the published build on a clean VM. |

Not run — check before use.
```csharp
// WPF App.xaml.cs
protected override void OnStartup(StartupEventArgs e)
{
    DispatcherUnhandledException += (_, args) => { Log.Fatal(args.Exception, "UI thread"); args.Handled = true; ShowCrashDialog(args.Exception); };
    AppDomain.CurrentDomain.UnhandledException += (_, args) => Log.Fatal(args.ExceptionObject as Exception, "Non-UI thread");
    TaskScheduler.UnobservedTaskException += (_, args) => { Log.Error(args.Exception, "Unobserved task"); args.SetObserved(); };
    base.OnStartup(e);
}
```

## 10. More errors (added 2026-11-28)

Same format as above. Written from knowledge on 2026-11-28; search by the code or the most distinctive words, since wording varies slightly between .NET and Windows App SDK versions.

### WPF XAML, resources and controls

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **InvalidOperationException** "Cannot set a property on object '`#FF1E90FF`' because it is in a read-only state." | You changed a frozen `Freezable` (brush, geometry, transform). | 1. Brush taken from a `ResourceDictionary` (resources are frozen when shared). 2. `brush.Freeze()` earlier for performance. | Clone it: `var b = brush.Clone(); b.Color = …; element.Background = b;` | Treat resource brushes as read-only; define a separate brush for anything you animate or edit. |
| **InvalidOperationException** "Cannot animate the 'Color' property on a 'System.Windows.Media.SolidColorBrush' because the object is sealed or frozen." | Storyboard targets a frozen brush. | 1. `Background="{StaticResource AccentBrush}"` then animating `Background.Color`. | Give the element its own brush (`<Border.Background><SolidColorBrush Color="{StaticResource AccentColor}"/></Border.Background>`) and animate that. | Store colours as `Color` resources, brushes per element when animated. |
| **ArgumentException** "'Value' property was already registered by 'VolumeSlider'." | The same DependencyProperty name was registered twice on one type. | 1. Copy-pasted `DependencyProperty.Register("Value", …)` for two properties. 2. Registering in an instance constructor instead of a static field. | Each DP gets a unique name and a `public static readonly DependencyProperty` field. | Use a snippet (`propdp`) or a source generator for DPs. |
| **InvalidOperationException** "Cannot set Owner property to a Window that has not been shown previously." | You set `dialog.Owner` to a window that was never shown. | 1. Tray app with a hidden main window. 2. Opening a dialog during `App.OnStartup` before `MainWindow.Show()`. | Leave `Owner` null and use `WindowStartupLocation="CenterScreen"`, or show the owner first. | Tray apps: create windows on demand; don't rely on `Application.MainWindow`. |
| **MC3089** "The object 'Border' already has a child and cannot add 'TextBlock'. 'Border' can accept only one child." | A single-child control got two children. | 1. Two elements inside `Border`, `Button`, `ScrollViewer` or `Window`. | Wrap them in a `Grid` or `StackPanel`. | Know the one-child controls: `Border`, `ContentControl` and everything derived from it. |
| **MC3000** "'Name cannot begin with the '<' character, hexadecimal value 0x3C.' XML is not valid." (or any "XML is not valid") | The XAML file isn't well-formed XML. | 1. Unclosed tag or attribute quote. 2. Bad merge conflict markers left in the file. 3. `&` not escaped as `&amp;`. | Go to the line/column given; fix the XML. | Format XAML with XAML Styler; never resolve merges in XAML without opening the file. |
| **CS0263** "Partial declarations of 'MainWindow' must not specify different base classes" | XAML root element and code-behind disagree. | 1. Changed `<Window>` to `<UserControl>` (or to a custom base) in XAML only. | Make the code-behind base class match the XAML root, or remove it from the code-behind (`public partial class MainWindow`). | Change both files together; in WinUI the same applies to `Page`/`Window`. |
| "System.Windows.Data Error: 4 : Cannot find source for binding with reference 'ElementName=VolumeSlider'." | `ElementName` lookup failed. | 1. Target is in a different name scope (inside a `DataTemplate`, `ContextMenu`, `ToolTip` or another `UserControl`). 2. Typo. | Bind through the view model instead, or use `{x:Reference VolumeSlider}` (no cycles allowed) for out-of-tree elements. | Prefer view-model bindings over element-to-element across templates. |
| "System.Windows.Data Error: 17 : Cannot get 'Item[]' value (type 'Object') from 'Profiles' (type 'ObservableCollection`1'). … ArgumentOutOfRangeException" | Indexer binding (`Profiles[0]`) on an empty or shorter list. | 1. Binding to `[0]` before data loads. | Expose a `SelectedProfile` property instead of indexing in XAML; add `FallbackValue`. | No index bindings on lists that can change. |
| **InvalidCastException** "Unable to cast object of type 'MS.Internal.NamedObject' to type 'MyApp.ProfileViewModel'." (DataContext shows `{DisconnectedItem}`) | A recycled or removed item container still runs bindings or event handlers. | 1. Virtualised `ListBox`/`DataGrid` with item removed while a command or converter runs. 2. Converter casts `value` without a type check. | In converters and handlers use `if (value is ProfileViewModel vm)`; ignore `BindingOperations.DisconnectedSource`. | Never hard-cast `DataContext` or converter inputs. |
| **COMException** "UCEERR_RENDERTHREADFAILURE (Exception from HRESULT: 0x88980406)" | WPF's render thread crashed, nearly always in the GPU driver. | 1. Old or buggy graphics driver. 2. GPU reset during a game (TDR). 3. Remote desktop/virtual GPU. | Update the GPU driver; as a last resort for affected users, a setting that sets `RenderOptions.ProcessRenderMode = RenderMode.SoftwareOnly` at start-up. | Log GPU model and driver version in crash reports (see [[Logging and Telemetry for Desktop Apps]]). Gaming utilities see this more because games reset the GPU. |
| **Win32Exception** "Not enough quota is available to process this command." (from `HwndTarget` or `MediaContext`) | The window message queue or a USER/GDI quota filled up. | 1. Thousands of `Dispatcher.BeginInvoke` calls in a tight loop (e.g. one per sensor reading). 2. GDI/USER handle leak (icons, bitmaps). | Batch UI updates (update at most every 50–100 ms), dispose `System.Drawing.Icon`/`Bitmap` objects. | Watch "GDI objects" and "USER objects" columns in Task Manager during a long run. |

### WPF and MVVM toolkit build diagnostics

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **MVVMTK0034** "The field MyApp.SettingsViewModel._volume is annotated with [ObservableProperty] and should not be directly referenced (use the generated property instead)" | Code writes the backing field, so no change notification fires. | 1. `_volume = 0.5;` in a method. | Use the generated property: `Volume = 0.5;`. | Treat this warning as an error. |
| **MVVMTK0045** "The field … using [ObservableProperty] will generate code that is not AOT compatible in WinRT scenarios (such as UWP XAML and WinUI 3 apps), and a partial property should be used instead" | WinUI + CommunityToolkit.Mvvm 8.4+: field-based generation isn't AOT/trim-safe. | 1. Old `[ObservableProperty] private double _volume;` style. | Switch to partial properties: `[ObservableProperty] public partial double Volume { get; set; }` (needs C# 13+, `LangVersion preview` on older SDKs). | Use partial properties in all new WinUI view models. |
| **WPF0001** "'System.Windows.Application.ThemeMode' is for evaluation purposes only and is subject to change or removal in future updates. Suppress this diagnostic to proceed." | The WPF Fluent theme API (.NET 9+) is still marked experimental. | 1. Setting `ThemeMode="System"` in `App.xaml` or code. | Suppress deliberately: `<NoWarn>$(NoWarn);WPF0001</NoWarn>`, and test on Windows 10 and 11. | Wrap theme switching in one place so an API change is a one-file fix. Status in .NET 10 is **unverified**. |

### WinUI 3 and Windows App SDK

| HRESULT / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **WMC1110** "Invalid binding path 'Volume' : Property 'Volume' not found on type 'MainWindow'." | `x:Bind` is compiled against the page/window, not the DataContext. | 1. `{x:Bind Volume}` where `Volume` lives on the view model. 2. Property is private or a field. | Expose `public MainViewModel ViewModel { get; }` on the page and bind `{x:Bind ViewModel.Volume, Mode=OneWay}`. | Remember `x:Bind` defaults to `OneTime`; add `Mode=OneWay` for changing values. |
| **WMC0001** "Unknown type 'Badge' in XML namespace 'using:MyApp.Controls'" | WinUI XAML compiler can't find a type. | 1. Wrong `using:` namespace. 2. Control in another project not referenced. 3. Build order. | Fix `xmlns:controls="using:MyApp.Controls"`; reference the project. | Keep controls in the same project until they need sharing. |
| **COMException** "Cannot change thread mode after it is set. (0x80010106 (RPC_E_CHANGED_MODE))" | COM was initialised as MTA but code needs STA (or vice versa). | 1. Calling `CoInitializeEx` yourself. 2. A worker thread creating an STA-only COM object (some shell/clipboard APIs). 3. Missing `[STAThread]` on a custom `Main`. | Create STA-only objects on the UI thread or a dedicated `Thread` with `SetApartmentState(ApartmentState.STA)`. | Don't call `CoInitialize*` in .NET; the runtime does it. |
| **InvalidCastException / COMException** "No such interface supported (0x80004002 (E_NOINTERFACE))" | A WinRT/COM object doesn't implement the interface you cast to. | 1. Casting to `IInitializeWithWindow` with a classic `(IInitializeWithWindow)obj` cast in .NET 5+ (CsWinRT needs `As<T>()`). 2. Calling a packaged-only API unpackaged. | Use `WinRT.Interop.InitializeWithWindow.Initialize(picker, hwnd)` or `obj.As<IMyInterface>()`. | Use the helper classes in `WinRT.Interop` rather than raw COM casts. |
| **NETSDK1135** "SupportedOSPlatformVersion 10.0.19041.0 cannot be higher than TargetPlatformVersion 7.0." | The TFM has no Windows version, so the target platform defaults low. | 1. `net10.0-windows` with `<SupportedOSPlatformVersion>10.0.19041.0</SupportedOSPlatformVersion>`. | Use `net10.0-windows10.0.19041.0` (or newer) as the TFM. | Copy the TFM from [[Template - WinUI 3 App]]. |
| Build error "WindowsAppSDKSelfContained requires a supported Windows architecture." | Self-contained Windows App SDK needs a concrete platform. | 1. `AnyCPU` build. 2. No `RuntimeIdentifier`/`Platform`. | Set `<Platforms>x64;ARM64</Platforms>` and `<RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>`, build with `-p:Platform=x64`. | Never build WinUI as AnyCPU. |

---

## Worked example

**Situation:** an example WPF audio-switcher tray app's settings window opens blank and the Output window shows several errors after a refactor that moved the slider into a `UserControl` and loaded profiles on a background thread.

1. **Turn on detail.** Debug → Windows → **XAML Binding Failures**, and in Exception Settings tick *Common Language Runtime Exceptions*. Run again.
2. **First exception:** `InvalidOperationException: The calling thread cannot access this object because a different thread owns it.` The profile loader sets `Profiles.Add(...)` from `Task.Run`. Fix: load data on the worker, then add on the UI thread:
   Not run — check before use.
   ```csharp
   var loaded = await Task.Run(() => store.LoadAsync(ct));   // no UI objects touched here
   Profiles.Clear();
   foreach (var p in loaded.Profiles) Profiles.Add(new ProfileViewModel(p));   // back on the UI thread after await
   ```
3. **Binding failure:** `Error: 40 … 'Volume' property not found on 'object' ''SettingsViewModel'`. The property moved to `SelectedProfile`. Fix the path to `SelectedProfile.Volume`.
4. **Binding failure:** `Error: 4 : Cannot find source for binding with reference 'ElementName=VolumeSlider'` — the slider is now inside the `UserControl`, a separate name scope. Replace the element binding with a view-model property (§10).
5. **Crash on hover:** `Cannot set a property on object '`#FF1E90FF`' because it is in a read-only state` — the new hover code changes `AccentBrush.Color`. Clone the brush, or better, use a `VisualState` with its own brush.
6. **Verify.** Binding failures panel empty, no first-chance exceptions on open/close, and the window still opens correctly after toggling dark mode and moving it to the second monitor (150 % scaling).
7. **Record** any new message here with [[#How to add a new error]].

## What great looks like
Added 2026-12-01. How to use this catalogue well, and what a good fix leaves behind:

- [ ] The exact error text (or HRESULT) was searched here first, including the inner exception of `XamlParseException`.
- [ ] The fix addresses the cause named in the entry, not the symptom (no blanket `try/catch` around `InitializeComponent`).
- [ ] Binding errors are at zero in the XAML Binding Failures window / debug output before shipping.
- [ ] Every Dispatcher fix uses the UI thread API for the framework (`Dispatcher` in WPF, `DispatcherQueue` in WinUI).
- [ ] A regression check exists: a view-model unit test, a UI automation smoke test, or a startup test for packaging issues.
- [ ] New errors found while building are added to this note with symptom, cause, fix and prevention.
- [ ] Windows App SDK version noted in any new entry (behaviour changes between versions).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Treating WPF and WinUI fixes as interchangeable | Different namespaces, dispatcher and binding engines | Check which framework the entry is for |
| Swallowing `XamlParseException` | Real cause (missing resource, bad converter) hidden | Read `InnerException` and the line/position |
| "Fixing" cross-thread errors with `Task.Run` | Moves the problem | Marshal to the UI thread or use `IProgress<T>` |
| Changing `TargetFramework` or SDK versions to make an error go away | New, worse errors | Fix the reported mismatch exactly |
| Adding `x:Name` and code-behind to fix a binding | Breaks MVVM and testability | Fix the binding path, `DataContext` or `x:Bind` mode |
| Ignoring DPI warnings | Blurry UI at 150%+ | Per-monitor v2 manifest and vector icons |
| Guessing HRESULT meanings | Wrong fix | Look up the code (entries here, or `certutil -error 0x...`) |

## Pitfalls
- **Ignoring the Output window.** WPF binding errors never throw. Open the XAML Binding Failures panel every time something "just doesn't show".
- **Reading the outer XamlParseException only.** The line number often points at the window's root tag. The cause is in `InnerException`.
- **Fixing cross-thread errors with `Dispatcher.Invoke` everywhere.** It works but hides a design problem and can deadlock. Prefer `await` and returning data from workers.
- **`ConfigureAwait(false)` in view models.** Correct for libraries, wrong for UI code.
- **Shipping unpackaged WinUI without the runtime.** It works on your dev machine because Visual Studio installed it.
- **Animating layout properties.** Width/Height/Margin animations relayout the whole tree every frame. Animate transforms and opacity.
- **Leaving animations running in a hidden tray window.** Users notice fans and battery drain and uninstall.
- **Hand-rolled tray icons without `TaskbarCreated` handling.** The icon silently vanishes after Explorer restarts, and users think the app died.
- **Editing resource brushes in code.** Shared resources are frozen; clone before changing (see §10).

## How to add a new error

Only add an entry **after the fix worked**. Copy the row format of the matching section:

```text
| **ExceptionType or CODE** "exact message, with your names swapped for placeholders" | What it means. | 1. Most common cause. 2. Next. | The fix (exact XAML/property/code). | How to stop it recurring. |
```

- **Where:** XAML parse/resources → §1, build/designer (MC, XDG, XLS, CS) → §2, binding output → §3, threading → §4, WPF controls → §5, WinUI start-up → §6, WinUI HRESULTs → §7, DPI/CPU/tray → §8, silent crashes → §9. Plain .NET exceptions go in [[Errors and Fixes - .NET Build and Runtime]]; MSIX/signing in [[Errors and Fixes - Git, CI and Windows Packaging]].
- Search the code or HRESULT first (`0x8…`); add a cause to an existing row instead of duplicating it.
- Include the `InnerException` message for `XamlParseException` entries — that's what people search for.
- Unconfirmed fixes go under [[#Unverified / changes fast]]. Bump the count in `summary` and [[AI Build Kit MOC]].

## FAQ

**My binding does nothing and nothing throws — where is the error?** In the Output window / XAML Binding Failures panel. Add `PresentationTraceSources.TraceLevel=High` to that one binding for a step-by-step trace.

**How do I find the real cause of a XamlParseException?** Look at `InnerException` (sometimes two levels down) and the line/position in the message. Breaking on all CLR exceptions stops at the original throw.

**`Dispatcher.Invoke` or `InvokeAsync`?** `InvokeAsync` (or simply `await` from the UI thread so the continuation returns there). `Invoke` blocks the caller and can deadlock if the UI thread is waiting on that caller.

**Why does my WinUI app work in Visual Studio but not on a friend's PC?** Visual Studio installed the Windows App Runtime for you. Ship self-contained (`WindowsAppSDKSelfContained`) or install the runtime with your installer (§6).

**What does 0xc000027b in Event Viewer mean?** A stowed exception inside WinUI — an unhandled error the XAML framework rethrew. Log `Application.UnhandledException` and reproduce with the debugger (§7, §9).

**Is the WPF Fluent theme ready for production?** It works from .NET 9 but the API is flagged experimental (WPF0001). Fine for a personal tray app; for a paid app, keep a fallback to the classic theme and test both.

**How do I stop the tray icon vanishing?** Handle the `TaskbarCreated` registered message and re-add the icon (H.NotifyIcon does this; test by restarting Explorer). See §8 and [[Tray Startup Single Instance and Hotkeys]].

**My UI is blurry on one monitor only — why?** The app isn't PerMonitorV2 DPI-aware, so Windows bitmap-stretches it when it moves to a monitor with a different scale. Add the manifest from [[Cookbook - Win32 and P-Invoke for Desktop Apps]].

## Unverified / changes fast
- Windows App SDK versions move every few months; exact runtime version strings, the 0x80670016 cause, and the new `Microsoft.Windows.Storage.Pickers` API version are **unverified**.
- WinUI trimming/AOT and single-file support in current SDKs is **unverified**.
- Whether H.NotifyIcon handles `TaskbarCreated` in every version is **unverified**; test it by restarting Explorer.
- MSB3073 XamlCompiler error reporting may be better in newer SDKs (**unverified**).
- §10 entries were written from knowledge on 2026-11-28, not reproduced. MVVMTK0045 wording, WPF0001 still being experimental in .NET 10, and the exact "WindowsAppSDKSelfContained requires a supported Windows architecture" text are **unverified**.

## Real-world references

- [[Reference Repos - Windows Desktop Apps]] — WPF and WinUI apps whose issue trackers document many of these errors.
- [[UI Component Behaviour Specs - Inputs and Selection]] — how list and input controls should behave once the errors are fixed.
- [[Official Documentation Directory]] — WPF, WinUI and Windows App SDK doc roots.
- microsoft/microsoft-ui-xaml issues (search the HRESULT) — https://github.com/microsoft/microsoft-ui-xaml/issues
- dotnet/wpf issues — https://github.com/dotnet/wpf/issues
- CommunityToolkit.Mvvm diagnostics and docs — https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/
- Windows App SDK release notes — https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels

## Sources
- MddBootstrapInitialize docs and Q&A on bootstrap failures: https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/win32/mddbootstrap/nf-mddbootstrap-mddbootstrapinitialize and https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/tutorial-unpackaged-deployment (search results checked 2026-11; 0x80670016 cause from Q&A, not official).
- Windows App SDK deployment guide (self-contained): https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/self-contained-deploy/deploy-self-contained-apps (reference; not fetched, 2026-11).
- WPF data binding troubleshooting: https://learn.microsoft.com/en-us/dotnet/desktop/wpf/data/ (reference; not fetched, 2026-11).
- High DPI desktop development: https://learn.microsoft.com/en-us/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows (reference; not fetched, 2026-11).
- Shell_NotifyIcon and TaskbarCreated: https://learn.microsoft.com/en-us/windows/win32/api/shellapi/nf-shellapi-shell_notifyiconw (reference; not fetched, 2026-11).
- MSIX deployment codes used in DEP0700 rows: https://learn.microsoft.com/en-us/windows/win32/appxpkg/troubleshooting (fetched 2026-11-28).

## Related
- [[Errors and Fixes - .NET Build and Runtime]] · [[Errors and Fixes - Git, CI and Windows Packaging]]
- [[MVVM and Dependency Injection]] · [[Testing MVVM View Models]] · [[Concurrency Models - .NET, TypeScript, Python and Luau]]
- [[Windows Desktop Stack Picks]] · [[Modern Windows Look and Fluent Design]] · [[Window Management for Desktop Apps]]
- [[Tray Startup Single Instance and Hotkeys]] · [[Tray Utilities and Background Helpers Build Guide]]
- [[Performance and Startup Time for Desktop Apps]] · [[Profiling CPU and Memory]] · [[Logging and Telemetry for Desktop Apps]]
- [[Debugging Techniques]] · [[Bug Triage Repro and Crash Dumps]]

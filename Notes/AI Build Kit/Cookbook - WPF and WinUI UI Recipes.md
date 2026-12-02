---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, csharp, wpf, winui, xaml, mvvm, cookbook]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "49 copy-paste WPF and WinUI 3 recipes for .NET 10 / C# 14 MVVM apps: observable view models, converters, behaviours, light/dark/Fluent theming, Mica, dialog services, async commands with busy and cancel, INotifyDataErrorInfo validation, virtualised and filtered lists, drag and drop, shortcuts, animations with reduced motion, tray flyout positioning, custom title bars, localisation and accessibility, plus slider live-preview with commit, debounced search, window placement, InfoBar notices and a friendly global error handler."
use-when: ["building the UI layer of a WPF or WinUI 3 desktop app with MVVM", "adding dark mode, Mica or a custom title bar", "wiring dialogs, async commands and validation without code-behind spaghetti", "making a tray flyout appear in the right place on any monitor and DPI", "making a desktop app keyboard-, screen-reader- and translation-friendly", "an AI assistant needs a correct XAML pattern instead of guessing"]
stack: [csharp, dotnet, dotnet-10, wpf, winui3, xaml, communitytoolkit-mvvm]
level: intermediate
---

# Cookbook - WPF and WinUI UI Recipes

> [!summary] TL;DR
> - View models use **CommunityToolkit.Mvvm** (`[ObservableProperty]` on `partial` properties, `[RelayCommand]` with `CancellationToken`, `ObservableValidator`). A no-package fallback is given for each.
> - **Brushes are `DynamicResource`** so light/dark swaps work at runtime. WPF on .NET 9+ also has the Fluent `ThemeMode` (still marked experimental, `WPF0001`, in .NET 10).
> - Dialogs, pickers and message boxes go behind an **`IDialogService`**, so view models stay testable ([[Testing MVVM View Models]]).
> - Lists stay **virtualised**: no `ListBox` inside a `StackPanel` or `ScrollViewer`, `VirtualizationMode="Recycling"`, and bulk updates raise one `Reset`.
> - Tray flyouts are positioned in **physical pixels** with `SetWindowPos` on the monitor under the cursor, then shown, then hidden on `Deactivated`.
> - Every icon-only control gets **`AutomationProperties.Name`**, status text uses **live regions**, and animations check the user's **reduce-motion** setting.
> - **5 recipes added later on 2026-11-28 are not build-checked:** see [[#More recipes (added 2026-11-28, not build-checked)]].

## Use this note when

- You're writing XAML and view models and want a known-good pattern for the common UI jobs.
- You're switching between WPF and WinUI 3 and need the equivalent API on the other side.

Read instead: [[MVVM and Dependency Injection]] for app structure, [[Windows Desktop Stack Picks]] for choosing WPF vs WinUI, [[Cookbook - Win32 and P-Invoke for Desktop Apps]] for the native calls used here (DWM, monitors, DPI), [[Cookbook - CSharp Everyday Tasks]] for non-UI code, [[Errors and Fixes - WPF and WinUI]] when something already broke, [[Template - WPF Tray Utility]] for a whole starter project.

## Recipes in this note

- **View models:** [[#Observable view model with CommunityToolkit.Mvvm]] · [[#Observable base class without a package]]
- **Converters:** [[#Bool to Visibility converter]] · [[#Converter as a markup extension]] · [[#Multi-value converter]] · [[#WinUI converters and x:Bind functions]]
- **Behaviours:** [[#Attached behaviour - select all on focus]] · [[#Event to command with XAML Behaviors]] · [[#Enter key runs a command]]
- **Theming:** [[#WPF Fluent ThemeMode]] · [[#Swap light and dark resource dictionaries]] · [[#Follow the Windows light or dark setting]] · [[#WinUI theme switching and caption buttons]] · [[#WinUI Mica or Acrylic backdrop]]
- **Dialogs:** [[#Dialog service interface]] · [[#WPF dialog service]] · [[#WinUI ContentDialog]] · [[#File and folder pickers]]
- **Commands and busy state:** [[#Async command with busy and cancel]] · [[#Busy overlay shared by several commands]] · [[#Async command without a package]]
- **Validation:** [[#Validation with ObservableValidator]] · [[#Show validation errors in WPF]]
- **Lists:** [[#Virtualised lists that stay fast]] · [[#Filter and sort with ICollectionView]] · [[#Replace a big collection in one update]] · [[#Update collections from background threads]]
- **Drag and drop:** [[#Drop files on a WPF window]] · [[#Reorder list items by dragging]] · [[#Drop files in WinUI 3]]
- **Keyboard:** [[#Keyboard shortcuts in WPF]] · [[#Keyboard accelerators in WinUI]]
- **Animation:** [[#Fade and slide in]] · [[#Respect reduce motion]]
- **Tray flyout:** [[#Position a flyout above the tray]] · [[#Hide the flyout when it loses focus]]
- **Title bar:** [[#Custom title bar in WPF with WindowChrome]] · [[#Custom title bar in WinUI 3]]
- **Localisation:** [[#Resx strings in XAML]] · [[#Switch language at runtime]] · [[#Format bindings in the user's culture]]
- **Accessibility:** [[#Names, help text and headings]] · [[#Announce status changes]] · [[#High contrast and keyboard focus]]
- **More (not build-checked):** [[#Slider with live preview and commit on release]] · [[#Debounced search box]] · [[#Remember window size and position safely]] · [[#WinUI InfoBar for inline notices]] · [[#Friendly global error handler]]

## View models

### Observable view model with CommunityToolkit.Mvvm
Use when writing any view model; the source generator removes the `INotifyPropertyChanged` boilerplate.

Compiled with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built, not run); only names changed since — re-build before use.
```csharp
// package: CommunityToolkit.Mvvm (8.4+ for partial properties)
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

public sealed partial class ProfileViewModel : ObservableObject
{
    public ProfileViewModel(IProfileService profiles)
    {
        _profiles = profiles;
        Name = "";              // defaults here run OnXxxChanged; an initialiser (`= "";`) also compiles on C# 14 but skips the hooks
        Volume = 50;
    }
    private readonly IProfileService _profiles;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(Summary))]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    public partial string Name { get; set; }

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(Summary))]
    public partial int Volume { get; set; }

    public string Summary => $"{Name} at {Volume}%";

    partial void OnVolumeChanged(int value) => _profiles.Preview(value);   // generated hook

    private bool CanSave() => !string.IsNullOrWhiteSpace(Name);

    [RelayCommand(CanExecute = nameof(CanSave))]
    private Task SaveAsync(CancellationToken ct) => _profiles.SaveAsync(new(Name, Volume), ct);   // generates SaveCommand
}
```
- The class must be `partial`, and so must each `[ObservableProperty]` property. Older toolkit versions use `[ObservableProperty] private string _name;` fields instead; don't mix styles in one class.
- `OnXxxChanged` runs on whatever thread set the property. Set bound properties from the UI thread.

### Observable base class without a package
Use when you can't take a dependency (tiny tools, samples).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.ComponentModel;
using System.Runtime.CompilerServices;

public abstract class Observable : INotifyPropertyChanged
{
    public event PropertyChangedEventHandler? PropertyChanged;

    protected bool Set<T>(ref T storage, T value, [CallerMemberName] string? name = null)
    {
        if (EqualityComparer<T>.Default.Equals(storage, value)) return false;
        storage = value;
        Raise(name);
        return true;
    }

    protected void Raise([CallerMemberName] string? name = null) => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
}

public sealed class SettingsViewModel : Observable
{
    public string Theme { get; set => Set(ref field, value); } = "System";          // C# 14 'field'
    public bool StartWithWindows { get; set { if (Set(ref field, value)) Raise(nameof(StartupLabel)); } }
    public string StartupLabel => StartWithWindows ? "Starts at sign-in" : "Manual start";
}
```
- Cache `PropertyChangedEventArgs` instances if a property changes thousands of times a second (telemetry), or throttle updates to ~10 per second instead.

## Converters

### Bool to Visibility converter
Use when showing or hiding elements from a `bool` in WPF.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Globalization;
using System.Windows;
using System.Windows.Data;

[ValueConversion(typeof(bool), typeof(Visibility))]
public sealed class BoolToVisibilityConverter : IValueConverter
{
    public bool Invert { get; set; }
    public bool UseHidden { get; set; }          // keep layout space

    public object Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
    {
        bool flag = value is true;
        if (Invert) flag = !flag;
        return flag ? Visibility.Visible : (UseHidden ? Visibility.Hidden : Visibility.Collapsed);
    }

    public object ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) =>
        value is Visibility v ? (v == Visibility.Visible) ^ Invert : Binding.DoNothing;
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Window.Resources>
  <local:BoolToVisibilityConverter x:Key="BoolToVis" />
  <local:BoolToVisibilityConverter x:Key="InverseBoolToVis" Invert="True" />
</Window.Resources>
<TextBlock Text="No profiles yet" Visibility="{Binding HasProfiles, Converter={StaticResource InverseBoolToVis}}" />
```
- WPF ships `BooleanToVisibilityConverter` but it can't invert; this one can.
- Return `Binding.DoNothing` or `DependencyProperty.UnsetValue` for "no value", never `null` to a non-nullable target.

### Converter as a markup extension
Use when you don't want to declare converter resources in every window.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Globalization;
using System.Windows.Data;
using System.Windows.Markup;

public sealed class PercentConverter : MarkupExtension, IValueConverter
{
    private static readonly PercentConverter Instance = new();
    public override object ProvideValue(IServiceProvider serviceProvider) => Instance;

    public object Convert(object? value, Type t, object? p, CultureInfo culture) =>
        value is double d ? d.ToString("P0", culture) : "";
    public object ConvertBack(object? value, Type t, object? p, CultureInfo culture) =>
        value is string s && double.TryParse(s.TrimEnd('%', ' '), NumberStyles.Float, culture, out double d) ? d / 100 : Binding.DoNothing;
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<TextBlock Text="{Binding Saturation, Converter={local:PercentConverter}}" />
```
- Converters must be stateless if shared like this.

### Multi-value converter
Use when one value depends on several bindings (enable Save only if dirty and valid).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Globalization;
using System.Windows;
using System.Windows.Data;

public sealed class AllTrueConverter : IMultiValueConverter
{
    public object Convert(object?[] values, Type targetType, object? parameter, CultureInfo culture) =>
        values.All(v => v is true);   // UnsetValue (binding not ready yet) counts as false

    public object[] ConvertBack(object? value, Type[] targetTypes, object? parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Button Content="Apply">
  <Button.IsEnabled>
    <MultiBinding Converter="{StaticResource AllTrue}">
      <Binding Path="IsDirty" />
      <Binding Path="IsValid" />
    </MultiBinding>
  </Button.IsEnabled>
</Button>
```
- Prefer a computed view-model property (`CanApply`) over a multi-converter when the logic is app logic; it's testable.
- WinUI 3 has no `MultiBinding`; use an `x:Bind` function with several arguments.

### WinUI converters and x:Bind functions
Use when doing the same in WinUI 3, where the converter interface differs.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Data;

public sealed class InverseBoolConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, string language) => value is not true;
    public object ConvertBack(object value, Type targetType, object parameter, string language) => value is not true;
}

public static class Ui   // x:Bind can call static functions directly
{
    public static Visibility VisibleIf(bool value) => value ? Visibility.Visible : Visibility.Collapsed;
    public static Visibility VisibleIfAll(bool a, bool b) => a && b ? Visibility.Visible : Visibility.Collapsed;
    public static string Percent(int value) => $"{value}%";
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built, not run); only names changed since — re-build before use.
```xml
<TextBlock Text="{x:Bind local:Ui.Percent(ViewModel.Volume), Mode=OneWay}" />
<InfoBar Visibility="{x:Bind local:Ui.VisibleIfAll(ViewModel.IsDirty, ViewModel.IsValid), Mode=OneWay}" />
<ProgressRing IsActive="{x:Bind ViewModel.IsBusy, Mode=OneWay}" Visibility="{x:Bind ViewModel.IsBusy, Mode=OneWay}" />
```
- `x:Bind` converts `bool` to `Visibility` implicitly, so many converters aren't needed.
- `x:Bind` defaults to `Mode=OneTime`; forget `Mode=OneWay` and the UI never updates.

## Behaviours

### Attached behaviour - select all on focus
Use when a reusable bit of view logic belongs to a control, not a view model.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;

public static class TextBoxBehaviours
{
    public static readonly DependencyProperty SelectAllOnFocusProperty = DependencyProperty.RegisterAttached(
        "SelectAllOnFocus", typeof(bool), typeof(TextBoxBehaviours), new PropertyMetadata(false, OnChanged));

    public static bool GetSelectAllOnFocus(DependencyObject d) => (bool)d.GetValue(SelectAllOnFocusProperty);
    public static void SetSelectAllOnFocus(DependencyObject d, bool value) => d.SetValue(SelectAllOnFocusProperty, value);

    private static void OnChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        if (d is not TextBox tb) return;
        tb.GotKeyboardFocus -= OnFocus; tb.PreviewMouseLeftButtonDown -= OnMouseDown;
        if (e.NewValue is true) { tb.GotKeyboardFocus += OnFocus; tb.PreviewMouseLeftButtonDown += OnMouseDown; }
    }

    private static void OnFocus(object sender, KeyboardFocusChangedEventArgs e) => ((TextBox)sender).SelectAll();

    private static void OnMouseDown(object sender, MouseButtonEventArgs e)
    {
        var tb = (TextBox)sender;
        if (!tb.IsKeyboardFocusWithin) { tb.Focus(); e.Handled = true; }   // stop the click deselecting
    }
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<TextBox Text="{Binding Search, UpdateSourceTrigger=PropertyChanged}" local:TextBoxBehaviours.SelectAllOnFocus="True" />
```
- Unsubscribe before subscribing (as above) so toggling the property doesn't add duplicate handlers.

### Event to command with XAML Behaviors
Use when a view model must react to an event that has no `Command` property (`Loaded`, `SelectionChanged`, `Closing`).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- package: Microsoft.Xaml.Behaviors.Wpf -->
<Window xmlns:b="http://schemas.microsoft.com/xaml/behaviors">
  <b:Interaction.Triggers>
    <b:EventTrigger EventName="Loaded">
      <b:InvokeCommandAction Command="{Binding LoadCommand}" />
    </b:EventTrigger>
  </b:Interaction.Triggers>

  <ListBox ItemsSource="{Binding Profiles}">
    <b:Interaction.Triggers>
      <b:EventTrigger EventName="MouseDoubleClick">
        <b:InvokeCommandAction Command="{Binding OpenCommand}"
                               CommandParameter="{Binding SelectedItem, RelativeSource={RelativeSource AncestorType=ListBox}}" />
      </b:EventTrigger>
    </b:Interaction.Triggers>
  </ListBox>
</Window>
```
- Passing `EventArgs` to the view model (`PassEventArgsToCommand="True"`) drags UI types into it; pass the data you need instead.
- WinUI equivalent: `Microsoft.Xaml.Interactivity` via the CommunityToolkit behaviours package (**unverified** current package name), or just a one-line code-behind handler calling the command.

### Enter key runs a command
Use when pressing Enter in a search or unlock box should submit.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using System.Windows.Input;

public static class KeyCommands
{
    public static readonly DependencyProperty EnterCommandProperty = DependencyProperty.RegisterAttached(
        "EnterCommand", typeof(ICommand), typeof(KeyCommands), new PropertyMetadata(null, OnChanged));
    public static ICommand? GetEnterCommand(DependencyObject d) => (ICommand?)d.GetValue(EnterCommandProperty);
    public static void SetEnterCommand(DependencyObject d, ICommand? v) => d.SetValue(EnterCommandProperty, v);

    private static void OnChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        if (d is not UIElement el) return;
        el.KeyDown -= OnKeyDown;
        if (e.NewValue is not null) el.KeyDown += OnKeyDown;
    }

    private static void OnKeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key != Key.Enter || sender is not DependencyObject d) return;
        if (sender is System.Windows.Controls.TextBox tb) tb.GetBindingExpression(System.Windows.Controls.TextBox.TextProperty)?.UpdateSource();
        ICommand? cmd = GetEnterCommand(d);
        if (cmd?.CanExecute(null) == true) { cmd.Execute(null); e.Handled = true; }
    }
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<PasswordBox x:Name="Master" local:KeyCommands.EnterCommand="{Binding UnlockCommand}" />
```
- Push the text binding before executing, or the command sees the old value when `UpdateSourceTrigger` is `LostFocus`.
- `PasswordBox.Password` isn't bindable on purpose; pass the `PasswordBox` (or its `SecurePassword`) as the command parameter rather than adding a bindable password property. See [[Accessibility and UX of Security Apps]].

## Theming

### WPF Fluent ThemeMode
Use when you want the built-in Windows 11 look (Fluent styles, light/dark, accent) in WPF on .NET 9+.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- App.xaml: System follows the Windows setting; Light/Dark force one; None = classic Aero2 -->
<Application x:Class="YourApp.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             ThemeMode="System">
</Application>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;

public static class ThemeSwitcher
{
    public static void Set(string mode)   // "System" | "Light" | "Dark"
    {
#pragma warning disable WPF0001   // ThemeMode is experimental in .NET 9 and .NET 10
        Application.Current.ThemeMode = mode switch
        {
            "Light" => ThemeMode.Light,
            "Dark"  => ThemeMode.Dark,
            _       => ThemeMode.System
        };
#pragma warning restore WPF0001
    }
}
```
- The API carries `[Experimental("WPF0001")]` in .NET 10, so code access needs the pragma (or `<NoWarn>$(NoWarn);WPF0001</NoWarn>`); without it the build fails with **error** WPF0001. The `ThemeMode="System"` XAML attribute compiles with no diagnostic. It may change shape later.
- Windows can also set it per window (`Window.ThemeMode`). The designer may not preview it (**unverified**). Custom control templates you wrote earlier won't pick up Fluent styles automatically.

### Swap light and dark resource dictionaries
Use when you own the styles (brand colours, neon gaming look) and want runtime switching on any WPF version.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- Themes/Dark.xaml (Light.xaml has the same keys) -->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <SolidColorBrush x:Key="Brush.Background" Color="#FF15161B" />
  <SolidColorBrush x:Key="Brush.Surface"    Color="#FF1F2129" />
  <SolidColorBrush x:Key="Brush.Text"       Color="#FFF2F3F7" />
  <SolidColorBrush x:Key="Brush.Accent"     Color="#FF58CC02" />
</ResourceDictionary>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;

public static class Themes
{
    public static void Apply(bool dark)
    {
        var merged = Application.Current.Resources.MergedDictionaries;
        ResourceDictionary? old = merged.FirstOrDefault(d => d.Source?.OriginalString.Contains("/Themes/", StringComparison.Ordinal) == true);
        var next = new ResourceDictionary { Source = new Uri($"pack://application:,,,/YourApp;component/Themes/{(dark ? "Dark" : "Light")}.xaml") };
        merged.Add(next);                  // add first, then remove: avoids a frame with missing keys
        if (old is not null) merged.Remove(old);
        foreach (Window w in Application.Current.Windows) DwmTheme.Apply(w, dark);   // dark title bar, see Win32 cookbook
    }
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Border Background="{DynamicResource Brush.Surface}">
  <TextBlock Foreground="{DynamicResource Brush.Text}" Text="Profiles" />
</Border>
```
- Only `DynamicResource` updates at runtime; `StaticResource` is resolved once. Keep `StaticResource` for things that never change (sizes, fonts).
- Colour values here are examples (`#FF58CC02` is a green accent). Token naming: [[Design Tokens Starter Kit - CSS, Tailwind and XAML]], [[Dark Mode, Glass and Neon Styles Done Right]].
- `DwmTheme.Apply` stands for the [[Cookbook - Win32 and P-Invoke for Desktop Apps]] dark-title-bar recipe called with the window's handle.

### Follow the Windows light or dark setting
Use when "System" theme should track the user's Windows choice live.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using Microsoft.Win32;

public static class SystemTheme
{
    private const string Key = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    public static bool AppsUseDark()
    {
        using RegistryKey? k = Registry.CurrentUser.OpenSubKey(Key);
        return k?.GetValue("AppsUseLightTheme") is int v && v == 0;   // missing = light
    }

    public static void Watch(Action<bool> onChanged)
    {
        bool last = AppsUseDark();
        SystemEvents.UserPreferenceChanged += (_, e) =>
        {
            if (e.Category != UserPreferenceCategory.General) return;
            bool now = AppsUseDark();
            if (now != last) { last = now; Application.Current.Dispatcher.BeginInvoke(() => onChanged(now)); }
        };
    }
}
// SystemTheme.Watch(dark => Themes.Apply(dark));
```
- `AppsUseLightTheme` is undocumented but stable for years; the WinRT alternative is `new Windows.UI.ViewManagement.UISettings().GetColorValue(UIColorType.Background)` plus `ColorValuesChanged`.
- Unsubscribe from `SystemEvents` on exit (static event). High contrast overrides both: see [[#High contrast and keyboard focus]].

### WinUI theme switching and caption buttons
Use when switching light/dark in WinUI 3 at runtime.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI;
using Microsoft.UI.Xaml;

public static void ApplyTheme(Window window, ElementTheme theme)   // Default = follow Windows
{
    if (window.Content is FrameworkElement root) root.RequestedTheme = theme;

    // With ExtendsContentIntoTitleBar, caption buttons don't follow RequestedTheme automatically
    var bar = window.AppWindow.TitleBar;
    bool dark = theme == ElementTheme.Dark || (theme == ElementTheme.Default && Application.Current.RequestedTheme == ApplicationTheme.Dark);
    bar.ButtonForegroundColor = dark ? Colors.White : Colors.Black;
    bar.ButtonBackgroundColor = Colors.Transparent;
    bar.ButtonInactiveBackgroundColor = Colors.Transparent;
}
```
- `Application.RequestedTheme` can only be set at startup (in the `App` constructor); runtime switches go on the root element as above.
- `{ThemeResource ...}` updates on theme change; `{StaticResource ...}` doesn't.

### WinUI Mica or Acrylic backdrop
Use when giving a WinUI 3 window the Windows 11 material.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Window x:Class="YourApp.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Window.SystemBackdrop>
    <MicaBackdrop Kind="Base" />          <!-- BaseAlt for tabbed windows; DesktopAcrylicBackdrop for flyouts -->
  </Window.SystemBackdrop>
  <Grid Background="Transparent"> <!-- ... --> </Grid>
</Window>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Composition.SystemBackdrops;
using Microsoft.UI.Xaml.Media;

if (!MicaController.IsSupported())          // Windows 10: fall back
    SystemBackdrop = DesktopAcrylicController.IsSupported() ? new DesktopAcrylicBackdrop() : null;
```
- Anything with an opaque background on top hides the material; keep page and grid backgrounds transparent.
- Mica falls back to a solid colour when the window is inactive or battery saver is on; that's by design. WPF version: [[Cookbook - Win32 and P-Invoke for Desktop Apps]] Mica recipe. Design: [[Modern Windows Look and Fluent Design]].

## Dialogs

### Dialog service interface
Use when a view model needs to ask the user something without referencing windows.

Compiled with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built, not run); only names changed since — re-build before use.
```csharp
public interface IDialogService
{
    Task<bool> ConfirmAsync(string title, string message, string confirm = "OK", string cancel = "Cancel", bool destructive = false);
    Task ShowErrorAsync(string title, string message);
    Task<string?> PickOpenFileAsync(string filterName, params string[] extensions);
    Task<string?> PickFolderAsync();
}

// View model
[RelayCommand]
private async Task DeleteAsync(AppProfile p)
{
    if (!await _dialogs.ConfirmAsync("Delete profile?", $"\"{p.Name}\" will be removed.", "Delete", destructive: true)) return;
    await _profiles.DeleteAsync(p);
}

// Test fake
public sealed class FakeDialogs : IDialogService
{
    public bool NextConfirm { get; set; } = true;
    public List<string> Shown { get; } = [];
    public Task<bool> ConfirmAsync(string t, string m, string c = "OK", string x = "Cancel", bool d = false) { Shown.Add(t); return Task.FromResult(NextConfirm); }
    public Task ShowErrorAsync(string t, string m) { Shown.Add(t); return Task.CompletedTask; }
    public Task<string?> PickOpenFileAsync(string f, params string[] e) => Task.FromResult<string?>(null);
    public Task<string?> PickFolderAsync() => Task.FromResult<string?>(null);
}
```
- Keep the interface small and task-shaped; don't mirror `MessageBox` options. Destructive confirms should default to Cancel.

### WPF dialog service
Use when implementing `IDialogService` in WPF.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using Microsoft.Win32;

public sealed class WpfDialogService : IDialogService
{
    private static Window? Owner => Application.Current.Windows.OfType<Window>().FirstOrDefault(w => w.IsActive)
                                    ?? Application.Current.MainWindow;

    public Task<bool> ConfirmAsync(string title, string message, string confirm, string cancel, bool destructive)
    {
        // MessageBox can't relabel buttons; swap in your own themed dialog window when you need custom text
        MessageBoxResult r = MessageBox.Show(Owner!, message, title, MessageBoxButton.OKCancel,
            destructive ? MessageBoxImage.Warning : MessageBoxImage.Question,
            destructive ? MessageBoxResult.Cancel : MessageBoxResult.OK);
        return Task.FromResult(r == MessageBoxResult.OK);
    }

    public Task ShowErrorAsync(string title, string message)
    {
        MessageBox.Show(Owner!, message, title, MessageBoxButton.OK, MessageBoxImage.Error);
        return Task.CompletedTask;
    }

    public Task<string?> PickOpenFileAsync(string filterName, params string[] extensions)
    {
        string pattern = string.Join(';', extensions.Select(e => "*" + e));
        var dlg = new OpenFileDialog { Filter = $"{filterName} ({pattern})|{pattern}|All files (*.*)|*.*", CheckFileExists = true };
        return Task.FromResult(dlg.ShowDialog(Owner) == true ? dlg.FileName : null);
    }

    public Task<string?> PickFolderAsync()
    {
        var dlg = new OpenFolderDialog { Multiselect = false };   // .NET 8+
        return Task.FromResult(dlg.ShowDialog(Owner) == true ? dlg.FolderName : null);
    }
}
// DI: services.AddSingleton<IDialogService, WpfDialogService>();
```
- Always pass an owner, or the dialog can open behind the main window and look like a hang.
- A custom dialog is a `Window` with `ShowDialog()`; give it `WindowStartupLocation="CenterOwner"`, `IsCancel`/`IsDefault` buttons and `ShowInTaskbar="False"`.

### WinUI ContentDialog
Use when confirming or prompting in WinUI 3.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

public sealed class WinUiDialogService(Func<Window> mainWindow) : IDialogService
{
    private readonly SemaphoreSlim _one = new(1, 1);   // only one ContentDialog may be open at a time

    public async Task<bool> ConfirmAsync(string title, string message, string confirm, string cancel, bool destructive)
    {
        await _one.WaitAsync();
        try
        {
            var dlg = new ContentDialog
            {
                Title = title,
                Content = new TextBlock { Text = message, TextWrapping = TextWrapping.Wrap },
                PrimaryButtonText = confirm,
                CloseButtonText = cancel,
                DefaultButton = destructive ? ContentDialogButton.Close : ContentDialogButton.Primary,
                XamlRoot = mainWindow().Content.XamlRoot          // required in WinUI 3
            };
            return await dlg.ShowAsync() == ContentDialogResult.Primary;
        }
        finally { _one.Release(); }
    }

    public async Task ShowErrorAsync(string title, string message) => await ConfirmAsync(title, message, "OK", "Close", false);
    public Task<string?> PickOpenFileAsync(string f, params string[] e) => FilePickers.PickFileAsync(mainWindow(), e);
    public Task<string?> PickFolderAsync() => FilePickers.PickFolderAsync(mainWindow());
}
```
- Without `XamlRoot`, `ShowAsync` throws. Opening a second `ContentDialog` while one is open throws `COMException`; the semaphore prevents that.

### File and folder pickers
Use when picking files in WinUI 3 (WPF is in [[#WPF dialog service]]).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Xaml;
using Windows.Storage;
using Windows.Storage.Pickers;

public static class FilePickers
{
    public static async Task<string?> PickFileAsync(Window owner, params string[] extensions)
    {
        var picker = new FileOpenPicker { SuggestedStartLocation = PickerLocationId.DocumentsLibrary };
        foreach (string ext in extensions) picker.FileTypeFilter.Add(ext);   // ".yapf"; at least one required ("*" for all)
        WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(owner));
        StorageFile? file = await picker.PickSingleFileAsync();
        return file?.Path;
    }

    public static async Task<string?> PickFolderAsync(Window owner)
    {
        var picker = new FolderPicker();
        picker.FileTypeFilter.Add("*");
        WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(owner));
        StorageFolder? folder = await picker.PickSingleFolderAsync();
        return folder?.Path;
    }
}
```
- Forgetting `InitializeWithWindow` throws "Invalid window handle" in desktop apps.
- These WinRT pickers fail when the app runs elevated. Newer Windows App SDK versions add `Microsoft.Windows.Storage.Pickers` that take a `WindowId` and work elevated (**unverified** version and API shape).

## Commands and busy state

### Async command with busy and cancel
Use when a button starts slow work (scan games, apply profile, check updates).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

public sealed partial class LibraryViewModel(IGameScanner scanner, IDialogService dialogs) : ObservableObject
{
    [ObservableProperty] public partial int Found { get; set; }

    [RelayCommand(IncludeCancelCommand = true)]          // generates ScanCommand and ScanCancelCommand
    private async Task ScanAsync(CancellationToken ct)
    {
        try
        {
            Found = 0;
            await foreach (var game in scanner.ScanAsync(ct)) Found++;
        }
        catch (OperationCanceledException) { /* user cancelled */ }
        catch (Exception ex) { await dialogs.ShowErrorAsync("Scan failed", ex.Message); }
    }
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<StackPanel Orientation="Horizontal">
  <Button Content="Scan" Command="{Binding ScanCommand}" />
  <Button Content="Cancel" Command="{Binding ScanCancelCommand}" />
  <ProgressBar Width="120" IsIndeterminate="True"
               Visibility="{Binding ScanCommand.IsRunning, Converter={StaticResource BoolToVis}}" />
  <TextBlock Text="{Binding Found, StringFormat={}{0} games found}" />
</StackPanel>
```
- `AsyncRelayCommand` disables itself while running (no double-clicks) unless `AllowConcurrentExecutions = true`.
- Catch exceptions inside the method. Unhandled ones surface on the UI thread's unhandled-exception handler and can crash the app.

### Busy overlay shared by several commands
Use when any of several operations should show one "Working..." overlay.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using CommunityToolkit.Mvvm.ComponentModel;

public sealed partial class BusyTracker : ObservableObject
{
    private int _count;
    [ObservableProperty] public partial bool IsBusy { get; set; }       // set only through Begin/Dispose
    [ObservableProperty] public partial string? Message { get; set; }

    public IDisposable Begin(string message)
    {
        _count++; Message = message; IsBusy = true;     // call from the UI thread
        return new Scope(this);
    }

    private sealed class Scope(BusyTracker owner) : IDisposable
    {
        private bool _done;
        public void Dispose()
        {
            if (_done) return; _done = true;
            if (--owner._count == 0) { owner.IsBusy = false; owner.Message = null; }
        }
    }
}
// using (Busy.Begin("Applying profile...")) { await _service.ApplyAsync(p, ct); }
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Grid>
  <ContentPresenter Content="{Binding CurrentPage}" />
  <Border Background="#99000000" Visibility="{Binding Busy.IsBusy, Converter={StaticResource BoolToVis}}">
    <StackPanel HorizontalAlignment="Center" VerticalAlignment="Center">
      <ProgressBar IsIndeterminate="True" Width="200" />
      <TextBlock Text="{Binding Busy.Message}" Foreground="White" Margin="0,8,0,0" AutomationProperties.LiveSetting="Polite" />
    </StackPanel>
  </Border>
</Grid>
```
- Show the overlay only after ~300 ms (start a delay before setting `IsBusy`) so fast operations don't flash.
- The overlay must block input: a `Border` with a background does; one with `Background="{x:Null}"` doesn't.

### Async command without a package
Use when you need an `ICommand` for async work without CommunityToolkit.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows.Input;

public sealed class AsyncCommand(Func<CancellationToken, Task> execute, Func<bool>? canExecute = null) : ICommand
{
    private CancellationTokenSource? _cts;
    public bool IsRunning => _cts is not null;
    public event EventHandler? CanExecuteChanged;

    public bool CanExecute(object? parameter) => !IsRunning && (canExecute?.Invoke() ?? true);

    public async void Execute(object? parameter)   // async void is acceptable only here: ICommand is an event-style entry point
    {
        if (!CanExecute(parameter)) return;
        _cts = new CancellationTokenSource();
        RaiseCanExecuteChanged();
        try { await execute(_cts.Token); }
        catch (OperationCanceledException) { }
        catch (Exception ex) { System.Diagnostics.Trace.TraceError(ex.ToString()); }   // replace with your logger
        finally { _cts.Dispose(); _cts = null; RaiseCanExecuteChanged(); }
    }

    public void Cancel() => _cts?.Cancel();
    public void RaiseCanExecuteChanged() => CanExecuteChanged?.Invoke(this, EventArgs.Empty);
}
```
- Raise `CanExecuteChanged` on the UI thread. Never let an exception escape `async void`.

## Validation

### Validation with ObservableValidator
Use when a form (licence key, profile name, hotkey) needs per-field errors shown as the user types.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.ComponentModel.DataAnnotations;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

public sealed partial class ActivationViewModel : ObservableValidator
{
    public ActivationViewModel() { LicenceKey = ""; Email = ""; }

    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Required(ErrorMessage = "Enter your licence key.")]
    [RegularExpression(@"^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$", ErrorMessage = "Keys look like ABCDE-12345-ABCDE-12345-ABCDE.")]
    public partial string LicenceKey { get; set; }

    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Required, EmailAddress(ErrorMessage = "That email doesn't look right.")]
    public partial string Email { get; set; }

    [RelayCommand]
    private async Task ActivateAsync(CancellationToken ct)
    {
        ValidateAllProperties();               // show errors on untouched fields too
        if (HasErrors) return;
        // ... call the server
    }
}
```
- `[NotifyDataErrorInfo]` validates on every change; without it, rules only run when you call `ValidateProperty`/`ValidateAllProperties`.
- DataAnnotations use reflection and aren't trim-safe; fine for WPF (which isn't trimmed). Wording guidance: [[Forms and Validation UX]].

### Show validation errors in WPF
Use when displaying `INotifyDataErrorInfo` errors next to the field.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Style TargetType="TextBox" x:Key="ValidatedTextBox">
  <Setter Property="Validation.ErrorTemplate">
    <Setter.Value>
      <ControlTemplate>
        <StackPanel>
          <Border BorderBrush="#FFE5484D" BorderThickness="1" CornerRadius="4">
            <AdornedElementPlaceholder x:Name="Adorned" />
          </Border>
          <ItemsControl ItemsSource="{Binding}" Margin="0,4,0,0">
            <ItemsControl.ItemTemplate>
              <DataTemplate>
                <TextBlock Text="{Binding ErrorContent}" Foreground="#FFE5484D" FontSize="12" />
              </DataTemplate>
            </ItemsControl.ItemTemplate>
          </ItemsControl>
        </StackPanel>
      </ControlTemplate>
    </Setter.Value>
  </Setter>
  <Style.Triggers>
    <Trigger Property="Validation.HasError" Value="True">
      <Setter Property="AutomationProperties.HelpText"
              Value="{Binding RelativeSource={RelativeSource Self}, Path=(Validation.Errors)/ErrorContent}" />
    </Trigger>
  </Style.Triggers>
</Style>

<TextBox Style="{StaticResource ValidatedTextBox}" Margin="0,0,0,24"
         Text="{Binding LicenceKey, UpdateSourceTrigger=PropertyChanged}" />
```
- The error template draws in the adorner layer and doesn't take layout space; leave a bottom margin or messages overlap the next field.
- Use `(Validation.Errors)/ErrorContent` (current item), not `(Validation.Errors)[0]`, which logs binding errors when the list is empty. Copying the error into `HelpText` lets screen readers hear it.
- WinUI 3 has no built-in error template; show a `TextBlock` bound to a `LicenceKeyError` property (or `GetErrors`) under the field.

## Lists

### Virtualised lists that stay fast
Use when a list can hold hundreds or thousands of rows (games, log lines, saved links).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- WPF: the list must be height-constrained (Grid row with *), NOT inside a StackPanel or ScrollViewer -->
<Grid>
  <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="*" /></Grid.RowDefinitions>
  <TextBox Grid.Row="0" Text="{Binding Search, UpdateSourceTrigger=PropertyChanged}" />
  <ListBox Grid.Row="1" ItemsSource="{Binding EntriesView}"
           VirtualizingPanel.IsVirtualizing="True"
           VirtualizingPanel.VirtualizationMode="Recycling"
           VirtualizingPanel.ScrollUnit="Pixel"
           VirtualizingPanel.IsVirtualizingWhenGrouping="True"
           ScrollViewer.CanContentScroll="True">
    <ListBox.ItemTemplate>
      <DataTemplate>
        <Grid Height="40">
          <Grid.ColumnDefinitions><ColumnDefinition Width="Auto" /><ColumnDefinition Width="*" /></Grid.ColumnDefinitions>
          <Image Width="24" Height="24" Source="{Binding Icon}" />
          <TextBlock Grid.Column="1" Text="{Binding Name}" VerticalAlignment="Center" Margin="8,0" />
        </Grid>
      </DataTemplate>
    </ListBox.ItemTemplate>
  </ListBox>
</Grid>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- WinUI 3: ListView virtualises by default; compiled bindings are faster -->
<ListView ItemsSource="{x:Bind ViewModel.Entries, Mode=OneWay}">
  <ListView.ItemTemplate>
    <DataTemplate x:DataType="local:EntryRow">
      <TextBlock Text="{x:Bind Name}" />
    </DataTemplate>
  </ListView.ItemTemplate>
</ListView>
```
- `ScrollViewer.CanContentScroll="False"`, a parent `StackPanel`/`ScrollViewer`, or grouping without `IsVirtualizingWhenGrouping` silently turns virtualisation off; 10,000 rows then means 10,000 visual trees.
- With recycling, containers are reused: never keep per-row state in the visual (checkbox in code-behind); keep it in the row view model.

### Filter and sort with ICollectionView
Use when a search box filters a list without rebuilding the collection.

Compiled with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built, not run); only names changed since — re-build before use.
```csharp
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Windows.Data;
using CommunityToolkit.Mvvm.ComponentModel;

public sealed partial class ReadingListViewModel : ObservableObject
{
    public ObservableCollection<EntryRow> Entries { get; } = [];
    public ICollectionView EntriesView { get; }

    public ReadingListViewModel()
    {
        EntriesView = CollectionViewSource.GetDefaultView(Entries);
        EntriesView.Filter = o => o is EntryRow r
            && (Search.Length == 0 || r.Name.Contains(Search, StringComparison.CurrentCultureIgnoreCase)
                                   || r.Url.Contains(Search, StringComparison.OrdinalIgnoreCase));
        EntriesView.SortDescriptions.Add(new SortDescription(nameof(EntryRow.Name), ListSortDirection.Ascending));
        Search = "";   // after EntriesView exists: the setter calls OnSearchChanged, which refreshes the view
    }

    [ObservableProperty] public partial string Search { get; set; }
    partial void OnSearchChanged(string value) => EntriesView.Refresh();   // debounce (~150 ms) for big lists
}
```
- `SortDescriptions` use reflection on property names; for big lists set `((ListCollectionView)EntriesView).CustomSort = IComparer` instead (faster).
- Live re-sorting when an item's property changes needs `ListCollectionView.IsLiveSorting = true` plus `LiveSortingProperties`. WinUI 3 has no filtering view built in; use `AdvancedCollectionView` from the Windows Community Toolkit (**unverified** package name) or filter into a second collection.

### Replace a big collection in one update
Use when loading or refreshing thousands of items; `Add` in a loop raises one UI update per item.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Collections.ObjectModel;
using System.Collections.Specialized;
using System.ComponentModel;

public sealed class BulkObservableCollection<T> : ObservableCollection<T>
{
    public void ReplaceAll(IEnumerable<T> items)
    {
        CheckReentrancy();
        Items.Clear();
        foreach (T item in items) Items.Add(item);   // the protected Items list: no events per item
        OnPropertyChanged(new PropertyChangedEventArgs(nameof(Count)));
        OnPropertyChanged(new PropertyChangedEventArgs("Item[]"));
        OnCollectionChanged(new NotifyCollectionChangedEventArgs(NotifyCollectionChangedAction.Reset));
    }
}
```
- Load data off the UI thread (`await Task.Run(...)`), then call `ReplaceAll` on the UI thread.
- Some controls reset scroll position and selection on `Reset`; save and restore the selected item if needed.

### Update collections from background threads
Use when a background scanner adds items as it finds them (WPF only).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Collections.ObjectModel;
using System.Windows.Data;

public sealed class ScanResults
{
    private readonly object _gate = new();   // must be a plain object: WPF uses Monitor on it
    public ObservableCollection<EntryRow> Items { get; } = [];

    public ScanResults() => BindingOperations.EnableCollectionSynchronization(Items, _gate);   // call on the UI thread

    public void AddFromAnyThread(EntryRow row) { lock (_gate) Items.Add(row); }
}
```
- Don't use a `System.Threading.Lock` here; WPF locks the object with `Monitor`, so both sides must use the same plain `object`.
- WinUI 3 has no equivalent; marshal with `DispatcherQueue.TryEnqueue(() => Items.Add(row))`, batching rows to avoid flooding the queue.

## Drag and drop

### Drop files on a WPF window
Use when users drag profile exports, images or exes onto the app.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Grid AllowDrop="True" Background="Transparent" DragOver="OnDragOver" Drop="OnDrop">
  <TextBlock x:Name="DropHint" Text="Drop .yapf files here" Visibility="Collapsed" />
</Grid>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;

private static bool HasAcceptableFiles(DragEventArgs e) =>
    e.Data.GetData(DataFormats.FileDrop) is string[] files &&
    files.Any(f => f.EndsWith(".yapf", StringComparison.OrdinalIgnoreCase));

private void OnDragOver(object sender, DragEventArgs e)
{
    e.Effects = HasAcceptableFiles(e) ? DragDropEffects.Copy : DragDropEffects.None;
    DropHint.Visibility = e.Effects == DragDropEffects.None ? Visibility.Collapsed : Visibility.Visible;
    e.Handled = true;
}

private void OnDrop(object sender, DragEventArgs e)
{
    DropHint.Visibility = Visibility.Collapsed;
    if (e.Data.GetData(DataFormats.FileDrop) is string[] files)
        ((MainViewModel)DataContext).ImportCommand.Execute(files);   // hand off to the view model
}
```
- A panel with no `Background` isn't hit-testable, so drops fall through. `Transparent` fixes it.
- Drops from Explorer don't reach an elevated app (UIPI). One more reason not to run the UI as admin.

### Reorder list items by dragging
Use when the user orders profiles or priorities by drag.

Compiled with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built, not run); only names changed since — re-build before use.
```csharp
using System.Collections.ObjectModel;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;

// XAML: <ListBox x:Name="List" AllowDrop="True" PreviewMouseLeftButtonDown="OnDown" PreviewMouseMove="OnMove" Drop="OnDropReorder" />
private Point _start;

private void OnDown(object sender, MouseButtonEventArgs e) => _start = e.GetPosition(null);

private void OnMove(object sender, MouseEventArgs e)
{
    if (e.LeftButton != MouseButtonState.Pressed) return;
    Vector d = _start - e.GetPosition(null);
    if (Math.Abs(d.X) < SystemParameters.MinimumHorizontalDragDistance && Math.Abs(d.Y) < SystemParameters.MinimumVerticalDragDistance) return;
    if (ItemsControl.ContainerFromElement(List, (DependencyObject)e.OriginalSource) is ListBoxItem item)
        DragDrop.DoDragDrop(item, item.DataContext, DragDropEffects.Move);
}

private void OnDropReorder(object sender, DragEventArgs e)
{
    if (List.ItemsSource is not ObservableCollection<AppProfile> items) return;
    if (e.Data.GetData(typeof(AppProfile)) is not AppProfile dragged) return;
    var target = (ItemsControl.ContainerFromElement(List, (DependencyObject)e.OriginalSource) as ListBoxItem)?.DataContext as AppProfile;
    int from = items.IndexOf(dragged), to = target is null ? items.Count - 1 : items.IndexOf(target);
    if (from >= 0 && to >= 0 && from != to) items.Move(from, to);
}
```
- Offer keyboard reordering too (Alt+Up/Down buttons bound to commands); drag-only reordering fails accessibility.
- `AppProfile` here must be a reference type held in an `ObservableCollection<AppProfile>`; persist the new order after `Move`.

### Drop files in WinUI 3
Use when accepting dropped files in a WinUI 3 window.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Grid AllowDrop="True" Background="Transparent" DragOver="OnDragOver" Drop="OnDrop" />
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Xaml;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;

private void OnDragOver(object sender, DragEventArgs e)
{
    if (e.DataView.Contains(StandardDataFormats.StorageItems))
    {
        e.AcceptedOperation = DataPackageOperation.Copy;
        e.DragUIOverride.Caption = "Import profiles";
    }
}

private async void OnDrop(object sender, DragEventArgs e)   // event handler: async void allowed
{
    if (!e.DataView.Contains(StandardDataFormats.StorageItems)) return;
    var deferral = e.GetDeferral();
    try
    {
        IReadOnlyList<IStorageItem> items = await e.DataView.GetStorageItemsAsync();
        string[] paths = items.OfType<StorageFile>().Select(f => f.Path).ToArray();
        ViewModel.ImportCommand.Execute(paths);
    }
    catch (Exception ex) { await _dialogs.ShowErrorAsync("Import failed", ex.Message); }
    finally { deferral.Complete(); }
}
```
- Elevated WinUI 3 apps don't receive drag and drop at all. Test non-elevated.

## Keyboard

### Keyboard shortcuts in WPF
Use when binding Ctrl+S, F5 and similar to view-model commands.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Window.InputBindings>
  <KeyBinding Gesture="Ctrl+S" Command="{Binding SaveCommand}" />
  <KeyBinding Gesture="Ctrl+F" Command="{Binding FocusSearchCommand}" />
  <KeyBinding Key="F5" Command="{Binding RefreshCommand}" />
  <KeyBinding Gesture="Ctrl+Shift+N" Command="{Binding NewProfileCommand}" />
</Window.InputBindings>

<Menu>
  <MenuItem Header="_File">
    <MenuItem Header="_Save" Command="{Binding SaveCommand}" InputGestureText="Ctrl+S" />
  </MenuItem>
</Menu>
<Label Content="_Name" Target="{Binding ElementName=NameBox}" />   <!-- Alt+N focuses NameBox -->
<TextBox x:Name="NameBox" />
```
- Window `InputBindings` fire only when focus is inside the window, and a focused `TextBox` handles editing keys (Ctrl+Z, Ctrl+A) first. System-wide keys need [[Cookbook - Win32 and P-Invoke for Desktop Apps]] hotkeys.
- `InputGestureText` is display only; it doesn't create the binding.

### Keyboard accelerators in WinUI
Use when adding shortcuts in WinUI 3.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Button Content="Save" Command="{x:Bind ViewModel.SaveCommand}">
  <Button.KeyboardAccelerators>
    <KeyboardAccelerator Modifiers="Control" Key="S" />
  </Button.KeyboardAccelerators>
</Button>

<!-- Page-wide shortcut with no visible button -->
<Grid>
  <Grid.KeyboardAccelerators>
    <KeyboardAccelerator Key="F5" Invoked="OnRefreshInvoked" />
  </Grid.KeyboardAccelerators>
</Grid>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
private void OnRefreshInvoked(KeyboardAccelerator sender, KeyboardAcceleratorInvokedEventArgs args)
{
    ViewModel.RefreshCommand.Execute(null);
    args.Handled = true;
}
```
- WinUI shows accelerators in tooltips automatically (`KeyboardAcceleratorPlacementMode`); set it to `Hidden` if you show them elsewhere.
- Accelerators on collapsed elements don't fire.

## Animation

### Fade and slide in
Use when cards, toasts or flyouts should appear smoothly.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Border x:Name="Card" Opacity="0">
  <Border.RenderTransform><TranslateTransform Y="12" /></Border.RenderTransform>
  <Border.Triggers>
    <EventTrigger RoutedEvent="FrameworkElement.Loaded">
      <BeginStoryboard>
        <Storyboard>
          <DoubleAnimation Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.18" />
          <DoubleAnimation Storyboard.TargetProperty="(UIElement.RenderTransform).(TranslateTransform.Y)" To="0" Duration="0:0:0.18">
            <DoubleAnimation.EasingFunction><CubicEase EasingMode="EaseOut" /></DoubleAnimation.EasingFunction>
          </DoubleAnimation>
        </Storyboard>
      </BeginStoryboard>
    </EventTrigger>
  </Border.Triggers>
</Border>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using System.Windows.Media.Animation;

public static void FadeIn(UIElement el, int ms = 180)
{
    if (!Motion.Enabled) { el.BeginAnimation(UIElement.OpacityProperty, null); el.Opacity = 1; return; }
    el.BeginAnimation(UIElement.OpacityProperty,
        new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(ms)) { EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut } });
}
```
- A finished animation keeps holding the value (`FillBehavior="HoldEnd"`), so later `el.Opacity = x` does nothing. Clear it with `BeginAnimation(property, null)` first.
- Animate only `Opacity` and `RenderTransform`; animating `Width`/`Margin` re-runs layout every frame. Timing advice: [[Motion and Micro-interactions]].
- WinUI 3: use `<EntranceThemeTransition />` in `ChildrenTransitions` for lists and panels; it respects system settings automatically.

### Respect reduce motion
Use in every app that animates; some users get motion sickness or turn animations off.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
public static class Motion
{
    // WPF: false when "Animation effects" is off in Windows Settings > Accessibility > Visual effects
    public static bool Enabled => System.Windows.SystemParameters.ClientAreaAnimation;

    // WinUI 3 / WinRT alternative:
    // public static bool Enabled => new Windows.UI.ViewManagement.UISettings().AnimationsEnabled;

    public static TimeSpan Duration(int ms) => Enabled ? TimeSpan.FromMilliseconds(ms) : TimeSpan.Zero;
}
```
- Keep the meaning without motion: swap a slide for an instant change or a short fade, don't drop the feedback.
- Re-read the value when `SystemParameters.StaticPropertyChanged` fires, or at least on window activation.

## Tray flyout

### Position a flyout above the tray
Use when a tray icon click opens a small window next to the notification area on any monitor, taskbar edge and DPI.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;

internal static partial class Native
{
    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool GetCursorPos(out POINT pt);
}

public static class FlyoutPlacer
{
    // Uses RECT, POINT, MONITORINFOEXW, MonitorFromPoint, GetMonitorInfo, GetWindowRect, SetWindowPos
    // from "Cookbook - Win32 and P-Invoke for Desktop Apps".
    public static void ShowNearTray(Window flyout, int marginPx = 12)
    {
        flyout.Opacity = 0;
        flyout.Show();                                            // creates the HWND at its own DPI size
        nint hwnd = new WindowInteropHelper(flyout).Handle;

        Native.GetCursorPos(out POINT cursor);
        nint mon = Native.MonitorFromPoint(cursor, Native.MONITOR_DEFAULTTONEAREST);
        var mi = new MONITORINFOEXW { cbSize = (uint)Marshal.SizeOf<MONITORINFOEXW>() };
        Native.GetMonitorInfo(mon, ref mi);
        RECT work = mi.rcWork, full = mi.rcMonitor;

        // Move onto the target monitor first so WPF rescales for that monitor's DPI, then measure.
        Native.SetWindowPos(hwnd, 0, work.Left, work.Top, 0, 0, Native.SWP_NOSIZE | Native.SWP_NOACTIVATE | 0x4);
        Native.GetWindowRect(hwnd, out RECT r);
        int w = r.Width, h = r.Height;

        int x, y;
        if (work.Bottom < full.Bottom)      { x = cursor.X - w / 2; y = work.Bottom - h - marginPx; }  // taskbar bottom
        else if (work.Top > full.Top)       { x = cursor.X - w / 2; y = work.Top + marginPx; }         // top
        else if (work.Left > full.Left)     { x = work.Left + marginPx; y = cursor.Y - h / 2; }        // left
        else if (work.Right < full.Right)   { x = work.Right - w - marginPx; y = cursor.Y - h / 2; }   // right
        else                                { x = work.Right - w - marginPx; y = work.Bottom - h - marginPx; } // auto-hide taskbar

        x = Math.Clamp(x, work.Left + marginPx, work.Right - w - marginPx);
        y = Math.Clamp(y, work.Top + marginPx, work.Bottom - h - marginPx);
        Native.SetWindowPos(hwnd, Native.HWND_TOPMOST, x, y, 0, 0, Native.SWP_NOSIZE | 0x40 /* SWP_SHOWWINDOW */);

        flyout.Opacity = 1;
        flyout.Activate();                  // needed so Deactivated fires when the user clicks away
    }
}
```
- `LibraryImport` (and the `fixed` buffer in `MONITORINFOEXW`) needs `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>` in the project, or the build fails with CS0227.
- Work in **physical pixels** end to end (Win32 rects, `SetWindowPos`). Setting WPF `Left`/`Top` (DIPs) on a mixed-DPI setup lands the window in the wrong place.
- The flyout window should be `WindowStyle="None"`, `ResizeMode="NoResize"`, `ShowInTaskbar="False"`, `Topmost="True"`, `SizeToContent="WidthAndHeight"` (or fixed size), and use `WS_EX_TOOLWINDOW` to stay out of Alt+Tab. Layout ideas: [[App Layout Patterns - Dashboards, Settings and Tray Popups]], [[Desktop and Tray App UI References]].

### Hide the flyout when it loses focus
Use when the flyout should behave like the Windows volume or Wi-Fi flyouts.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;

public sealed class TrayFlyoutController
{
    private readonly Window _flyout;
    private DateTime _lastHiddenUtc;

    public TrayFlyoutController(Window flyout)
    {
        _flyout = flyout;
        _flyout.Deactivated += (_, _) => Hide();
        _flyout.PreviewKeyDown += (_, e) => { if (e.Key == System.Windows.Input.Key.Escape) Hide(); };
    }

    // Call from the tray icon's left-click handler.
    public void Toggle()
    {
        // Clicking the tray icon first deactivates (hides) the flyout, then delivers the click:
        // ignore a click that arrives right after a hide, or the flyout instantly reopens.
        if (_flyout.IsVisible) { Hide(); return; }
        if ((DateTime.UtcNow - _lastHiddenUtc).TotalMilliseconds < 300) return;
        FlyoutPlacer.ShowNearTray(_flyout);
    }

    private void Hide()
    {
        if (!_flyout.IsVisible) return;
        _flyout.Hide();
        _lastHiddenUtc = DateTime.UtcNow;
    }
}
```
- Hide instead of closing, so the next open is instant and state is kept. Close it only on app exit.
- Tray icon itself: `H.NotifyIcon.Wpf` or WinForms `NotifyIcon`; see [[Tray Startup Single Instance and Hotkeys]] and [[Tray Utilities and Background Helpers Build Guide]].

## Title bar

### Custom title bar in WPF with WindowChrome
Use when the title bar should match a dark or branded design but keep resize, snap and system menu.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Window x:Class="YourApp.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="SingleBorderWindow" ResizeMode="CanResize" Background="{DynamicResource Brush.Background}">
  <WindowChrome.WindowChrome>
    <WindowChrome CaptionHeight="36" ResizeBorderThickness="6" GlassFrameThickness="0" CornerRadius="0" UseAeroCaptionButtons="False" />
  </WindowChrome.WindowChrome>

  <Grid x:Name="Root">
    <Grid.RowDefinitions><RowDefinition Height="36" /><RowDefinition Height="*" /></Grid.RowDefinitions>

    <DockPanel Grid.Row="0" Background="{DynamicResource Brush.Surface}">
      <StackPanel DockPanel.Dock="Right" Orientation="Horizontal" WindowChrome.IsHitTestVisibleInChrome="True">
        <Button Width="46" Content="&#xE921;" FontFamily="Segoe Fluent Icons" AutomationProperties.Name="Minimise"
                Command="{x:Static SystemCommands.MinimizeWindowCommand}" />
        <Button Width="46" Content="&#xE922;" FontFamily="Segoe Fluent Icons" AutomationProperties.Name="Maximise"
                Command="{x:Static SystemCommands.MaximizeWindowCommand}" />
        <Button Width="46" Content="&#xE8BB;" FontFamily="Segoe Fluent Icons" AutomationProperties.Name="Close"
                Command="{x:Static SystemCommands.CloseWindowCommand}" />
      </StackPanel>
      <TextBlock Text="YourApp" VerticalAlignment="Center" Margin="12,0" Foreground="{DynamicResource Brush.Text}" />
    </DockPanel>

    <ContentPresenter Grid.Row="1" Content="{Binding CurrentPage}" />
  </Grid>
</Window>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Windows;
using System.Windows.Input;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        CommandBindings.Add(new CommandBinding(SystemCommands.CloseWindowCommand, (_, _) => SystemCommands.CloseWindow(this)));
        CommandBindings.Add(new CommandBinding(SystemCommands.MinimizeWindowCommand, (_, _) => SystemCommands.MinimizeWindow(this)));
        CommandBindings.Add(new CommandBinding(SystemCommands.MaximizeWindowCommand, (_, _) =>
        {
            if (WindowState == WindowState.Maximized) SystemCommands.RestoreWindow(this); else SystemCommands.MaximizeWindow(this);
        }));
        StateChanged += (_, _) => Root.Margin = WindowState == WindowState.Maximized ? new Thickness(7) : new Thickness(0);
    }
}
```
- Maximised `WindowChrome` windows overhang the screen by the resize border; the `Margin = 7` fix stops content being clipped (7 px at 100%; scale with DPI for accuracy).
- Windows 11 Snap Layouts don't appear when hovering a custom maximise button unless you answer `WM_NCHITTEST` with `HTMAXBUTTON` (9) for it. Buttons inside the caption must have `WindowChrome.IsHitTestVisibleInChrome="True"` or they can't be clicked.
- Segoe Fluent Icons ships with Windows 11; on Windows 10 fall back to `Segoe MDL2 Assets` (same code points for these glyphs).

### Custom title bar in WinUI 3
Use when extending content into the title bar in WinUI 3.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Grid>
  <Grid.RowDefinitions><RowDefinition Height="48" /><RowDefinition Height="*" /></Grid.RowDefinitions>
  <Grid x:Name="AppTitleBar" Grid.Row="0" Padding="16,0,0,0">
    <TextBlock Text="YourApp" VerticalAlignment="Center" Style="{StaticResource CaptionTextBlockStyle}" />
  </Grid>
  <Frame x:Name="ContentFrame" Grid.Row="1" />
</Grid>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;

public sealed partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        ExtendsContentIntoTitleBar = true;
        SetTitleBar(AppTitleBar);                                   // this element becomes the drag region
        AppWindow.TitleBar.PreferredHeightOption = TitleBarHeightOption.Tall;   // 48 px caption buttons
    }
}
```
- Everything inside the `SetTitleBar` element is draggable and **not clickable**. For a search box in the title bar, mark its area as passthrough with `InputNonClientPointerSource.GetForWindowId(AppWindow.Id).SetRegionRects(NonClientRegionKind.Passthrough, rects)` (rects in physical pixels).
- Newer Windows App SDK versions include a `TitleBar` control that handles this for you (**unverified** version). Leave room on the right for the caption buttons (`AppWindow.TitleBar.RightInset`).

## Localisation

### Resx strings in XAML
Use when the UI should be translatable from day one, even if it ships English-only.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- Properties/Strings.resx: set Access Modifier to Public (PublicResXFileCodeGenerator) -->
<!-- Add Strings.de.resx, Strings.fr.resx with the same keys -->
<Window xmlns:p="clr-namespace:YourApp.Properties">
  <StackPanel>   <!-- a Window takes one child -->
    <Button Content="{x:Static p:Strings.Save}" />
    <TextBlock Text="{x:Static p:Strings.ProfilesHeader}" />
  </StackPanel>
</Window>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
// Before any window is created (App constructor or OnStartup):
var culture = new System.Globalization.CultureInfo(settings.Language ?? System.Globalization.CultureInfo.InstalledUICulture.Name);
System.Globalization.CultureInfo.DefaultThreadCurrentUICulture = culture;
System.Globalization.CultureInfo.CurrentUICulture = culture;
```
- `x:Static` reads once, so language changes need a restart. That's fine and simplest; for live switching see the next recipe.
- The resx generator is internal by default; XAML in the same assembly works, but `x:Static` from another assembly needs Public. Process and tools: [[Localisation for Desktop Apps]], [[Localisation and Translation Tools]].

### Switch language at runtime
Use when the user picks a language in settings and expects the UI to change immediately.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.ComponentModel;
using System.Globalization;
using System.Resources;

public sealed class Loc : INotifyPropertyChanged
{
    public static Loc Instance { get; } = new();
    private readonly ResourceManager _rm = YourApp.Properties.Strings.ResourceManager;

    public string this[string key] => _rm.GetString(key, CultureInfo.CurrentUICulture) ?? $"[{key}]";

    public void SetLanguage(string cultureName)
    {
        var c = new CultureInfo(cultureName);
        CultureInfo.CurrentUICulture = c;
        CultureInfo.DefaultThreadCurrentUICulture = c;
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs("Item[]"));   // refresh every indexer binding
    }

    public event PropertyChangedEventHandler? PropertyChanged;
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<Button Content="{Binding [Save], Source={x:Static local:Loc.Instance}}" />
```
- `"Item[]"` is the name WPF listens to for indexer changes. Missing keys show as `[Key]` so they're easy to spot in testing.
- WinUI 3 uses `.resw` files with `x:Uid`; unpackaged apps switch language by reloading pages after changing the resource context (**unverified** best API for unpackaged). Text expansion and RTL: [[Localisation Layout - RTL and Text Expansion]].

### Format bindings in the user's culture
Use in every WPF app: by default bindings format numbers and dates as en-US.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Globalization;
using System.Windows;
using System.Windows.Markup;

public partial class App : Application
{
    static App()
    {
        var lang = XmlLanguage.GetLanguage(CultureInfo.CurrentCulture.IetfLanguageTag);
        FrameworkElement.LanguageProperty.OverrideMetadata(typeof(FrameworkElement), new FrameworkPropertyMetadata(lang));
        FrameworkContentElement.LanguageProperty.OverrideMetadata(typeof(FrameworkContentElement), new FrameworkPropertyMetadata(lang));
    }
}
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<TextBlock Text="{Binding LastApplied, StringFormat={}{0:g}}" />   <!-- 28/11/2026 14:03 with en-GB, 11/28/2026 2:03 PM with en-US -->
```
- `OverrideMetadata` can only run once per type, before any element exists; a static constructor is the safe place.
- It uses the culture at startup; a language change at runtime needs `Language` set on each window too.

## Accessibility

### Names, help text and headings
Use on every icon-only button, image and section header so screen readers make sense of the UI.

Compiled with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built, not run); only names changed since — re-build before use.
```xml
<!-- WPF (WinUI uses the same attached properties) -->
<TextBlock Text="Profiles" Style="{StaticResource HeaderText}" AutomationProperties.HeadingLevel="Level1" />

<Button AutomationProperties.Name="Apply profile"
        AutomationProperties.HelpText="Applies the selected audio profile to the default output device"
        ToolTip="Apply profile">
  <Path Data="{StaticResource Icon.Check}" Fill="{DynamicResource Brush.Text}" Width="16" Height="16" />
</Button>

<TextBlock x:Name="VolumeLabel" Text="Volume" />
<Slider Minimum="0" Maximum="100" Value="{Binding Volume}"
        AutomationProperties.LabeledBy="{Binding ElementName=VolumeLabel}"
        SmallChange="1" LargeChange="10" />

<Image Source="/Assets/banner.png" />   <!-- decorative. WinUI: add AutomationProperties.AccessibilityView="Raw" to hide it from readers (WPF has no such property) -->
```
- Narrator reads the `Name`; an icon button without one is announced as "button". Inspect with Accessibility Insights ([[Accessibility Testing for Windows Apps]]).
- Don't put state in the name ("Apply profile (disabled)"); the control already reports state.

### Announce status changes
Use when something finishes without focus moving (profile applied, copied to clipboard, timer finished).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<TextBlock x:Name="StatusText" Text="{Binding Status}" AutomationProperties.LiveSetting="Polite" />
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
// WPF: call after Status changes (e.g. from the view's PropertyChanged handler)
using System.Windows.Automation;
using System.Windows.Automation.Peers;

public static void Announce(System.Windows.FrameworkElement liveElement)
{
    AutomationPeer? peer = UIElementAutomationPeer.FromElement(liveElement) ?? UIElementAutomationPeer.CreatePeerForElement(liveElement);
    peer?.RaiseAutomationEvent(AutomationEvents.LiveRegionChanged);
}

// WinUI 3: no live-region element needed
// var peer = FrameworkElementAutomationPeer.FromElement(StatusText) ?? FrameworkElementAutomationPeer.CreatePeerForElement(StatusText);
// peer.RaiseNotificationEvent(AutomationNotificationKind.ActionCompleted,
//     AutomationNotificationProcessing.ImportantMostRecent, "Password copied. Clears in 20 seconds.", "ClipboardCopied");
```
- `Polite` waits for the reader to finish; use `Assertive` only for errors.
- Changing `Text` alone isn't announced in WPF; the `LiveRegionChanged` event is what makes Narrator speak. Policy: [[Accessibility for Desktop Apps]], [[Accessibility Checklist]].

### High contrast and keyboard focus
Use so the app works with Windows contrast themes and without a mouse.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.ComponentModel;
using System.Windows;

// WPF: high contrast on? Then use system colours instead of your theme.
bool hc = SystemParameters.HighContrast;
SystemParameters.StaticPropertyChanged += (_, e) =>
{
    if (e.PropertyName == nameof(SystemParameters.HighContrast)) Themes.ApplyHighContrast(SystemParameters.HighContrast);   // yours to add to Themes: swap in the dictionary below
};
// WinUI 3: new Windows.UI.ViewManagement.AccessibilitySettings().HighContrast, plus a "HighContrast" entry in ThemeDictionaries.
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<!-- High-contrast dictionary uses system brushes, which follow the user's contrast theme -->
<SolidColorBrush x:Key="Brush.Background" Color="{DynamicResource {x:Static SystemColors.WindowColorKey}}" />
<SolidColorBrush x:Key="Brush.Text"       Color="{DynamicResource {x:Static SystemColors.WindowTextColorKey}}" />

<!-- Dialog: Tab cycles inside; Esc and Enter work -->
<StackPanel KeyboardNavigation.TabNavigation="Cycle">
  <TextBox x:Name="First" />
  <Button Content="OK" IsDefault="True" />
  <Button Content="Cancel" IsCancel="True" />
</StackPanel>
```
- Never remove focus visuals (`FocusVisualStyle="{x:Null}"`) without replacing them with something visible on your background.
- Test every screen with Tab only, and with a contrast theme on (Settings > Accessibility > Contrast themes). Set initial focus with `FocusManager.FocusedElement="{Binding ElementName=First}"`.

## More recipes (added 2026-11-28, not build-checked)

Added after the build check below. Same conventions, **not compiled or run**.

### Slider with live preview and commit on release
Use when a slider changes something expensive or persistent (volume, brightness, gamma): preview while dragging, save once when the user lets go.

Not run — check before use.
```xml
<!-- WPF -->
<Slider Minimum="0" Maximum="100" SmallChange="1" LargeChange="10" TickFrequency="10"
        IsMoveToPointEnabled="True" AutoToolTipPlacement="TopLeft"
        AutomationProperties.Name="Volume"
        Value="{Binding PreviewVolume, Mode=TwoWay}"
        Thumb.DragCompleted="OnVolumeCommit"
        PreviewMouseLeftButtonUp="OnVolumeCommit"
        PreviewKeyUp="OnVolumeKeyUp" />
```
```csharp
// Code-behind: only forwards UI gestures to the view model.
private SettingsViewModel Vm => (SettingsViewModel)DataContext;
private void OnVolumeCommit(object sender, RoutedEventArgs e) => Vm.CommitVolumeCommand.Execute(null);
private void OnVolumeKeyUp(object sender, KeyEventArgs e)
{
    if (e.Key is Key.Left or Key.Right or Key.Up or Key.Down or Key.PageUp or Key.PageDown or Key.Home or Key.End)
        Vm.CommitVolumeCommand.Execute(null);
}

// View model (CommunityToolkit.Mvvm)
public sealed partial class SettingsViewModel(IAudioBackend audio, IProfileStore store) : ObservableObject
{
    private long _lastPreviewTicks;

    [ObservableProperty] public partial double PreviewVolume { get; set; }

    partial void OnPreviewVolumeChanged(double value)
    {
        long now = Environment.TickCount64;
        if (now - _lastPreviewTicks < 50) return;          // at most ~20 audio API calls per second
        _lastPreviewTicks = now;
        audio.Preview(value / 100.0);
    }

    [RelayCommand]
    private async Task CommitVolumeAsync()
    {
        audio.Preview(PreviewVolume / 100.0);              // make sure the final value is applied
        await store.SaveVolumeAsync(PreviewVolume / 100.0, CancellationToken.None);
    }
}
```
- Commit is idempotent, so firing from both `DragCompleted` and mouse-up is fine; mouse-up alone misses drags that end outside the slider.
- WinUI 3: use `ValueChanged` for preview and `PointerCaptureLost` + `KeyUp` for commit (WinUI's `Slider` has no `Thumb.DragCompleted` in XAML).
- Keyboard users must be able to commit too; the `PreviewKeyUp` handler covers arrows, Page and Home/End.

### Debounced search box
Use when filtering a list or calling a search API as the user types, without running a query per keystroke.

Not run — check before use.
```csharp
using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;

public sealed partial class ProfilesViewModel(IProfileSearch search) : ObservableObject
{
    private CancellationTokenSource? _searchCts;

    public ObservableCollection<ProfileRow> Results { get; } = [];

    [ObservableProperty] public partial string Search { get; set; } = "";

    partial void OnSearchChanged(string value) => _ = RunSearchAsync(value);

    private async Task RunSearchAsync(string text)
    {
        _searchCts?.Cancel();                                  // stop the previous wait or query
        var cts = _searchCts = new CancellationTokenSource();  // no timer inside, so not disposing is fine
        try
        {
            await Task.Delay(TimeSpan.FromMilliseconds(250), cts.Token);   // resumes on the UI thread
            IReadOnlyList<ProfileRow> rows = await search.FindAsync(text.Trim(), cts.Token);
            if (cts.IsCancellationRequested) return;            // a newer search started meanwhile
            Results.Clear();                                     // for thousands of rows use "Replace a big collection in one update"
            foreach (var r in rows) Results.Add(r);
        }
        catch (OperationCanceledException) { }
        catch (Exception ex) { /* log and show a non-blocking notice; never let it escape a fire-and-forget */ _ = ex; }
    }
}
```
- 150–300 ms is the usual debounce; local in-memory filtering can skip the delay and use [[#Filter and sort with ICollectionView]].
- Bind with `UpdateSourceTrigger=PropertyChanged` in WPF (the `TextBox.Text` default is `LostFocus`).
- Show "No results for 'x'" as an empty state, not a blank list ([[Screen Blueprints - Common App and Web Screens]]).

### Remember window size and position safely
Use when a settings or main window should reopen where the user left it, without ever opening off-screen after a monitor is unplugged.

Not run — check before use.
```csharp
using System.Windows;

public sealed record WindowPlacement(double Left, double Top, double Width, double Height, bool Maximised);

public static class WindowPlacementHelper
{
    public static WindowPlacement Capture(Window w)
    {
        Rect r = w.WindowState == WindowState.Normal
            ? new Rect(w.Left, w.Top, w.ActualWidth, w.ActualHeight)
            : w.RestoreBounds;                                  // size before maximise/minimise
        return new WindowPlacement(r.Left, r.Top, r.Width, r.Height, w.WindowState == WindowState.Maximized);
    }

    // Call before Show().
    public static void Apply(Window w, WindowPlacement? p)
    {
        if (p is null || p.Width < 200 || p.Height < 150 || double.IsNaN(p.Left))
        {
            w.WindowStartupLocation = WindowStartupLocation.CenterScreen;
            return;
        }

        var virtualScreen = new Rect(SystemParameters.VirtualScreenLeft, SystemParameters.VirtualScreenTop,
                                     SystemParameters.VirtualScreenWidth, SystemParameters.VirtualScreenHeight);
        var grabArea = new Rect(p.Left + 40, p.Top, Math.Max(1, p.Width - 80), 32);   // the title bar strip
        w.Width = p.Width;
        w.Height = p.Height;

        if (!virtualScreen.IntersectsWith(grabArea))
        {
            w.WindowStartupLocation = WindowStartupLocation.CenterScreen;   // saved monitor is gone
            return;
        }

        w.WindowStartupLocation = WindowStartupLocation.Manual;
        w.Left = p.Left;
        w.Top = p.Top;
        if (p.Maximised) w.SourceInitialized += (_, _) => w.WindowState = WindowState.Maximized;  // maximise on the right monitor
    }
}
```
- Save in `Closing` (not `Closed`), into the settings file from [[Cookbook - CSharp Everyday Tasks]].
- The virtual-screen test misses gaps between monitors of different sizes; for an exact test use `MonitorFromRect(..., MONITOR_DEFAULTTONULL)` from [[Cookbook - Win32 and P-Invoke for Desktop Apps]].
- Values are DIPs; mixed-DPI setups can shift a window slightly on restore. Win32 `GetWindowPlacement`/`SetWindowPlacement` is the most exact alternative.
- WinUI 3: use `AppWindow.Position`/`AppWindow.Size` (physical pixels) and `DisplayArea.GetFromRect(rect, DisplayAreaFallback.None)` to test visibility.

### WinUI InfoBar for inline notices
Use when telling the user something without a modal dialog: update available, driver not supported, settings saved.

Not run — check before use.
```xml
<!-- WinUI 3 page -->
<InfoBar IsOpen="{x:Bind ViewModel.UpdateAvailable, Mode=TwoWay}"
         Severity="Informational"
         Title="Update available"
         Message="{x:Bind ViewModel.UpdateMessage, Mode=OneWay}"
         IsClosable="True">
    <InfoBar.ActionButton>
        <Button Content="Restart and update" Command="{x:Bind ViewModel.InstallUpdateCommand}" />
    </InfoBar.ActionButton>
</InfoBar>
```
- `Severity` is `Informational`, `Success`, `Warning` or `Error`; it sets the icon and colour, and Narrator reads the title and message when it opens.
- Bind `IsOpen` **TwoWay**: the close button sets it to false, which otherwise breaks a OneWay binding and the bar never reopens.
- WPF has no built-in InfoBar; the WPF UI library (`Wpf.Ui`) has `InfoBar`, or build a `Border` with an icon, text, button and a live region ([[#Announce status changes]]).
- Errors that block a task still deserve a dialog; InfoBar is for things the user can ignore.

### Friendly global error handler
Use when an unexpected exception should be logged and shown once, politely, instead of the app vanishing.

Not run — check before use.
```csharp
using System.Windows;
using System.Windows.Threading;

public partial class App : Application
{
    private int _dialogOpen;

    protected override void OnStartup(StartupEventArgs e)
    {
        DispatcherUnhandledException += OnUiThreadException;
        TaskScheduler.UnobservedTaskException += (_, a) => { CrashLog.Write(a.Exception, fatal: false); a.SetObserved(); };
        AppDomain.CurrentDomain.UnhandledException += (_, a) => CrashLog.Write(a.ExceptionObject as Exception, fatal: true);
        base.OnStartup(e);
    }

    private void OnUiThreadException(object sender, DispatcherUnhandledExceptionEventArgs e)
    {
        CrashLog.Write(e.Exception, fatal: false);    // your logger: file + optional opt-in crash report
        e.Handled = true;
        if (Interlocked.Exchange(ref _dialogOpen, 1) == 1) return;   // never stack dialogs in an error loop
        try
        {
            var answer = MessageBox.Show(
                $"Something went wrong: {e.Exception.Message}\n\nDetails were saved to the log. Keep running?",
                "TrayApp", MessageBoxButton.YesNo, MessageBoxImage.Error);
            if (answer == MessageBoxResult.No) Shutdown(1);
        }
        finally { Volatile.Write(ref _dialogOpen, 0); }
    }
}
```
- `CrashLog` is yours to write ([[Logging and Telemetry for Desktop Apps]], [[Reusable Feature Blueprints]] has a crash-reporter blueprint).
- Restore anything you changed on the system (volume, default audio device, gamma) in the fatal path before the process dies.
- WinUI 3: `UnhandledException += (s, e) => { CrashLog.Write(e.Exception, false); e.Handled = true; };` in the `App` constructor; some errors (stowed `0xc000027b`) still end the process.
- Don't swallow everything forever: if the same exception repeats 3 times in a minute, offer to restart instead.

## Build check (2026-11-28)

**How:** two projects built with `dotnet build` (.NET SDK 10.0.404, C# 14, nullable on, no Visual Studio): a WPF app (`net10.0-windows`, `UseWPF`, CommunityToolkit.Mvvm 8.4.2, Microsoft.Xaml.Behaviors.Wpf 1.1.161) and an unpackaged WinUI 3 app (`net10.0-windows10.0.26100.0`, Windows App SDK 2.7.0, `WindowsPackageType=None`, x64). Each recipe's C# went in its own file and its XAML in a window, page or resource dictionary, so the WPF and WinUI XAML compilers checked it. Fragments were wrapped (namespace, a class around member-only snippets, a `StackPanel` around multi-element XAML, `BoolToVis`/`AllTrue` resources) and missing app types were stubbed (`IProfileService`, the profile record (then named `GameProfile`), `EntryRow`, `MainViewModel`, `DwmTheme`, the Win32 types from [[Cookbook - Win32 and P-Invoke for Desktop Apps]], a hand-written `Strings` class standing in for the resx code generator, which `dotnet build` doesn't run).

**Result:** 44 of 44 recipes, 68 of 68 code blocks compile (35 recipes WPF, 8 WinUI, 1 with both halves; the dialog interface built in both projects), 0 errors and 0 warnings in both projects.

**Fixes made:**

| Recipe | Change | Why |
|---|---|---|
| [[#WPF Fluent ThemeMode]] | Added `using System.Windows;` | CS0103: `Application` and `ThemeMode` not found |
| [[#Follow the Windows light or dark setting]] | Added `using System.Windows;` | CS0103: `Application` not found |
| [[#Update collections from background threads]] | Added `using System.Collections.ObjectModel;` | CS0246: `ObservableCollection<>` not found |
| [[#Hide the flyout when it loses focus]] | Added `using System.Windows;` | CS0246: `Window` not found |
| [[#WinUI Mica or Acrylic backdrop]] | `...` placeholder became `<!-- ... -->` | WMC0020: text can't go in a `Grid` |
| [[#Resx strings in XAML]] | Wrapped the two controls in a `StackPanel` | MC3089: a `Window` takes one child |
| [[#Names, help text and headings]] | Removed `AutomationProperties.AccessibilityView` from the WPF `Image` (kept as a WinUI note) | MC3072: WPF has no `AccessibilityView` (confirmed on learn.microsoft.com) |
| [[#Filter and sort with ICollectionView]] | Moved `Search = "";` after `EntriesView` is set up | Found by reading the generated setter, not a compile error: it calls `OnSearchChanged` → `EntriesView.Refresh()` while `EntriesView` is still null (NullReferenceException at construction) |
| [[#Observable view model with CommunityToolkit.Mvvm]] | Comment no longer says partial properties can't have initialisers | A probe showed `public partial string Name { get; set; } = "";` compiles with toolkit 8.4.2 on C# 14 (the generator uses `field`) |
| [[#Position a flyout above the tray]] | Added the `AllowUnsafeBlocks` bullet | Without it `LibraryImport` fails with CS0227 |
| [[#High contrast and keyboard focus]] | Comment says `Themes.ApplyHighContrast` is yours to write | The [[#Swap light and dark resource dictionaries]] `Themes` class has no such method |

**Renamed after the check (2026-11-30):** example identifiers in six recipes ([[#Observable view model with CommunityToolkit.Mvvm]], [[#WinUI converters and x:Bind functions]], [[#Dialog service interface]], [[#Filter and sort with ICollectionView]], [[#Reorder list items by dragging]], [[#Names, help text and headings]]) and the stub names were changed from an earlier example domain (for example `GameProfile` → `AppProfile`, a level property → `Volume`, `VaultListViewModel` → `ReadingListViewModel`). Logic is unchanged; those blocks have not been rebuilt since, and their labels say so.

**Still unverified:** nothing was run, so runtime look and behaviour (themes, Mica, title bars, flyout placement, drag and drop, dialogs, Narrator announcements, virtualisation) are untested. The build doesn't check `StaticResource` keys or binding paths. The commented WinUI lines in [[#Respect reduce motion]] and [[#Announce status changes]] weren't compiled.

## Worked example

**Goal:** an example audio-switcher tray utility's flyout: a list of per-app profiles, a volume slider for the selected one, a theme that follows Windows, and full keyboard and Narrator support.

1. **View model.** [[#Observable view model with CommunityToolkit.Mvvm]] with `Profiles`, `SelectedProfile` and `PreviewVolume`; profile loading through [[#Async command with busy and cancel]].
2. **List.** `ListBox` in a `*` grid row with [[#Virtualised lists that stay fast]]; filter box using [[#Debounced search box]] (or [[#Filter and sort with ICollectionView]] since profiles are local).
3. **Slider.** [[#Slider with live preview and commit on release]] so the audio API isn't called 200 times per drag and the file is written once.
4. **Theme.** [[#Follow the Windows light or dark setting]] plus [[#Swap light and dark resource dictionaries]]; every brush is `DynamicResource`.
5. **Flyout.** [[#Position a flyout above the tray]] then [[#Hide the flyout when it loses focus]]; [[#Fade and slide in]] guarded by [[#Respect reduce motion]].
6. **Accessibility.** [[#Names, help text and headings]] on the icon buttons, [[#Announce status changes]] for "Profile applied", [[#High contrast and keyboard focus]] for focus visuals.
7. **Errors.** [[#Friendly global error handler]] restores the original volume before a fatal exit.

Skeleton of the flyout (Not run — check before use.):
```xml
<Grid Margin="12">
    <Grid.RowDefinitions>
        <RowDefinition Height="Auto" />   <!-- search -->
        <RowDefinition Height="*" />      <!-- list: height-constrained so it virtualises -->
        <RowDefinition Height="Auto" />   <!-- slider -->
        <RowDefinition Height="Auto" />   <!-- status (live region) -->
    </Grid.RowDefinitions>

    <TextBox Text="{Binding Search, UpdateSourceTrigger=PropertyChanged}" AutomationProperties.Name="Search apps" />
    <ListBox Grid.Row="1" ItemsSource="{Binding Profiles}" SelectedItem="{Binding SelectedProfile}"
             DisplayMemberPath="DisplayName" VirtualizingPanel.IsVirtualizing="True"
             VirtualizingPanel.VirtualizationMode="Recycling" AutomationProperties.Name="App profiles" />
    <Slider Grid.Row="2" Minimum="0" Maximum="100" Value="{Binding PreviewVolume, Mode=TwoWay}"
            AutomationProperties.Name="Volume" IsEnabled="{Binding HasSelection}" />
    <TextBlock Grid.Row="3" Text="{Binding Status}" AutomationProperties.LiveSetting="Polite"
               Foreground="{DynamicResource TextSecondaryBrush}" />
</Grid>
```
Check by hand: Tab reaches every control in order, Narrator reads "Volume, slider, 50", dark mode switches live, and the flyout opens above the tray on a 150 % second monitor.

## What great looks like
Added 2026-12-01. A screen built from these recipes is finished when:

- [ ] View models hold all logic and are unit-tested; code-behind only wires up view-specific behaviour.
- [ ] Bindings compile (`x:Bind`) or show zero binding failures (WPF) in the output window.
- [ ] Every control has a visible keyboard focus state; tab order is logical; access keys on commands.
- [ ] Theme follows the system (light/dark/high contrast) and the accent colour; no hard-coded brushes.
- [ ] Long operations are async with progress and cancel; the UI never freezes.
- [ ] Dialogs, InfoBars and toasts follow one rule: InfoBar for status, dialog for decisions, toast for background events.
- [ ] Crisp at 100–200% DPI; window placement restored.
- [ ] Automation names set for icon-only buttons; Narrator reads the screen sensibly.
- [ ] Passes [[Premium UI Polish Pass - Checklist per Platform]] (Windows section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Mixing WPF and WinUI XAML (triggers in WinUI, `x:Bind` in WPF) | Does not compile | Check the framework column of each recipe |
| `INotifyPropertyChanged` boilerplate by hand | Bugs and noise | CommunityToolkit.Mvvm `[ObservableProperty]`, `[RelayCommand]` |
| Long work in command handlers on the UI thread | Frozen window | `async` commands; `Task.Run` only for CPU work |
| Hard-coded colours (`#FFFFFF`) in XAML | Breaks dark mode and high contrast | Theme resources (`{ThemeResource ...}` / `DynamicResource`) |
| `MessageBox.Show` everywhere | Blocking, dated look | InfoBar/ContentDialog patterns from this cookbook |
| Converters for everything | Hard to test | Expose ready-to-bind properties on the view model |
| Ignoring virtualization in long lists | Slow and memory-heavy | `VirtualizingStackPanel` / `ItemsRepeater` |

## Pitfalls

| Mistake | Fix |
|---|---|
| `StaticResource` brushes, then "dark mode only half works" | `DynamicResource` (WPF) / `ThemeResource` (WinUI) for anything themeable |
| `x:Bind` without `Mode=OneWay` | `x:Bind` defaults to OneTime; add `Mode=OneWay` |
| `ListBox` inside a `StackPanel`/`ScrollViewer` | Put it in a `*` grid row so it's height-constrained and virtualises |
| `ObservableCollection.Add` in a loop for 5,000 items | `ReplaceAll` with one `Reset` |
| Updating bound collections from a worker thread | `EnableCollectionSynchronization` (WPF, plain `object` lock) or `DispatcherQueue` (WinUI) |
| View model calls `MessageBox.Show` | `IDialogService`, faked in tests |
| `ContentDialog.ShowAsync` throws | Set `XamlRoot`; never open two at once |
| WinRT picker "Invalid window handle" | `InitializeWithWindow.Initialize(picker, hwnd)` |
| Exceptions escape `async void`/async commands | Catch inside; show via the dialog service |
| Panel ignores drops or clicks | Give it `Background="Transparent"` |
| Tray flyout on the wrong monitor or offset | Position in physical pixels with `SetWindowPos`; show, then measure |
| Animation "sticks" and property sets do nothing | `BeginAnimation(prop, null)` before setting |
| Dates show as `11/28/2026` on a PC set to a non-US region (en-GB, de-DE) | Override `FrameworkElement.LanguageProperty` at startup |
| Icon-only buttons read as "button" | `AutomationProperties.Name` on every one |
| Slider writes the settings file on every tick | Preview on change, save on release ([[#Slider with live preview and commit on release]]) |
| Window restores onto an unplugged monitor | Check the saved rect is visible ([[#Remember window size and position safely]]) |

## FAQ

**WPF or WinUI 3 for a tray utility?** WPF: smaller, starts faster, no Windows App Runtime to ship, and mature tray libraries (H.NotifyIcon). WinUI 3 suits a flagship windowed app that wants the newest Fluent controls. See [[Windows Desktop Stack Picks]].

**Do I need CommunityToolkit.Mvvm?** No, but it removes most boilerplate and its source generators are AOT-friendly. Each recipe has a no-package path ([[#Observable base class without a package]], [[#Async command without a package]]).

**Is code-behind allowed in MVVM?** Yes for pure view concerns (focus, animation, forwarding a gesture to a command, window placement). Business logic and I/O belong in the view model or services.

**Why doesn't my `x:Bind` update?** It defaults to `OneTime`. Add `Mode=OneWay` (or `TwoWay` for inputs), and make sure the property raises `PropertyChanged`.

**How do I make dark mode switch live?** Use `DynamicResource` (WPF) / `ThemeResource` (WinUI) for every brush, swap the merged dictionary or `RequestedTheme`, and listen for the Windows setting change ([[#Follow the Windows light or dark setting]]).

**How big can a list get before it's slow?** With virtualisation on, tens of thousands of rows scroll fine; without it (list inside a `StackPanel`/`ScrollViewer`) a few hundred rich rows already stutter.

**Are these recipes tested?** The 44 original recipes compile (WPF and WinUI XAML compilers); none were run. Six had example names changed afterwards and say so in their label; rebuild those before relying on them. The 5 newer ones haven't been compiled. See [[#Build check (2026-11-28)]].

**What's the quickest accessibility check?** Unplug the mouse and use the app with Tab, arrows, Enter and Esc, then run Accessibility Insights for Windows (FastPass). See [[Accessibility Testing for Windows Apps]].

## Unverified / changes fast

- **Built, not run.** Every block compiles (see [[#Build check (2026-11-28)]]); runtime look and behaviour are **unverified**.
- WPF `ThemeMode` designer support is **unverified** (the WPF0001 error on code access and the silent XAML attribute are confirmed by the build).
- Windows App SDK items change per release: the `TitleBar` control, `Microsoft.Windows.Storage.Pickers`, WinUI behaviour and collection-view packages: **unverified** (the title bar, backdrop and picker APIs used in the recipes compile against Windows App SDK 2.7.0).
- Snap Layouts via `HTMAXBUTTON` and the 7 px maximised overhang are widely used community fixes, not documented contracts.
- The five recipes in [[#More recipes (added 2026-11-28, not build-checked)]] are **unverified** (not compiled). Whether `Thumb.DragCompleted` can be set as an attribute on `Slider` in XAML without a style is from memory; if MC3072 appears, attach it in code with `AddHandler(Thumb.DragCompletedEvent, ...)`.

## Real-world references

- [[Reference Repos - Windows Desktop Apps]] — open-source WPF and WinUI apps to copy structure from.
- [[Screen Blueprints - Common App and Web Screens]] — what settings, list and detail screens should contain.
- [[UI Component Behaviour Specs - Inputs and Selection]] — exact slider, list and search-box behaviour.
- WinUI 3 Gallery (every control with sample XAML) — https://github.com/microsoft/WinUI-Gallery
- CommunityToolkit for .NET (MVVM toolkit source) — https://github.com/CommunityToolkit/dotnet
- WPF UI (Fluent controls for WPF, including InfoBar and NavigationView) — https://github.com/lepoco/wpfui
- H.NotifyIcon (tray icon for WPF and WinUI) — https://github.com/HavenDV/H.NotifyIcon

## Sources

- `Application.ThemeMode` (WPF) — https://learn.microsoft.com/dotnet/api/system.windows.application.thememode — experimental WPF0001 marker (search result checked 2026-11).
- What's new in WPF for .NET 9 — https://learn.microsoft.com/dotnet/desktop/wpf/whats-new/net90 — Fluent theme and `ThemeMode` (search result checked 2026-11).
- CommunityToolkit.Mvvm docs — https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/ — `ObservableProperty`, `RelayCommand`, `ObservableValidator` (from knowledge, 2026-11).
- WPF optimisation: controls and virtualisation — https://learn.microsoft.com/dotnet/desktop/wpf/advanced/optimizing-performance-controls (from knowledge, 2026-11).
- WinUI 3 title bar customisation — https://learn.microsoft.com/windows/apps/develop/title-bar (from knowledge, 2026-11).
- Apply Mica in desktop apps — https://learn.microsoft.com/windows/apps/design/style/mica (from knowledge, 2026-11).
- UI Automation live regions and notifications — https://learn.microsoft.com/windows/apps/design/accessibility/accessibility-overview (from knowledge, 2026-11).

## Related

- [[MVVM and Dependency Injection]] · [[Testing MVVM View Models]] — structure and tests for these view models
- [[Cookbook - CSharp Everyday Tasks]] · [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — the other Build Kit cookbooks
- [[Modern Windows Look and Fluent Design]] · [[Dark Mode, Glass and Neon Styles Done Right]] — visual direction
- [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Window Management for Desktop Apps]] — layouts and windows
- [[Accessibility for Desktop Apps]] · [[Accessibility Testing for Windows Apps]] — going deeper on a11y
- [[Localisation for Desktop Apps]] — translation workflow
- [[Errors and Fixes - WPF and WinUI]] · [[Template - WPF Tray Utility]] — fixes and a starter project

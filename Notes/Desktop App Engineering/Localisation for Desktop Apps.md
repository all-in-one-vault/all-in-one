---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, localisation]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Ship a desktop app in several languages: resx + a bindable Loc service for WPF/Avalonia on .NET 10, MRT Core .resw for WinUI 3 (incl. unpackaged resources.pri), i18n for Tauri/Electron, culture-correct formatting, ICU plural rules, RTL, pseudo-localisation, Store listings and the translation workflow."
use-when: ["externalising strings in a new WPF, WinUI 3, Avalonia, Tauri or Electron app", "adding a second UI language or a language picker to settings", "numbers, dates or settings files break on a German or Turkish PC", "WinUI unpackaged app shows keys, empty text or ResourceMap Not Found", "handling plurals, right-to-left or text expansion", "setting up translators, CI checks and Store listing languages"]
stack: [csharp, dotnet, wpf, winui3, avalonia, tauri, electron, windows]
level: intermediate
verified: 2026-11-27
---

# Localisation for Desktop Apps

> [!summary] TL;DR
> - **Externalise strings from the first commit**, even for an English-only launch. Keys like `Settings_Theme_Header`, never built from English text.
> - Two cultures: **`CurrentUICulture`** picks resource strings, **`CurrentCulture`** formats numbers/dates; files for machines (settings JSON, logs, CSV) always use **`InvariantCulture`**.
> - **WPF / Avalonia on .NET 10:** `.resx` + satellite assemblies + a small bindable `Loc` service; `SatelliteResourceLanguages` to ship only real languages. LocBaml is .NET Framework only.
> - **WinUI 3 (Windows App SDK 2.x, current stable 2.7.0):** `.resw` + `x:Uid`. **Unpackaged** apps must build `resources.pri` with `makepri` and copy it next to the exe, or you get empty text / "ResourceMap Not Found".
> - Plurals need **CLDR rules** (English 2 forms, Russian/Polish 3–4, Arabic 6, Japanese 1): ICU MessageFormat in .NET libraries or `Intl.PluralRules` in a WebView. Never concatenate sentence fragments.
> - Test with **pseudo-localisation** (`qps-ploc`-style: accents, +40% length, brackets) before any translator sees the app. Make language changes **restart-to-apply** unless you really need live switching.

How to ship a Windows utility in more than one language without rewriting it: the decision, the WPF (.NET 10) and WinUI 3 (MRT Core) mechanics, Avalonia, Tauri/web and Electron, formatting, plurals, right-to-left, pseudo-localisation, installers, Store listings and the translation workflow. The visual side (text expansion in cards, fonts) connects to [[Modern Windows Look and Fluent Design]]. View models get strings through a service registered as in [[MVVM and Dependency Injection]]. Every release runs the checks from [[Desktop App Release Checklist]].

## Use this note when

- You're starting a new app and want strings externalised the right way from day one.
- You're adding a second language, a "Language" setting, or translators.
- Numbers, dates, hotkey names or settings files misbehave on non-English PCs (German commas, Turkish "i").
- A WinUI 3 unpackaged (Velopack) build shows keys or blank text.
- You need plurals, right-to-left, or localised installers and Store listings.

Read instead:
- Screen-reader names and accessibility of localised UI: [[Accessibility for Desktop Apps]] and [[Accessibility Checklist]].
- Typography and font fallback for CJK: [[Fonts & Typography]].
- Store listing optimisation in general: [[App Store Optimisation]].
- Marketing in other countries / pricing per region: [[Marketing a PC Utility]], [[VAT and Sales Tax for Software Sellers]].

## Decide first: what and when

| Question | Recommendation for a solo dev |
|---|---|
| When to start? | **Externalise strings from day one** (even if you ship English only). Retro-fitting means touching every view |
| Which languages first? | English, then German, French, Spanish, Brazilian Portuguese, Japanese, depending on where your buyers are (check your store/payment analytics, see [[Monetisation and Payments]] and [[Analytics and Metrics for a Paid Desktop App]]) |
| Translate the UI language only, or also formats? | **Always format numbers, dates and currencies by the user's regional format**, even when the UI is English-only. That's two different settings |
| Runtime language switch? | Offer "Language: Use Windows setting / English / Deutsch / ..." in Settings. A restart-to-apply is acceptable and much simpler than live switching |
| Machine translation? | OK as a first draft for small utilities, but get a native speaker to review the onboarding, purchase and error screens |
| Right-to-left? | Only if you will really ship Arabic/Hebrew. Design so it's possible (no hard-coded left/right margins in logic) |
| Gaming utility audience? | Gamers often run English Windows; still localise formats. Brazilian Portuguese, Spanish, German, Russian, Polish, Turkish and Simplified Chinese are common asks for PC gaming tools (general observation, **unverified** as market data) |

### Decision guide: which mechanism

| Stack | Strings | Language pick | Formatting | Notes |
|---|---|---|---|---|
| **WPF, .NET 10** | `.resx` + satellite assemblies | `CultureInfo.CurrentUICulture` at startup | `CurrentCulture` + `FrameworkElement.Language` override | This note's main path |
| **WinUI 3, packaged (MSIX)** | `.resw` + `x:Uid`, MRT Core | Windows preferred languages, or `ApplicationLanguages.PrimaryLanguageOverride` | `CurrentCulture` | Declare languages in `Package.appxmanifest` |
| **WinUI 3, unpackaged (Velopack)** | `.resw` + `x:Uid` + **your own `resources.pri`** | Windows **display language** by default; override needs testing | `CurrentCulture` | Build step with `makepri` |
| **Avalonia 11/12** | `.resx` + a bindable `Loc` (same as WPF) | `CurrentUICulture` | `CurrentCulture` | No built-in `x:Uid`; markup extension pattern works |
| **Tauri 2** | Web i18n library (JSON per language) + a Rust catalogue for tray/menus | `navigator.language` or OS locale, user override | `Intl.*` in the WebView | Rebuild native menus on language change |
| **Electron 45** | Web i18n library | `app.getLocale()` / `app.getPreferredSystemLanguages()` | `Intl.*` | Main-process menus/dialogs need their own strings |
| **MAUI / Uno** | `.resx` (MAUI) / `.resw` + `x:Uid` (Uno, WinUI-compatible) | Platform culture | `CurrentCulture` | General knowledge, **unverified** details |

### Two cultures, not one
- `CultureInfo.CurrentUICulture`: which **resource language** to load (UI strings).
- `CultureInfo.CurrentCulture`: how to **format** numbers, dates, currency (the user's regional format).
- A German user can run Windows in English with German formats. Respect both: UI in English, `1.234,5` and `27.11.2026`.
- Files you write (settings JSON, logs, CSV exports meant for machines) must use `CultureInfo.InvariantCulture`, or a settings file saved on a German PC won't parse on an English one.

```mermaid
flowchart LR
    U["User picks language<br/>(Settings) or 'Use Windows'"] --> C[CurrentUICulture]
    R["Windows regional format"] --> F[CurrentCulture]
    C --> S["Resource lookup<br/>Strings.de.resx → Strings.resx"]
    F --> N["Number/date formatting<br/>in UI"]
    I[InvariantCulture] --> D["Settings JSON, logs,<br/>machine-readable exports"]
```

**Resource fallback chain:** for `CurrentUICulture = de-AT`, .NET looks in `de-AT`, then `de`, then the neutral resources in the main assembly (`[NeutralResourcesLanguage("en")]`). So ship `Strings.de.resx` (not `de-DE`) unless you really need regional variants; `pt-BR` vs `pt-PT` and `zh-Hans` vs `zh-Hant` are the common cases where you do.

**Globalisation mode gotcha:** .NET on Windows 10 1903+ uses ICU for culture data. If you set `<InvariantGlobalization>true</InvariantGlobalization>` (common in trimming/AOT samples), every culture behaves as invariant and creating a named culture can throw `CultureNotFoundException` — localisation breaks. Leave it `false` for any app with UI (general knowledge of .NET globalization modes).

## WPF on .NET 10: resx + a localisation service

Microsoft's WPF globalisation page lists three options: XML files, resx tables, or the BAML/UID workflow. It also warns that the **LocBaml** sample tool works only with WPF on .NET Framework, not on modern .NET. For a .NET 10 app, use **resx files**. The page doesn't prescribe a modern pattern, so the service below is a common community approach (not an official Microsoft recommendation).

### Step 1: resource files
```
src/MyUtility.App/
  Resources/
    Strings.resx          ← neutral (English) – the fallback
    Strings.de.resx       ← German
    Strings.fr.resx
    Strings.ja.resx
```
In `Strings.resx` set the Custom Tool to `PublicResXFileCodeGenerator` so you get a strongly typed `Strings` class (useful for code, and for compile-time key checks):
Not run — check before use.
```xml
<!-- MyUtility.App.csproj -->
<ItemGroup>
  <EmbeddedResource Update="Resources\Strings.resx">
    <Generator>PublicResXFileCodeGenerator</Generator>
    <LastGenOutput>Strings.Designer.cs</LastGenOutput>
  </EmbeddedResource>
  <Compile Update="Resources\Strings.Designer.cs">
    <DesignTime>True</DesignTime><AutoGen>True</AutoGen><DependentUpon>Strings.resx</DependentUpon>
  </Compile>
</ItemGroup>
<PropertyGroup>
  <!-- Only ship satellite assemblies for languages you actually support (also trims NuGet packages' satellites) -->
  <SatelliteResourceLanguages>en;de;fr;ja</SatelliteResourceLanguages>
</PropertyGroup>
```
Not run — check before use.
```csharp
// AssemblyInfo.cs: the neutral language lives in the main assembly
[assembly: System.Resources.NeutralResourcesLanguage("en")]
```
Build output then contains `de\MyUtility.App.resources.dll`, `fr\...`, and so on. These folders must be included in the publish folder that Velopack packs (they are by default with a folder publish; see [[Packaging and Installers]]). With `PublishSingleFile`, satellite assemblies are bundled into the single exe (general knowledge of .NET 6+ single-file, **unverified** for your exact settings) — check the publish folder either way.

Key naming: `Area_Element_Purpose`, for example `Settings_Theme_Header`, `Tray_Menu_Quit`, `Error_HotkeyInUse_Body`. Never build a key from the English text.

A `<comment>` on every entry tells translators where the string appears:
Not run — check before use.
```xml
<data name="Status_ProfileApplied" xml:space="preserve">
  <value>Profile {0} applied</value>
  <comment>Status bar after a profile is applied. {0} = profile name. Max ~40 chars.</comment>
</data>
```

### Step 2: a bindable localisation service
Not run — check before use.
```csharp
// Localization/Loc.cs
using System.ComponentModel;
using System.Globalization;
using System.Resources;

public sealed class Loc : INotifyPropertyChanged
{
    public static Loc Instance { get; } = new();
    private readonly ResourceManager _rm = MyUtility.App.Resources.Strings.ResourceManager;

    public event PropertyChangedEventHandler? PropertyChanged;

    // Indexer used from XAML: {Binding [Settings_Theme_Header], Source={x:Static loc:Loc.Instance}}
    public string this[string key] =>
        _rm.GetString(key, CultureInfo.CurrentUICulture) ?? $"!{key}!";   // visible marker for missing keys

    public string Format(string key, params object[] args) =>
        string.Format(CultureInfo.CurrentCulture, this[key], args);

    public void SetLanguage(string? cultureName)   // null or "" = follow Windows
    {
        var ui = string.IsNullOrEmpty(cultureName)
            ? CultureInfo.InstalledUICulture
            : CultureInfo.GetCultureInfo(cultureName);
        CultureInfo.CurrentUICulture = ui;
        CultureInfo.DefaultThreadCurrentUICulture = ui;           // new threads / tasks too
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs("Item[]"));  // refresh every indexer binding
    }
}
```
- `CultureInfo.InstalledUICulture` is the OS install language; on a PC where the user added a display language later, the **current user's** display language may differ. `CultureInfo.CurrentUICulture` read *before* you change it is usually the better "follow Windows" value — capture it at startup (**unverified** which one matches user expectations on every Windows 11 setup; test both).
- `Format` should not crash on a bad translation: wrap `string.Format` in `try/catch (FormatException)` and fall back to the neutral string (see troubleshooting).

Not run — check before use.
```xml
<!-- Usage in XAML -->
<Window xmlns:loc="clr-namespace:MyUtility.App.Localization" ...>
  <TextBlock Text="{Binding [Settings_Theme_Header], Source={x:Static loc:Loc.Instance}}" />
  <Button Content="{Binding [Tray_Menu_Quit], Source={x:Static loc:Loc.Instance}}"
          AutomationProperties.Name="{Binding [Tray_Menu_Quit], Source={x:Static loc:Loc.Instance}}" />
</Window>
```
A shorter markup extension (`{loc:Tr Settings_Theme_Header}`) that returns that same binding is a nice upgrade:
Not run — check before use.
```csharp
using System.Windows.Data;
using System.Windows.Markup;

[MarkupExtensionReturnType(typeof(object))]
public sealed class TrExtension(string key) : MarkupExtension
{
    public override object ProvideValue(IServiceProvider sp) =>
        new Binding($"[{key}]") { Source = Loc.Instance, Mode = BindingMode.OneWay }.ProvideValue(sp);
}
// XAML: <TextBlock Text="{loc:Tr Settings_Theme_Header}" />
```
For a simpler app that only switches language on restart, `{x:Static res:Strings.Settings_Theme_Header}` works and is faster, but it never updates live.

### Step 3: startup order
Not run — check before use.
```csharp
// Program.cs / App.OnStartup, before any window is created
var settings = settingsStore.Load();                 // settings.Language: "", "en", "de", ...
Loc.Instance.SetLanguage(settings.Language);
CultureInfo.DefaultThreadCurrentCulture = CultureInfo.CurrentCulture;   // regional format from Windows

// WPF gotcha: bindings format with the element's Language (defaults to en-US), not CurrentCulture.
// The widely used workaround (unverified against current docs):
FrameworkElement.LanguageProperty.OverrideMetadata(typeof(FrameworkElement),
    new FrameworkPropertyMetadata(System.Windows.Markup.XmlLanguage.GetLanguage(
        CultureInfo.CurrentCulture.IetfLanguageTag)));
```
`OverrideMetadata` can only run once per process, which is another reason to make language changes "restart to apply" for formats. Restart with Velopack-friendly code: `Process.Start(Environment.ProcessPath!, "--restarted"); Application.Current.Shutdown();` (single-instance code must allow it: release the mutex first; see [[Tray Startup Single Instance and Hotkeys]]).

### View models
Not run — check before use.
```csharp
// Inject an interface so tests don't depend on resources
public interface ILocalizer { string this[string key] { get; } string Format(string key, params object[] args); }

[RelayCommand]
private async Task ApplyProfileAsync(Profile p)
{
    await _profiles.ApplyAsync(p);
    Status = _loc.Format("Status_ProfileApplied", p.Name);   // "Profile {0} applied" / "Profil {0} angewendet"
}
```
In tests, register a fake `ILocalizer` that returns the key itself, so assertions don't change when wording does ([[Testing MVVM View Models]]).

## WinUI 3 (Windows App SDK 2.x): MRT Core

Windows App SDK 2.0 went GA on 2026-04-29; the current stable patch is **2.7.0** (2026-11-17), serviced until 2027-04-29. 1.8 left servicing on 2026-09-24, so new WinUI apps should be on 2.x.

Steps from Microsoft's MRT Core page:
1. Create `Strings/en-US/Resources.resw`, plus one folder per language using BCP-47 names (`Strings/de-DE/Resources.resw`, `Strings/ja-JP/...`).
2. In XAML, give elements an `x:Uid` and add keys of the form `Uid.Property`:
   Not run — check before use.
   ```xml
   <TextBlock x:Uid="SettingsThemeHeader" />
   <Button x:Uid="QuitButton" />
   ```
   ```
   SettingsThemeHeader.Text                                                     App theme
   QuitButton.Content                                                           Quit
   QuitButton.[using:Microsoft.UI.Xaml.Automation]AutomationProperties.Name     Quit My Utility
   ```
3. In code:
   Not run — check before use.
   ```csharp
   using Microsoft.Windows.ApplicationModel.Resources;
   var rl = new ResourceLoader();
   string s = rl.GetString("Status/ProfileApplied");   // use '/' in place of '.' for dotted names
   // another .resw file (e.g. ErrorMessages.resw):
   var errors = new ResourceLoader(ResourceLoader.GetDefaultResourceFilePath(), "ErrorMessages");
   ```
4. **Packaged** apps: replace the `x-generate` language entry in `Package.appxmanifest` with one `<Resource Language="..."/>` per language.

Not run — check before use.
```xml
<!-- Package.appxmanifest -->
<Resources>
  <Resource Language="en-US" />
  <Resource Language="de-DE" />
  <Resource Language="ja-JP" />
</Resources>
```

**Unpackaged caveats** (important for Velopack-installed WinUI apps):
- You must build `resources.pri` yourself with `makepri new /pr <ProjectRoot> /cf <priconfig.xml> /of resources.pri`. The config must not contain a `<packaging>` section. Copy the PRI next to the exe and rebuild it whenever resources change. Add this as an MSBuild/CI step so it can't be forgotten.
- Unpackaged apps pick the language from the **Windows display language**, not the user's preferred-language list. For an in-app language picker, override it at startup through MRT's resource context or `ApplicationLanguages.PrimaryLanguageOverride` (which of these works unpackaged on 2.x is unverified, so test it). A `Microsoft.Windows.Globalization.ApplicationLanguages` class in the Windows App SDK is the likely candidate for unpackaged apps (**unverified** name and availability).
- `makepri.exe` ships with the Windows SDK (`C:\Program Files (x86)\Windows Kits\10\bin\<version>\x64\makepri.exe`). On GitHub Actions `windows-latest` runners it is present with the SDK (**unverified** path on the current image).

CI step sketch:
Not run — check before use.
```powershell
# scripts/build-pri.ps1 — run after dotnet publish, before vpk pack
$makepri = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makepri.exe" |
           Sort-Object FullName -Descending | Select-Object -First 1
& $makepri.FullName createconfig /cf priconfig.xml /dq en-US /o
# remove the <packaging> section from priconfig.xml here if createconfig added one (required for unpackaged)
& $makepri.FullName new /pr src\MyUtility.WinUI /cf priconfig.xml /of publish\resources.pri /o
if ($LASTEXITCODE -ne 0) { throw "makepri failed" }
```
- Whether the Windows App SDK build targets already generate a usable PRI for unpackaged self-contained output in 2.x is **unverified**; if `publish\resources.pri` (or `<AppName>.pri`) already exists and the app shows translated text, you may not need this step. Check the installed folder, not just the build folder.

## Avalonia 11/12

- Use the same `.resx` + `Loc` indexer approach as WPF. Avalonia bindings support indexers: `{Binding [Settings_Theme_Header], Source={x:Static loc:Loc.Instance}}` (general knowledge; compiled bindings may need `x:CompileBindings="False"` on that binding or a typed approach — **unverified** for Avalonia 12).
- A markup extension returning a binding works as in WPF; Avalonia's `MarkupExtension.ProvideValue` returns the binding object directly.
- Right-to-left: `FlowDirection="RightToLeft"` on the root, as in WPF.
- Avalonia 12 removed BinaryFormatter usage: only **string** resources in resx are safe across the board; avoid embedding images or serialized objects in `.resx` (general .NET 9+ guidance: non-string resx resources relied on BinaryFormatter).
- Avalonia 12 added a native Linux accessibility backend (AT-SPI2), so localised `AutomationProperties.Name` values now matter on Linux too. See [[Accessibility for Desktop Apps]].

## Tauri 2 / web UI
- Frontend: a standard web i18n library (for example **i18next** with JSON files per language, or the framework's own: vue-i18n, svelte-i18n). Library choice and API not verified here.
- Detect the starting language with `navigator.language` in the WebView, or from the Rust side via the OS plugin's locale function (unverified name), then let the user override in settings (store it with `tauri-plugin-store`).
- Rust-side strings (tray menu, native dialogs, notifications) need their own catalogue. Project Fluent (`fluent` crate) or a simple JSON map shared with the frontend both work (unverified crates). Rebuild the tray menu when the language changes, because Tauri menu item text is set at creation (unverified behaviour).
- Use `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.PluralRules` and `Intl.RelativeTimeFormat` in the WebView. They're built in and handle plurals properly.
- WebView2 on Windows reports `navigator.language` from the WebView2 language settings, which normally follow the Windows display language (general knowledge, **unverified** in edge cases).

## Electron (45.x)
- `app.getLocale()` (UI language Chromium uses), `app.getSystemLocale()` (regional format) and `app.getPreferredSystemLanguages()` (the user's ordered list) are available in the **main** process after `ready` (general knowledge of Electron APIs; verify on 45.x).
- Use a web i18n library in the renderer; send the chosen language from main via the preload bridge ([[IPC and Background Workers]] section 8).
- Native menus (`Menu.buildFromTemplate`), tray tooltips, dialogs and notifications are built in the main process: keep a small catalogue there and rebuild the menu on language change.
- `app.commandLine.appendSwitch('lang', 'de')` before `ready` forces Chromium's UI locale (affects built-in context menus and spellchecker) (**unverified** on current versions).

## Plurals, gender and sentence building
- Never concatenate fragments: `"Deleted " + n + " files"` can't be translated. Use whole sentences with placeholders: `"{0} files deleted"`.
- Plural rules differ: English has 2 forms, Polish and Russian 3–4, Arabic 6, Japanese 1. .NET has no built-in plural-rules API. Options:
  - Keep separate keys for 0 / 1 / many and accept imperfection in some languages.
  - Use an ICU MessageFormat library for .NET such as MessageFormat.NET or SmartFormat (unverified packages).
  - In the WebView, use `Intl.PluralRules`.
- Placeholders must be **positional** (`{0}`, `{1}`), so translators can reorder them.
- Give translators a comment for every string (resx `<comment>`, resw comment column): where it appears, max length, what `{0}` is.
- **Gender and grammatical case:** "Profile {0} applied" works in German because "Profil" is fixed; "{0} was deleted" where `{0}` is "the profile" / "the hotkey" does not (der/die/das). Prefer one string per object type over a generic sentence with an inserted noun.

### CLDR plural categories (integers)

| Language | Categories used for whole numbers | Rule (n = count) |
|---|---|---|
| English, German, Dutch, Swedish, Italian, Spanish | `one`, `other` | one: n = 1 |
| French, Brazilian Portuguese | `one`, `other` (+ `many` for very large numbers in recent CLDR) | one: n = 0 or 1 |
| Russian, Ukrainian | `one`, `few`, `many` | one: n%10=1 and n%100≠11; few: n%10 in 2–4 and n%100 not in 12–14; many: otherwise |
| Polish | `one`, `few`, `many` | one: n = 1; few: n%10 in 2–4 and n%100 not in 12–14; many: otherwise |
| Czech, Slovak | `one`, `few`, `other` | one: 1; few: 2–4; other |
| Arabic | `zero`, `one`, `two`, `few`, `many`, `other` | 0; 1; 2; n%100 in 3–10; n%100 in 11–99; other |
| Japanese, Chinese, Korean, Turkish (for nouns after numbers), Vietnamese | `other` only | — |

Rules summarised from CLDR plural rules for integers only (decimals have extra rules); **verify against the CLDR chart** before shipping a language.

ICU MessageFormat string (what translators edit when you use an ICU library or `Intl` + a formatter):
```
{count, plural,
  =0    {No profiles}
  one   {# profile}
  other {# profiles}}
```
Russian version of the same key:
```
{count, plural,
  one   {# профиль}
  few   {# профиля}
  many  {# профилей}
  other {# профиля}}
```

Minimal C# plural selector if you don't want a dependency (integers only, the languages above):
Not run — check before use.
```csharp
public static class Plural
{
    public static string Category(string lang, long n)
    {
        n = Math.Abs(n);
        long m10 = n % 10, m100 = n % 100;
        return lang switch
        {
            "ru" or "uk" => m10 == 1 && m100 != 11 ? "one"
                          : m10 is >= 2 and <= 4 && m100 is < 12 or > 14 ? "few" : "many",
            "pl"         => n == 1 ? "one"
                          : m10 is >= 2 and <= 4 && m100 is < 12 or > 14 ? "few" : "many",
            "cs" or "sk" => n == 1 ? "one" : n is >= 2 and <= 4 ? "few" : "other",
            "fr" or "pt" => n is 0 or 1 ? "one" : "other",     // pt-BR rule; pt-PT differs (n = 1)
            "ar"         => n == 0 ? "zero" : n == 1 ? "one" : n == 2 ? "two"
                          : m100 is >= 3 and <= 10 ? "few" : m100 is >= 11 and <= 99 ? "many" : "other",
            "ja" or "zh" or "ko" or "vi" or "tr" => "other",
            _            => n == 1 ? "one" : "other",
        };
    }

    // Keys: Files_Deleted_one, Files_Deleted_few, Files_Deleted_many, Files_Deleted_other ...
    public static string Format(ILocalizer loc, string baseKey, long n)
    {
        string lang = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        string key = $"{baseKey}_{Category(lang, n)}";
        string template = loc[key];
        if (template.StartsWith('!')) template = loc[$"{baseKey}_other"];   // missing category → other
        return string.Format(CultureInfo.CurrentCulture, template, n);
    }
}
```
- Operator precedence check: `m10 is >= 2 and <= 4 && m100 is < 12 or > 14` parses as `(m10 is >= 2 and <= 4) && (m100 is (< 12 or > 14))` because `or` is a pattern combinator inside `is`. Add parentheses if in doubt.
- The neutral English resx needs `_one` and `_other`; each translation supplies the categories its language uses.

## Formatting numbers, dates, units
Not run — check before use.
```csharp
var c = CultureInfo.CurrentCulture;
string fps = 143.6.ToString("N1", c);                 // de-DE: "143,6"   en-US: "143.6"
string when = DateTime.Now.ToString("g", c);           // short date + time in the user's format
string size = (bytes / 1024.0 / 1024.0).ToString("N1", c) + " " + _loc["Unit_MB"];
string price = 9.99m.ToString("C", CultureInfo.GetCultureInfo("de-DE"));   // only for display, never for payment logic

// Parsing user input: use CurrentCulture; parsing files: InvariantCulture
double.TryParse(input, NumberStyles.Float, c, out var v);
double.Parse(jsonValue, CultureInfo.InvariantCulture);
```
- Hotkey names: show key names through the OS when possible (localised "Strg" on German keyboards), and store them in settings in an invariant form (`Ctrl+Shift+F9`). `GetKeyNameTextW` gives the localised name for a scan code (Win32, general knowledge).
- Keyboard layouts: don't assign default hotkeys to characters that move between layouts (`Z`/`Y` on German, `/` on many layouts). Function keys and digits are safest. See [[Hotkeys, Audio, Input and RGB]].
- Sorting user-visible lists: `StringComparer.Create(CultureInfo.CurrentCulture, ignoreCase: true)`. Comparing identifiers and keys: `StringComparison.Ordinal`.
- Classic trap: the Turkish "i" (`"file".ToUpper()` in tr-TR gives a dotted capital I). Use `ToUpperInvariant()` for identifiers.
- Relative times ("3 minutes ago") have no built-in .NET formatter; use resource strings per unit with plurals, or `Intl.RelativeTimeFormat` in a WebView.
- Units: show `°C`/`°F`, MB vs MiB and 12/24-hour clock according to the region, not the UI language (`RegionInfo.CurrentRegion.IsMetric` for metric/imperial).
- Currency in a price shown to buyers comes from your payment provider's localised checkout, not from `ToString("C")` ([[Monetisation and Payments]]).

## Right-to-left (Arabic, Hebrew)
- WPF: set `FlowDirection="RightToLeft"` on the window root when the UI culture's `TextInfo.IsRightToLeft` is true. Children inherit it.
- WinUI: `FlowDirection` on the root element (and manifest/MRT can flip some resources automatically; unverified).
- Use `Margin`/`Padding` symmetrically or let layout mirror. Icons that imply direction (back arrow, "next") must flip. Logos, media controls and numbers must not.
- Test with a real RTL language, not just a pseudo-locale.
- Mixed text (an English product name inside Arabic text) may need Unicode direction marks (`U+200F` RLM / `U+200E` LRM) to render punctuation on the right side (general Unicode knowledge).

## Text expansion, fonts and layout
- German and Finnish strings are often 30–40% longer than English, and short English labels ("OK", "Save") can double. Design cards and buttons to **wrap or grow**, never to clip. No fixed widths on buttons with text.
- Japanese, Chinese and Korean need fonts with those glyphs: Segoe UI Variable falls back automatically through the system font fallback, but custom brand fonts usually don't cover CJK, so keep them for headings only.
- Avoid text baked into images (screenshots in onboarding, icons with letters).
- Keep tray tooltips short: the tooltip text field is limited in length (128 characters for `szTip` in `NOTIFYICONDATA`, unverified for your API wrapper).
- CJK input uses IMEs: make sure text boxes accept composition (don't handle `KeyDown` in a way that eats IME keys) and that hotkey capture fields ignore IME composition events.

## Pseudo-localisation (the cheapest test)
Generate a fake language that makes strings longer and adds accents, then run the app in it. Unexternalised strings stand out (they're plain English) and clipping shows immediately.
Not run — check before use.
```powershell
# scripts/pseudo-loc.ps1 — writes Strings.qps-ploc.resx from Strings.resx
param([string]$Src = "src/MyUtility.App/Resources/Strings.resx")
$map = @{ a='à'; e='é'; i='î'; o='ö'; u='ü'; A='Å'; E='É'; I='Î'; O='Ö'; U='Ü'; c='ç'; n='ñ' }
[xml]$x = Get-Content $Src -Encoding UTF8
foreach ($d in $x.root.data) {
    $v = $d.value
    # keep {0}-style placeholders intact
    $parts = [regex]::Split($v, '(\{\d+[^}]*\})')
    $out = ($parts | ForEach-Object { if ($_ -match '^\{\d') { $_ } else { -join ($_.ToCharArray() | ForEach-Object { if ($map.ContainsKey([string]$_)) { $map[[string]$_] } else { $_ } }) } }) -join ''
    $pad = '~' * [math]::Ceiling($v.Length * 0.4)          # +40% length
    $d.value = "[$out$pad]"                                 # brackets reveal truncation
}
$x.Save(($Src -replace '\.resx$', '.qps-ploc.resx'))
```
Run with a hidden `--lang qps-ploc` flag (`qps-ploc` is a Windows pseudo-locale name, unverified that `CultureInfo.GetCultureInfo("qps-ploc")` resolves on every Windows build, so fall back to a custom culture name if it throws). Remove the file from release builds, or exclude it with `SatelliteResourceLanguages`.

- PowerShell hashtables are **case-insensitive** by default, so `$map` above maps both `a` and `A` to whichever entry was added last. Use `$map = [System.Collections.Hashtable]::new([StringComparer]::Ordinal)` and add entries one by one if you want case-correct accents. **Correction (2026-11-28):** a hash literal containing both `a` and `A` doesn't silently overwrite; PowerShell refuses to parse it ("Duplicate keys ... are not allowed in hash literals"), so the script above fails as written. The Worked example below has a fixed version.
- Windows also has `qps-plocm` (mirrored, for RTL layout testing) — same caveat about resolution (**unverified**).

## Installers, Store listing and website
- **Velopack** Setup.exe: whether its UI and shortcut names can be localised is unverified. Keep `--packTitle` short and neutral (the product name), since it becomes the shortcut name.
- **Inno Setup**: supports multiple installer languages through a `[Languages]` section with `.isl` message files and can auto-select based on the system (check the Inno help for the exact entries, unverified here).
- **MSIX / Store**: the package manifest declares supported languages (`<Resources><Resource Language=…/>`), and Partner Center lets you add a store listing (description, screenshots, keywords) per language (unverified details). For MSIX submissions the listing languages are expected to match languages the package declares; for EXE/MSI submissions you pick listing languages freely (**unverified**; check Partner Center's "Manage Store listing languages" page). Localised screenshots convert noticeably better on store pages (general marketing advice, unverified).
- **winget** manifests support locale manifest files for descriptions (unverified, see [[Packaging and Installers]]).
- Website: localise at least the download page, pricing and the "SmartScreen / antivirus warning" help page ([[Code Signing and SmartScreen]], [[Antivirus False Positives]]).
- Toasts and tray menus are app strings too: route them through the same `ILocalizer`.

## Translation workflow
1. Developers add keys in English only (`Strings.resx`), with a comment.
2. CI checks: every key in every language file exists in the neutral file, and placeholder counts match (`{0}` in English means `{0}` in German).
3. Export for translators: resx/resw are XML and most translation tools import them directly. XLIFF is the usual exchange format if a tool needs it (Multilingual App Toolkit used to do this for Visual Studio; its current status is unverified).
4. Translation platforms: Crowdin, Weblate (self-hostable, free for open source) or Lokalise, all with GitHub integration (features and pricing unverified). For a small app, a shared spreadsheet plus a script that writes resx files is fine.
5. Release gating: a language ships only when it is at least ~95% translated. Missing keys fall back to English automatically thanks to resource fallback.
6. AI-assisted translation: an LLM can draft translations from the resx comments and glossary; give it the plural categories per language and forbid touching placeholders, then have a native speaker review. See [[Prompt Engineering for App Features]] for prompt structure.

CI check (xUnit) that catches most mistakes:
Not run — check before use.
```csharp
public class ResourceTests
{
    private static readonly string[] Langs = ["de", "fr", "ja"];

    [Fact]
    public void All_languages_have_same_keys_and_placeholders()
    {
        var rm = MyUtility.App.Resources.Strings.ResourceManager;
        var neutral = rm.GetResourceSet(CultureInfo.InvariantCulture, true, true)!
                        .Cast<DictionaryEntry>().ToDictionary(e => (string)e.Key, e => (string)e.Value!);
        foreach (var lang in Langs)
        {
            var set = rm.GetResourceSet(CultureInfo.GetCultureInfo(lang), true, false);
            Assert.NotNull(set);
            foreach (DictionaryEntry e in set!)
            {
                Assert.True(neutral.ContainsKey((string)e.Key), $"{lang}: extra key {e.Key}");
                int Count(string s) => Regex.Matches(s, @"\{\d+").Count;
                Assert.Equal(Count(neutral[(string)e.Key]), Count((string)e.Value!));
            }
        }
    }
}
```
- Plural keys (`_few`, `_many`) exist in translations but not in English, so exclude keys that end in a CLDR category from the "extra key" assertion, or check them against their `_other` sibling instead.
- Also add a test that every translated string survives `string.Format(template, dummyArgs)` without `FormatException`.

## Quick reference

| Task | API / setting |
|---|---|
| UI language | `CultureInfo.CurrentUICulture`, `CultureInfo.DefaultThreadCurrentUICulture` |
| Regional format | `CultureInfo.CurrentCulture`, `CultureInfo.DefaultThreadCurrentCulture` |
| Machine-readable files | `CultureInfo.InvariantCulture` (System.Text.Json is invariant by default) |
| OS install language | `CultureInfo.InstalledUICulture` |
| Look up a string | `ResourceManager.GetString(key, culture)` |
| Neutral language | `[assembly: NeutralResourcesLanguage("en")]` |
| Ship only some satellites | `<SatelliteResourceLanguages>en;de;fr</SatelliteResourceLanguages>` |
| Keep cultures working | `<InvariantGlobalization>false</InvariantGlobalization>` |
| WPF binding culture | `FrameworkElement.LanguageProperty.OverrideMetadata(...)` or `ConverterCulture` |
| RTL check | `CultureInfo.CurrentUICulture.TextInfo.IsRightToLeft` → `FlowDirection.RightToLeft` |
| Metric or imperial | `RegionInfo.CurrentRegion.IsMetric` |
| Culture-aware sort | `StringComparer.Create(CultureInfo.CurrentCulture, ignoreCase: true)` |
| Identifier compare | `StringComparison.Ordinal`, `ToUpperInvariant()` |
| WinUI string in code | `new Microsoft.Windows.ApplicationModel.Resources.ResourceLoader().GetString("Key/Sub")` |
| WinUI XAML | `x:Uid="Name"` + `Name.Property` keys in `.resw` |
| Unpackaged PRI | `makepri new /pr <root> /cf priconfig.xml /of resources.pri` |
| Web formatting | `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.PluralRules`, `Intl.RelativeTimeFormat` |
| Electron locale | `app.getLocale()`, `app.getSystemLocale()`, `app.getPreferredSystemLanguages()` |

## Testing checklist
- [ ] Pseudo-locale run: no plain-English strings, no clipped text, no layout overlap.
- [ ] Each shipped language opened once on the main flows (onboarding, settings, purchase/licence, update dialog, errors, tray menu, toasts).
- [ ] UI English + regional format German (`de-DE`): numbers show commas, settings JSON still uses invariant dots after save/load.
- [ ] Turkish regional format (`tr-TR`): identifiers and hotkey parsing still work.
- [ ] Narrator reads localised automation names.
- [ ] RTL language (if shipped): mirrored layout, icons flipped where needed.
- [ ] Language override persists across updates and restarts.
- [ ] Unpackaged WinUI: `resources.pri` present next to the exe in the installed folder.
- [ ] Plurals checked for 0, 1, 2, 5, 11, 21, 22, 25 in Russian/Polish if shipped.
- [ ] Trimmed/AOT build: `InvariantGlobalization` is off and satellites are present.

## Errors and fixes

| Symptom / error text | Cause | Fix |
|---|---|---|
| App always English despite Windows in German | Satellite folder missing from publish, or `SatelliteResourceLanguages` excludes it | Check `publish\de\*.resources.dll` exists and is in the Velopack package |
| `MissingManifestResourceException: Could not find the resource "MyUtility.App.Resources.Strings.resources" among the resources embedded in the assembly` | Neutral resx not embedded, wrong namespace/RootNamespace, or file renamed without regenerating the designer | Check `EmbeddedResource` item and that the designer's `ResourceManager` base name matches the namespace + folder |
| `CultureNotFoundException: Only the invariant culture is supported in globalization-invariant mode` | `InvariantGlobalization=true` in the csproj (often copied from an AOT sample) | Set it to `false` for UI apps |
| Numbers in bindings show `1.5` on a German PC (WPF) | WPF bindings use `FrameworkElement.Language` (en-US default) | `LanguageProperty.OverrideMetadata` at startup, or `ConverterCulture` |
| Settings file fails to load after changing region | Saved with current culture | Serialise with `InvariantCulture` (System.Text.Json is invariant by default) |
| `!Key_Name!` shown in UI | Missing key in neutral resx | Add it; the CI key test should catch it |
| `FormatException: Input string was not in a correct format` when showing a translated message | Translator broke a placeholder (`{O}`, `{0` or an unescaped `{`) | Placeholder test in CI; `Format` falls back to the neutral string on `FormatException` |
| Live language switch updates some text but not all | `x:Static` used in places, or code-built strings cached | Use the `Loc` binding everywhere, or make it restart-to-apply |
| WinUI unpackaged shows keys or empty text | No `resources.pri` next to the exe | Run `makepri` in the build and copy the PRI |
| WinUI: `COMException: ResourceMap Not Found.` (HRESULT `0x80073B1F`) | `ResourceLoader` can't find a PRI / resource map (unpackaged without PRI, or wrong resource file name) | Ship `resources.pri`; check the `.resw` file name passed to `ResourceLoader` |
| WinUI: `NamedResource Not Found` (HRESULT `0x80073B17`) | Key missing, or `.` used instead of `/` in `GetString` | Use `Key/Sub` in code; add the key to the neutral `.resw` |
| WinUI picks the wrong language unpackaged | Unpackaged apps use the display language | Explicit override at startup (test on 2.x) |
| Translator broke a placeholder (`{O}` instead of `{0}`) | Manual editing | Placeholder-count test in CI, `string.Format` wrapped in try/catch that falls back to English |
| Background-thread strings in the wrong language | `CurrentUICulture` set only on the UI thread | Set `CultureInfo.DefaultThreadCurrentUICulture` |
| `ToUpper()` breaks an identifier on Turkish PCs | Culture-sensitive casing (dotted İ) | `ToUpperInvariant()` / ordinal comparisons |
| Pseudo-locale script maps `A` to `à` | PowerShell hashtable is case-insensitive | Use an ordinal-comparer hashtable |
| Store rejects or hides a listing language (MSIX) | Listing language not declared in the package (**unverified** rule) | Add the `<Resource Language>` to the manifest, or remove the listing language |

## Worked example
**Goal:** ship a game-launcher tray app in English and German, with a pseudo-localised build that catches clipped text and hard-coded strings before the translator starts.

**Step 1 — externalise and key the strings** (`Resources/Strings.resx`): `Tray_Menu_Settings`, `Tray_Menu_Quit`, `Launching_Toast` = "Launching {0}", `Settings_LibraryFolder_Label`, `Settings_GamesFound` (plural, see Step 4). Keys never contain English text.

**Step 2 — generate the pseudo-locale** from the English file on every build, so new strings are covered automatically. This is the script from the pseudo-localisation section with the case-sensitive map fix applied.

Not run — check before use.
```powershell
# tools/pseudo-loc.ps1 : Strings.resx -> Strings.qps-ploc.resx  (accents, +40% length, brackets, placeholders kept)
param([string]$In = "src/GameLauncher.App/Resources/Strings.resx")
$map = [System.Collections.Generic.Dictionary[string,string]]::new()   # case-sensitive (a PowerShell @{} hashtable is not)
'a=á','e=é','i=í','o=ó','u=ú','A=Å','E=É','I=Î','O=Ö','U=Ü','c=ç','n=ñ','s=š','y=ý' | ForEach-Object { $k, $v = $_ -split '='; $map[$k] = $v }
[xml]$x = Get-Content $In -Raw -Encoding UTF8
foreach ($d in $x.root.data) {
  $src = $d.value
  $parts = [regex]::Split($src, '(\{[^}]+\})')            # keep {0}, {count} etc. untouched
  $out = ($parts | ForEach-Object {
            if ($_ -match '^\{[^}]+\}$') { $_ }
            else { -join ($_.ToCharArray() | ForEach-Object { $ch = "$_"; if ($map.ContainsKey($ch)) { $map[$ch] } else { $ch } }) }
         }) -join ''
  $pad = [math]::Ceiling($src.Length * 0.4)
  $d.value = "[" + $out + ("~" * $pad) + "]"
}
$x.Save(($In -replace '\.resx$', '.qps-ploc.resx'))
```
(Whether `qps-ploc` resolves as a culture on every Windows build is **unverified**; if it doesn't, generate the same file under another culture you don't ship and select it with a `--lang` switch.)

**Step 3 — ship only real languages** in the publish output.

Not run — check before use.
```xml
<!-- GameLauncher.App.csproj -->
<PropertyGroup>
  <SatelliteResourceLanguages>en;de</SatelliteResourceLanguages>   <!-- add qps-ploc only in a Debug/pseudo build -->
  <InvariantGlobalization>false</InvariantGlobalization>
</PropertyGroup>
```

**Step 4 — handle the plural properly.** "1 game found" / "3 games found" in English, the same two forms in German, but write it through a plural-aware formatter so Polish later doesn't need a code change (CLDR categories in the table above).

**Step 5 — run the pseudo build** with `--lang qps-ploc` at 150 % scaling. Anything still in plain English is hard-coded; anything with a missing `]` is clipped. Fix layout to grow (auto-width buttons, wrapping text) rather than shortening strings.

**Step 6 — send `Strings.resx` to the translator** with a screenshot per screen and a note for each placeholder ("{0} = game name, e.g. Celeste"). Gate the German release at about 95 % translated. Toasts, the tray menu, the installer and the Store listing are all separate translation items.

**Notes / markdown app notes:** never translate or localise the note file format (front-matter keys, sync metadata), CSV export headers or log messages (keep them invariant), and make sure the editor handles IME composition correctly, so shortcuts and autosave don't fire mid-composition (test Japanese input).

## What great looks like

| Area | Acceptance bar |
|---|---|
| No hard-coded text | Every user-visible string, accessible name, tooltip, toast and tray menu item comes from resources; a pseudo-localised build shows no untranslated English |
| Layout | Pseudo-localised strings (+30–40% length, accents) don't clip or overlap at 100% and 200% text size; right-to-left languages mirror correctly if supported |
| Formatting | Dates, numbers, currencies and plurals use the user's culture (ICU / `CultureInfo`, ICU MessageFormat or equivalent plural rules), never string concatenation |
| Fallback | Missing translations fall back to the neutral language without crashing; the language picker shows each language in its own name |
| Process | Translators work from a resource format with context comments and screenshots; new strings are flagged per release |
| Stores | Store listings, screenshots and installer text localised for the same languages as the app |
| Cross-stack | Tauri/Electron UIs use the same keys and plural rules as native parts (tray menus, notifications) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Building sentences by concatenation (`"Deleted " + n + " files"`) | Full-sentence resources with placeholders and plural forms |
| `ToString()` / `string.Format` without a culture for machine data | `CultureInfo.InvariantCulture` for files, logs and protocols; current culture only for display |
| Setting `InvariantGlobalization=true` to save size in a localised app | It breaks culture-aware formatting; keep ICU |
| Translating accessible names separately (or not at all) | Same resource files for visible text and `AutomationProperties.Name` |
| Fixed-width buttons sized for English | Auto-sizing layouts; test with pseudo-localisation |
| Assuming two plural forms | Use CLDR plural categories (one, few, many, other…) |
| Shipping machine translation unreviewed for a paid app | At least a native review for main flows and store text; mark machine-translated languages as such |

## Pitfalls

- **Building keys from English text** (`Strings["Save changes"]`). Any copy edit breaks every translation.
- **Concatenating fragments** or inserting nouns into sentences. Use whole sentences per case.
- **One culture for everything.** UI language ≠ regional format ≠ invariant file format.
- **`InvariantGlobalization=true` copied from a trimming guide.** Silently kills localisation.
- **Fixed-width buttons and cards.** German text clips; design to grow.
- **Live language switching via `OverrideMetadata`.** It works once per process; restart instead.
- **Unpackaged WinUI without a PRI.** Works on your dev box (VS deploys one), fails in the Velopack install.
- **Shipping half-translated languages.** Mixed-language UIs look broken; gate at ~95%.
- **Brand fonts for body text in CJK.** Missing glyphs fall back inconsistently; keep brand fonts for headings.
- **Default hotkeys on layout-dependent keys** (`Z`, `Y`, `/`, `;`).

## Key takeaways
- Externalise strings from the first commit. It's cheap then and expensive later.
- WPF on .NET: resx + satellite assemblies + a small bindable `Loc` service. LocBaml is .NET Framework only. Avalonia uses the same pattern.
- WinUI 3: MRT Core `.resw` + `x:Uid`. Unpackaged apps must build `resources.pri` with makepri and follow the display language by default.
- Keep UI language (`CurrentUICulture`) and formats (`CurrentCulture`) separate, and write files with `InvariantCulture`.
- Plurals follow CLDR categories, not "1 vs many". Use ICU MessageFormat, `Intl.PluralRules`, or a per-language selector.
- Pseudo-localise to find hard-coded strings and clipping before any translator sees the app.

## Feature ideas to reuse
- A "Language" setting with "Use Windows setting" as default and a restart prompt.
- A hidden `--lang qps-ploc` switch for pseudo-localisation screenshots.
- "Help translate" link in About that points to a Weblate/Crowdin project, with translators credited in the About page.
- Shared `YourCompany.Desktop.Localization` package with `Loc`, `TrExtension`, `ILocalizer`, `Plural` and the CI resource tests, reused by every app (pairs with the shell package idea in [[Desktop Starter Template]]).
- A "Report a translation problem" item in the Help menu that opens a pre-filled issue with the key name (show key names in a debug overlay with `--show-keys`).

## FAQ
**Do I need localisation for an English-only launch?** Externalise strings anyway. It costs minutes on day one and weeks later, and it also gives automation tests stable keys.

**resx or something else for WPF on .NET 10?** resx with satellite assemblies and a small bindable `Loc` service. LocBaml is .NET Framework only.

**Why does my unpackaged WinUI app show empty text after install?** The `resources.pri` file wasn't built or copied next to the exe. Build it with `makepri` in CI; details in the WinUI 3 section.

**Can users switch language without restarting?** Possible with a bindable `Loc` service, but restart-to-apply is simpler and more reliable. Most utilities do that.

**How do I format numbers and dates?** `CurrentCulture` for what the user sees, `InvariantCulture` for anything saved or parsed by code (settings, logs, CSV).

**What about right-to-left languages?** Set `FlowDirection` from the culture at start-up and test mirrored layouts and icons; see the RTL section. Only take on Arabic or Hebrew when you have a translator and a tester.

**Which languages first for an English-language gaming utility?** Usually German, French, Spanish and Brazilian Portuguese; check your own download stats or Store analytics before paying for translation (general guidance, **unverified** for your audience).

**Should default hotkeys change per keyboard layout?** Yes, avoid layout-dependent keys like `Z`, `Y`, `/` and `;`; prefer function keys and letters common to QWERTY, QWERTZ and AZERTY. See [[Tray Startup Single Instance and Hotkeys]].

## Unverified / changes fast

- WPF `FrameworkElement.LanguageProperty.OverrideMetadata` workaround against current docs.
- `qps-ploc` / `qps-plocm` resolving via `CultureInfo.GetCultureInfo` on every Windows build.
- WinUI unpackaged language override API on Windows App SDK 2.x (`ApplicationLanguages.PrimaryLanguageOverride` vs a Windows App SDK `Microsoft.Windows.Globalization` class); whether 2.x build targets already produce a PRI for unpackaged output; `makepri` path on CI images.
- Avalonia 12 compiled bindings with indexer syntax.
- Single-file publish bundling of satellite assemblies.
- Velopack Setup UI localisation; Inno Setup `[Languages]` entries; winget locale manifests; Partner Center listing-language rules.
- Electron locale APIs on 45.x; Chromium `--lang` switch.
- .NET ICU MessageFormat packages (MessageFormat.NET, SmartFormat); translation platform features and prices; Multilingual App Toolkit status.
- CLDR plural rules change occasionally (French gained `many` for large numbers) — re-check the chart per release.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and Files show resw/resx localisation at scale with community translations.
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] — Build Kit list of culture, encoding and text assumptions that break localised apps.
- [[Cookbook - WPF and WinUI UI Recipes]] and [[Errors and Fixes - WPF and WinUI]] — resource lookup and PRI errors.
- [[Standards, RFCs and Specs Every App Developer Meets]] — BCP 47 language tags, Unicode CLDR.
- [[Official Documentation Directory]] — .NET globalisation and Windows App SDK resource docs.
- .NET globalisation and localisation: https://learn.microsoft.com/en-us/dotnet/core/extensions/globalization-and-localization
- MRT Core (Windows App SDK resources): https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/mrtcore/mrtcore-overview
- CLDR plural rules: https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html

## Sources
- https://learn.microsoft.com/en-us/dotnet/desktop/wpf/advanced/wpf-globalization-and-localization-overview — resx/XML/BAML options; LocBaml is .NET Framework only
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/mrtcore/localize-strings — `.resw`, `x:Uid`, `ResourceLoader`, manifest languages, unpackaged `makepri` steps
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.0 GA 2026-04-29, 2.7.0 stable 2026-11-17, 1.8 out of servicing 2026-09-24 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/design/accessibility/basic-accessibility-information — localised automation names
- https://v2.tauri.app/plugin/store/ — persisting the language override in Tauri
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12: BinaryFormatter removed, AT-SPI2 Linux accessibility (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 current (checked 2026-11)
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS baseline (checked 2026-11)
- https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html — CLDR plural rules (reference for the table; not re-fetched this session, **verify**)

## Related
- [[Modern Windows Look and Fluent Design]] — layout that grows, fonts
- [[MVVM and Dependency Injection]] — registering `ILocalizer`
- [[Accessibility for Desktop Apps]] · [[Accessibility Checklist]] — localised automation names
- [[Tray Startup Single Instance and Hotkeys]] — restart-to-apply and hotkey naming
- [[Notifications Settings Logging and System Integration]] — toasts and settings that carry the language
- [[Local Data Storage and Encryption]] — invariant settings files
- [[Packaging and Installers]] — satellites in the package, installer languages
- [[Cross-Platform Desktop Frameworks Compared]] — i18n per framework
- [[Testing MVVM View Models]] — fake localiser in tests
- [[Desktop App Release Checklist]]

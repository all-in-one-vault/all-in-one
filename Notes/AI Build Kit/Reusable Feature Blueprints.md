---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, blueprints, wpf, ux, templates]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Step-by-step designs and C#/WPF code skeletons (with web and Roblox notes) for the features almost every app needs: searchable settings, onboarding, update notification, crash reporter, feedback form, licence activation, telemetry consent, theme switcher, hotkey picker, log viewer and diagnostics export, command palette and a what's-new dialog."
use-when: ["starting a new desktop app and wiring the standard features", "an AI agent needs a known-good shape for a settings screen, crash reporter or licence screen", "adding a command palette or hotkey picker to a WPF app", "building first-run onboarding and telemetry consent", "porting a standard feature to a web app or Roblox game"]
stack: [csharp, dotnet, wpf, communitytoolkit-mvvm, typescript, react, luau, roblox]
level: intermediate
---

# Reusable Feature Blueprints

Twelve features nearly every app ends up needing. Each has: what good looks like, the steps, a C#/WPF skeleton (MVVM with CommunityToolkit.Mvvm), and notes for web and Roblox. They share a few core services so they plug together. Feature inspiration and which popular apps do these well: [[Feature Ideas Bank]] and [[UI Patterns That Keep Users]].

> [!summary] TL;DR
> - Build four **shared services** first: `ISettingsStore` (versioned JSON in `%AppData%`), `IAppInfo` (version, paths, channel), `ILogSink` (Serilog rolling files), `IConsentService`. Every blueprint below uses them.
> - **Settings with search:** settings are data (a registry of `SettingDefinition`s with keywords), the UI is generated or bound per category, and search filters that registry. Ctrl+F focuses search.
> - **Crash reporter:** global handlers write a crash file first, then on next start show "Send report?" with a preview of exactly what's sent. Never send silently without consent.
> - **Licence activation, update notification, what's new** are small state machines; write the states down before the UI.
> - **Command palette** (Ctrl+Shift+P / Ctrl+K) = a list of `AppCommand { Title, Keywords, Shortcut, Execute }` with fuzzy filtering. Once you have it, every feature registers commands.
> - Keep every blueprint **keyboard accessible and theme-aware** from day one; retrofitting is harder. See [[Accessibility for Desktop Apps]].

## Use this note when

- You're wiring a new app's standard features and want the shape, not a blank page.
- An AI assistant is about to invent its own crash reporter or settings system.

Read something else when:
- You want a whole starter project layout: [[Desktop Starter Template]].
- You want MVVM and DI fundamentals: [[MVVM and Dependency Injection]].
- You want onboarding psychology and examples: [[Onboarding Patterns That Work]] and [[First-Time User Experience]].
- You want settings/notifications/system integration detail: [[Notifications Settings Logging and System Integration]].
- You want settings layouts from real apps: [[App Layout Patterns - Dashboards, Settings and Tray Popups]] and [[Dashboard and Settings Screen References]].

## 0. Shared foundation

Packages assumed (check current versions): `CommunityToolkit.Mvvm`, `Microsoft.Extensions.Hosting`, `Serilog.Extensions.Hosting`, `Serilog.Sinks.File`. A Fluent look via WPF's built-in Fluent theme (.NET 9+) or WPF-UI. See [[Modern Windows Look and Fluent Design]].

Not run — check before use.
```csharp
// Core/AppInfo.cs
public interface IAppInfo
{
    string Name { get; }
    Version Version { get; }
    string Channel { get; }          // "stable" | "beta"
    string DataDir { get; }          // %AppData%\MyApp
    string LogDir { get; }           // %LocalAppData%\MyApp\logs
}

public sealed class AppInfo : IAppInfo
{
    public string Name => "MyApp";
    public Version Version { get; } = typeof(AppInfo).Assembly.GetName().Version ?? new Version(0, 0);
    public string Channel { get; init; } = "stable";
    public string DataDir { get; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MyApp");
    public string LogDir { get; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MyApp", "logs");
}

// Core/Settings.cs : versioned, atomic writes, backup before migration
public sealed record AppSettings
{
    public int SchemaVersion { get; init; } = 3;
    public string Theme { get; init; } = "System";              // System | Light | Dark
    public bool StartWithWindows { get; init; }
    public string? ToggleHotkey { get; init; } = "Ctrl+Alt+M";
    public bool? TelemetryConsent { get; init; }                 // null = not asked yet
    public bool CrashReportsConsent { get; init; } = true;       // still asks per report
    public bool OnboardingDone { get; init; }
    public string? LastSeenVersion { get; init; }
    public string UpdateChannel { get; init; } = "stable";
    public DateTimeOffset? SkipUpdateUntil { get; init; }
}

public interface ISettingsStore
{
    AppSettings Current { get; }
    event EventHandler<AppSettings>? Changed;
    Task UpdateAsync(Func<AppSettings, AppSettings> change);
}

public sealed class JsonSettingsStore : ISettingsStore
{
    private readonly string _path;
    private readonly SemaphoreSlim _gate = new(1, 1);
    public AppSettings Current { get; private set; }
    public event EventHandler<AppSettings>? Changed;

    public JsonSettingsStore(IAppInfo app)
    {
        Directory.CreateDirectory(app.DataDir);
        _path = Path.Combine(app.DataDir, "settings.json");
        Current = Load();
    }

    private AppSettings Load()
    {
        if (!File.Exists(_path)) return new AppSettings();
        try
        {
            var s = System.Text.Json.JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(_path)) ?? new();
            if (s.SchemaVersion < new AppSettings().SchemaVersion)
            {
                File.Copy(_path, _path + $".v{s.SchemaVersion}.bak", overwrite: true); // backup before migrating
                s = Migrate(s);
            }
            return s;
        }
        catch (System.Text.Json.JsonException)
        {
            File.Move(_path, _path + ".corrupt", overwrite: true);     // keep evidence, start clean
            return new AppSettings();
        }
    }

    private static AppSettings Migrate(AppSettings s) => s with { SchemaVersion = 3 }; // add real steps per version

    public async Task UpdateAsync(Func<AppSettings, AppSettings> change)
    {
        await _gate.WaitAsync();
        try
        {
            Current = change(Current);
            var tmp = _path + ".tmp";
            await File.WriteAllTextAsync(tmp, System.Text.Json.JsonSerializer.Serialize(Current,
                new System.Text.Json.JsonSerializerOptions { WriteIndented = true }));
            File.Move(tmp, _path, overwrite: true);                    // atomic replace
        }
        finally { _gate.Release(); }
        Changed?.Invoke(this, Current);
    }
}
```

Not run — check before use.
```csharp
// App.xaml.cs : host + DI + logging
public partial class App : Application
{
    public static IHost Host { get; private set; } = null!;

    protected override async void OnStartup(StartupEventArgs e)
    {
        var info = new AppInfo();
        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Information()
            .Enrich.WithProperty("Version", info.Version.ToString())
            .WriteTo.File(Path.Combine(info.LogDir, "app-.log"), rollingInterval: RollingInterval.Day,
                          retainedFileCountLimit: 7, fileSizeLimitBytes: 10_000_000)
            .CreateLogger();

        Host = Microsoft.Extensions.Hosting.Host.CreateDefaultBuilder()
            .UseSerilog()
            .ConfigureServices(s =>
            {
                s.AddSingleton<IAppInfo>(info);
                s.AddSingleton<ISettingsStore, JsonSettingsStore>();
                s.AddSingleton<ICommandRegistry, CommandRegistry>();
                s.AddSingleton<IThemeService, ThemeService>();
                s.AddSingleton<CrashReporter>();
                s.AddSingleton<UpdateService>();
                s.AddSingleton<LicenceService>();
                s.AddTransient<MainWindow>();
                s.AddTransient<MainViewModel>();
                // ... view models for each blueprint
            })
            .Build();

        Host.Services.GetRequiredService<CrashReporter>().Install(this);
        await Host.StartAsync();
        Host.Services.GetRequiredService<IThemeService>().Apply(Host.Services.GetRequiredService<ISettingsStore>().Current.Theme);
        Host.Services.GetRequiredService<MainWindow>().Show();
        base.OnStartup(e);
    }
}
```

Web equivalent: a `settings` table or `localStorage` behind a typed hook validated with Zod; consent and theme in cookies so the server renders correctly. Roblox equivalent: a settings table inside the player's profile (ProfileStore), replicated to the client via an attribute or a remote, validated on the server.

---

## 1. Settings screen with search

**Good looks like:** left nav of 5–8 categories (General, Appearance, Hotkeys, Notifications, Privacy, Updates, Licence, About), a search box at the top that filters across all categories and highlights matches, changes apply instantly (no OK/Cancel) with an undo toast for destructive ones, "Reset to defaults" per section. Examples: VS Code, Windows 11 Settings, Discord. See [[App Layout Patterns - Dashboards, Settings and Tray Popups]].

**Steps**
1. Define settings as data: id, category, title, description, keywords, control type, getter/setter.
2. Build the category pages as normal XAML bound to `SettingsViewModel` (hand-made pages look better than fully generated ones).
3. Also register each setting in a `SettingsCatalog` so search can find it and navigate to it.
4. Search: case-insensitive match on title + description + keywords; show results as a flat list with the category as a subtitle; Enter or click navigates and briefly highlights the control.
5. Ctrl+F or `/` focuses the search box. Esc clears it.
6. Save on change through `ISettingsStore.UpdateAsync`. Debounce text inputs (500 ms).

Not run — check before use.
```csharp
public sealed record SettingDefinition(string Id, string Category, string Title, string Description, string[] Keywords);

public static class SettingsCatalog
{
    public static readonly IReadOnlyList<SettingDefinition> All =
    [
        new("theme", "Appearance", "Theme", "Light, dark or follow Windows", ["dark mode", "colour", "color"]),
        new("startWithWindows", "General", "Start with Windows", "Launch minimised to the tray at sign-in", ["boot", "startup", "login"]),
        new("toggleHotkey", "Hotkeys", "Show/hide hotkey", "Global shortcut to open the window", ["shortcut", "keyboard"]),
        new("telemetry", "Privacy", "Share anonymous usage data", "Helps decide what to improve", ["analytics", "tracking"]),
        new("updateChannel", "Updates", "Update channel", "Stable or beta builds", ["beta", "preview"]),
    ];
}

public partial class SettingsViewModel : ObservableObject
{
    private readonly ISettingsStore _store;
    [ObservableProperty] private string _searchText = "";
    [ObservableProperty] private string _selectedCategory = "General";
    [ObservableProperty] private string? _highlightId;
    public ObservableCollection<SettingDefinition> SearchResults { get; } = [];

    public SettingsViewModel(ISettingsStore store) => _store = store;

    partial void OnSearchTextChanged(string value)
    {
        SearchResults.Clear();
        if (string.IsNullOrWhiteSpace(value)) return;
        var terms = value.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        foreach (var s in SettingsCatalog.All.Where(s => terms.All(t =>
                     s.Title.Contains(t, StringComparison.OrdinalIgnoreCase) ||
                     s.Description.Contains(t, StringComparison.OrdinalIgnoreCase) ||
                     s.Keywords.Any(k => k.Contains(t, StringComparison.OrdinalIgnoreCase)))))
            SearchResults.Add(s);
    }

    [RelayCommand]
    private void GoTo(SettingDefinition s)
    {
        SearchText = "";
        SelectedCategory = s.Category;
        HighlightId = s.Id;            // view scrolls to the element with Tag == Id and flashes it
    }

    // Example bound setting
    public string Theme
    {
        get => _store.Current.Theme;
        set { _ = _store.UpdateAsync(s => s with { Theme = value }); OnPropertyChanged(); }
    }
}
```

Not run — check before use.
```xml
<!-- SettingsView.xaml (fragment) -->
<DockPanel>
  <TextBox DockPanel.Dock="Top" x:Name="Search" Text="{Binding SearchText, UpdateSourceTrigger=PropertyChanged}"
           AutomationProperties.Name="Search settings" Margin="16"/>
  <ListBox DockPanel.Dock="Left" Width="200" SelectedItem="{Binding SelectedCategory}"
           ItemsSource="{x:Static local:SettingsCategories.Names}"/>
  <Grid>
    <ContentControl Content="{Binding SelectedCategory, Converter={StaticResource CategoryToPage}}"/>
    <!-- Search overlay shown when results exist -->
    <ListBox ItemsSource="{Binding SearchResults}" Visibility="{Binding SearchResults.Count, Converter={StaticResource CountToVisibility}}">
      <ListBox.ItemTemplate>
        <DataTemplate>
          <Button Command="{Binding DataContext.GoToCommand, RelativeSource={RelativeSource AncestorType=ListBox}}" CommandParameter="{Binding}">
            <StackPanel><TextBlock Text="{Binding Title}" FontWeight="SemiBold"/><TextBlock Text="{Binding Category}" Opacity="0.7"/></StackPanel>
          </Button>
        </DataTemplate>
      </ListBox.ItemTemplate>
    </ListBox>
  </Grid>
</DockPanel>
```

**Web:** same catalog in TypeScript; URL reflects state (`/settings/appearance?highlight=theme`) so support can link to a setting. **Roblox:** settings panel with toggles (music, SFX, graphics quality hints, reduced motion); save to profile on change with a debounce on the server; no search needed under ~15 settings. Game settings menus: [[Save Systems and Settings Menus]].

---

## 2. Onboarding / first run

**Good looks like:** under 60 seconds, 2–4 steps, every step skippable, each step *does* something (pick theme, set hotkey, grant a permission with explanation, try the core action), ends on the main screen with a success moment. Then contextual tips the first time each feature is seen. See [[Onboarding Patterns That Work]].

**Steps**
1. Gate on `OnboardingDone == false`. Never show again once done or skipped (offer "Replay tour" in Help).
2. Step list as data: id, title, body, optional view, `CanSkip`.
3. Ask telemetry consent here (blueprint 7) but not as the first screen.
4. Make the last step the core action ("Press Ctrl+Alt+M now to try it").
5. Log `onboarding_step_completed` (only if consent) to find drop-off.

Not run — check before use.
```csharp
public sealed record OnboardingStep(string Id, string Title, string Body, Type? ViewModelType = null, bool CanSkip = true);

public partial class OnboardingViewModel : ObservableObject
{
    private readonly ISettingsStore _store;
    public IReadOnlyList<OnboardingStep> Steps { get; } =
    [
        new("welcome", "Welcome to MyApp", "Control your displays from the tray. Two quick choices and you're set."),
        new("theme", "Pick a look", "You can change this any time in Settings.", typeof(ThemePickerViewModel)),
        new("hotkey", "Choose a shortcut", "Open MyApp from anywhere.", typeof(HotkeyStepViewModel)),
        new("privacy", "Help improve MyApp?", "Anonymous usage counts only. No files, no names.", typeof(ConsentStepViewModel)),
        new("try", "Try it", "Press your shortcut now.", typeof(TryItViewModel), CanSkip: false),
    ];

    [ObservableProperty, NotifyPropertyChangedFor(nameof(Current), nameof(IsLast))] private int _index;
    public OnboardingStep Current => Steps[Index];
    public bool IsLast => Index == Steps.Count - 1;
    public event EventHandler? Finished;

    public OnboardingViewModel(ISettingsStore store) => _store = store;

    [RelayCommand] private void Next() { if (IsLast) _ = Finish(); else Index++; }
    [RelayCommand] private void Back() { if (Index > 0) Index--; }
    [RelayCommand] private Task Skip() => Finish();

    private async Task Finish()
    {
        await _store.UpdateAsync(s => s with { OnboardingDone = true });
        Finished?.Invoke(this, EventArgs.Empty);
    }
}
```

**Web:** first-run checklist card on the dashboard ("3 of 5 done") beats a modal tour; store progress server-side per account. **Roblox:** in-world tutorial (arrow/beam to the first objective, one prompt at a time), never a wall of text; complete within the first 60–90 seconds because that's where most players leave. See [[First-Time User Experience]].

---

## 3. Update notification

**Good looks like:** checks quietly in the background, never interrupts a game or a typing user, shows a small banner/badge "Update 1.5.0 ready — Restart now / Later / What's new", installs on next restart if the user ignores it, security updates marked as such. Options: channel (stable/beta), "check now", auto-install on/off.

**State machine:** `Idle → Checking → (UpToDate | Available) → Downloading → ReadyToRestart`, plus `Failed` (retry later, never spam errors).

Not run — check before use.
```csharp
public enum UpdateState { Idle, Checking, UpToDate, Available, Downloading, ReadyToRestart, Failed }

public sealed record UpdateOffer(Version Version, string NotesMarkdown, bool IsSecurity, long SizeBytes);

// Wraps your updater (Velopack UpdateManager, MSIX, or your own). Verify signatures inside the updater; see the Secure Auto-Update note.
public interface IUpdater
{
    Task<UpdateOffer?> CheckAsync(string channel, CancellationToken ct);
    Task DownloadAsync(UpdateOffer offer, IProgress<int> progress, CancellationToken ct);
    void ApplyAndRestart();
}

public partial class UpdateService : ObservableObject
{
    private readonly IUpdater _updater;
    private readonly ISettingsStore _settings;
    private readonly ILogger<UpdateService> _log;
    [ObservableProperty] private UpdateState _state;
    [ObservableProperty] private UpdateOffer? _offer;
    [ObservableProperty] private int _progress;

    public UpdateService(IUpdater updater, ISettingsStore settings, ILogger<UpdateService> log)
        => (_updater, _settings, _log) = (updater, settings, log);

    public async Task RunLoopAsync(CancellationToken ct)
    {
        await Task.Delay(TimeSpan.FromSeconds(30), ct);           // never on the startup path
        using var timer = new PeriodicTimer(TimeSpan.FromHours(12));
        do { await CheckAsync(userInitiated: false, ct); } while (await timer.WaitForNextTickAsync(ct));
    }

    [RelayCommand]
    public async Task CheckAsync(bool userInitiated, CancellationToken ct = default)
    {
        if (State is UpdateState.Downloading or UpdateState.ReadyToRestart) return;
        State = UpdateState.Checking;
        try
        {
            Offer = await _updater.CheckAsync(_settings.Current.UpdateChannel, ct);
            if (Offer is null) { State = UpdateState.UpToDate; return; }
            var skipped = _settings.Current.SkipUpdateUntil is { } until && until > DateTimeOffset.UtcNow && !Offer.IsSecurity;
            State = UpdateState.Available;
            if (!skipped || userInitiated) await DownloadAsync(ct);   // download quietly, then show "Restart to update"
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            _log.LogInformation(ex, "Update check failed");
            State = userInitiated ? UpdateState.Failed : UpdateState.Idle;   // only show errors when the user asked
        }
    }

    private async Task DownloadAsync(CancellationToken ct)
    {
        State = UpdateState.Downloading;
        await _updater.DownloadAsync(Offer!, new Progress<int>(p => Progress = p), ct);
        State = UpdateState.ReadyToRestart;
    }

    [RelayCommand] private void RestartNow() => _updater.ApplyAndRestart();
    [RelayCommand] private Task Later() => _settings.UpdateAsync(s => s with { SkipUpdateUntil = DateTimeOffset.UtcNow.AddDays(1) });
}
```

Rules: don't show the banner while a fullscreen app/game is in the foreground (check with `SHQueryUserNotificationState`, **unverified** best API for 2026); respect metered connections (`NetworkInformation` / `ConnectionProfile.GetConnectionCost()` via Windows SDK projection). Updater choice: [[Auto-Update Options]]; security: [[Secure Auto-Update and Supply-Chain Safety]].

**Web:** when a new deploy lands, show "A new version is available — Reload" (compare a `/version.json` build id every 10 minutes or on focus). **Roblox:** servers update when you publish; show an in-game "Update available — rejoin for new content" notice in old servers, or use "Migrate to latest update" with soft shutdown and a teleport back.

---

## 4. Crash reporter with "Send report"

**Good looks like:** the app never just vanishes. On crash: write a crash file locally (fast, no network), show a simple dialog if the UI is still alive ("MyApp hit a problem. Restart?"), and on next launch offer "Send report" with a "View what's sent" expander and an optional "What were you doing?" box. Settings has "Always send / Ask / Never".

**Steps**
1. Hook `AppDomain.CurrentDomain.UnhandledException`, `Application.DispatcherUnhandledException`, `TaskScheduler.UnobservedTaskException`.
2. Build a `CrashReport` record: id, time, version, channel, OS version, .NET version, exception type/message/stack (with paths scrubbed), last 200 log lines (scrubbed), uptime. No document contents.
3. Write JSON to `%LocalAppData%\MyApp\crashes\{id}.json` synchronously.
4. Next start: if pending crash files exist, show the send dialog (if consent mode is Ask).
5. Send to your endpoint (or a crash SDK) over HTTPS; delete on success; keep at most 10 files.
6. Or use Sentry/Raygun/Backtrace SDK and gate `BeforeSend` on consent; same UX.

Not run — check before use.
```csharp
public sealed record CrashReport(
    Guid Id, DateTimeOffset At, string Version, string Channel, string Os, string Runtime,
    string ExceptionType, string Message, string Stack, string[] RecentLog, TimeSpan Uptime, string? UserComment = null);

public sealed class CrashReporter
{
    private readonly IAppInfo _app;
    private readonly string _dir;
    private static readonly DateTimeOffset Started = DateTimeOffset.UtcNow;

    public CrashReporter(IAppInfo app)
    {
        _app = app;
        _dir = Path.Combine(Path.GetDirectoryName(app.LogDir)!, "crashes");
        Directory.CreateDirectory(_dir);
    }

    public void Install(Application wpf)
    {
        AppDomain.CurrentDomain.UnhandledException += (_, e) => Save(e.ExceptionObject as Exception);
        TaskScheduler.UnobservedTaskException += (_, e) => { Save(e.Exception); e.SetObserved(); };
        wpf.DispatcherUnhandledException += (_, e) =>
        {
            Save(e.Exception);
            e.Handled = true;                          // keep running if possible, then offer restart
            MessageBox.Show("MyApp hit a problem and needs to restart. A report was saved; you can send it next time.",
                            "MyApp", MessageBoxButton.OK, MessageBoxImage.Warning);
            System.Diagnostics.Process.Start(Environment.ProcessPath!);
            wpf.Shutdown(1);
        };
    }

    public void Save(Exception? ex)
    {
        try
        {
            ex ??= new Exception("Unknown crash");
            var report = new CrashReport(Guid.NewGuid(), DateTimeOffset.UtcNow, _app.Version.ToString(), _app.Channel,
                Environment.OSVersion.VersionString, System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
                ex.GetType().FullName ?? "?", Scrub(ex.Message), Scrub(ex.ToString()), RecentLogLines(200),
                DateTimeOffset.UtcNow - Started);
            File.WriteAllText(Path.Combine(_dir, $"{report.Id}.json"), System.Text.Json.JsonSerializer.Serialize(report));
            foreach (var old in new DirectoryInfo(_dir).GetFiles("*.json").OrderByDescending(f => f.CreationTimeUtc).Skip(10))
                old.Delete();
        }
        catch { /* never throw from the crash handler */ }
    }

    public IEnumerable<CrashReport> Pending() =>
        Directory.EnumerateFiles(_dir, "*.json").Select(f => System.Text.Json.JsonSerializer.Deserialize<CrashReport>(File.ReadAllText(f))!);

    public async Task<bool> SendAsync(CrashReport r, HttpClient http)
    {
        var res = await http.PostAsJsonAsync("https://api.example.com/v1/crash", r);
        if (res.IsSuccessStatusCode) File.Delete(Path.Combine(_dir, $"{r.Id}.json"));
        return res.IsSuccessStatusCode;
    }

    private static string Scrub(string s) =>
        s.Replace(Environment.UserName, "<user>", StringComparison.OrdinalIgnoreCase)
         .Replace(Environment.MachineName, "<machine>", StringComparison.OrdinalIgnoreCase);

    private string[] RecentLogLines(int n)
    {
        var latest = new DirectoryInfo(_app.LogDir).GetFiles("app-*.log").OrderByDescending(f => f.LastWriteTimeUtc).FirstOrDefault();
        if (latest is null) return [];
        using var fs = new FileStream(latest.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
        using var sr = new StreamReader(fs);
        var lines = new Queue<string>(n);
        while (sr.ReadLine() is { } line) { if (lines.Count == n) lines.Dequeue(); lines.Enqueue(Scrub(line)); }
        return lines.ToArray();
    }
}
```

The send dialog: title "Send crash report?", a one-line explanation, optional comment box, "View details" expander showing the JSON, buttons "Send" (primary) and "Don't send", checkbox "Always send without asking". Crash dumps (`.dmp`) are more useful but can contain memory with secrets; for anything that holds secrets in memory (a 2FA authenticator, a file encryptor), never collect full dumps. See [[Bug Triage Repro and Crash Dumps]], [[Desktop Testing Crash Reporting and CI]] and [[Logging and Telemetry for Desktop Apps]].

**Web:** Sentry browser SDK with `beforeSend` checking consent and stripping query strings; an error boundary with "Something went wrong — Reload / Report". **Roblox:** `ScriptContext.Error` on the server to log errors to your analytics with rate limiting; client errors via a rate-limited remote (validate and cap length). Use Roblox's Error Report in Creator Hub analytics too.

---

## 5. Feedback form

**Good looks like:** reachable from Help menu, tray menu and command palette; three fields (type: bug/idea/other, message, optional email); "Attach diagnostics" checkbox off by default with a "what's included" link; sends in one click; confirms with what happens next ("I read every message; replies within 2 working days").

Not run — check before use.
```csharp
public partial class FeedbackViewModel : ObservableValidator
{
    private readonly HttpClient _http;
    private readonly IAppInfo _app;
    private readonly DiagnosticsExporter _diag;

    [ObservableProperty] private string _kind = "Bug";
    [ObservableProperty, NotifyDataErrorInfo, Required, MinLength(10), MaxLength(5000)] private string _message = "";
    [ObservableProperty, NotifyDataErrorInfo, EmailAddress] private string? _email;
    [ObservableProperty] private bool _attachDiagnostics;
    [ObservableProperty] private string? _status;

    public FeedbackViewModel(HttpClient http, IAppInfo app, DiagnosticsExporter diag) => (_http, _app, _diag) = (http, app, diag);

    [RelayCommand]
    private async Task SendAsync()
    {
        ValidateAllProperties();
        if (HasErrors) return;
        using var form = new MultipartFormDataContent
        {
            { new StringContent(Kind), "kind" },
            { new StringContent(Message), "message" },
            { new StringContent(Email ?? ""), "email" },
            { new StringContent(_app.Version.ToString()), "version" },
        };
        if (AttachDiagnostics)
        {
            var zip = await _diag.CreateZipAsync();
            form.Add(new StreamContent(File.OpenRead(zip)), "diagnostics", "diagnostics.zip");
        }
        var res = await _http.PostAsync("https://api.example.com/v1/feedback", form);
        Status = res.IsSuccessStatusCode ? "Thanks — sent. I read every message." : "Couldn't send. Copy your message and email support@example.com.";
    }
}
```

Server side: rate-limit by IP, cap upload size (5 MB), virus-scan or just store attachments privately, forward to your inbox or issue tracker. No server? `mailto:` with pre-filled subject/body is an acceptable v1 (attachments not possible). See [[User Feedback Loops and Building in Public]].

**Web:** same form; add a honeypot field and server-side rate limit; Zod schema shared client/server ([[Forms and Validation with React Hook Form and Zod]]). **Roblox:** in-game "Report a bug" with a short text box; filter text isn't required for messages only you read, but don't display them to others unfiltered; rate-limit; send to your webhook proxy (Discord webhooks block Roblox's user agent directly; use a proxy, **unverified** current status).

---

## 6. Licence activation screen

**Good looks like:** one text box that accepts paste (auto-trims spaces and dashes), "Activate" button, clear states (checking, activated with email/plan/expiry, invalid key, too many devices with a "Manage devices" link, offline: "will retry, you're covered for 14 days"), "Deactivate this PC" button, "Buy" and "Lost your key?" links. Never block the app UI while checking.

**States:** `Unlicensed | Trial(daysLeft) | Checking | Active(plan, expires?) | GracePeriod(daysLeft) | Invalid(reason) | DeviceLimit`.

Not run — check before use.
```csharp
public abstract record LicenceState
{
    public sealed record Unlicensed : LicenceState;
    public sealed record Trial(int DaysLeft) : LicenceState;
    public sealed record Checking : LicenceState;
    public sealed record Active(string Plan, string MaskedEmail, DateOnly? Expires) : LicenceState;
    public sealed record Grace(int DaysLeft) : LicenceState;
    public sealed record Invalid(string Reason) : LicenceState;
    public sealed record DeviceLimit(int Max) : LicenceState;
}

public partial class LicenceViewModel : ObservableObject
{
    private readonly LicenceService _svc;
    [ObservableProperty] private string _keyInput = "";
    [ObservableProperty] private LicenceState _state = new LicenceState.Unlicensed();

    public LicenceViewModel(LicenceService svc) { _svc = svc; State = svc.CurrentState; }

    partial void OnKeyInputChanged(string value)
    {
        var cleaned = new string(value.Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();
        // Re-insert dashes every 5 chars for display: ABCDE-FGHIJ-...
        var display = string.Join("-", Enumerable.Range(0, (cleaned.Length + 4) / 5)
                         .Select(i => cleaned.Substring(i * 5, Math.Min(5, cleaned.Length - i * 5))));
        if (display != value) KeyInput = display;
    }

    [RelayCommand(AllowConcurrentExecutions = false)]
    private async Task ActivateAsync()
    {
        State = new LicenceState.Checking();
        State = await _svc.ActivateAsync(KeyInput);     // calls server; stores signed token via DPAPI
    }

    [RelayCommand] private async Task DeactivateAsync() => State = await _svc.DeactivateAsync();
}
```

`LicenceService` stores a **server-signed licence token** (Ed25519/ECDSA signature, verified offline with the public key in the app), refreshes it every few days, and gives a grace period when offline. Never store "IsPro = true" in settings. Full design: [[In-App Licensing Engineering]], [[Licence Server and Activation Backend]], [[Licensing and Anti-Piracy]]. Upgrade prompts: [[Paywalls and Upgrade Prompts in Desktop Apps]].

**Web:** no licence keys; subscription status from your payment provider webhook stored on the user record. **Roblox:** game passes (`MarketplaceService:UserOwnsGamePassAsync` checked on the server at join and cached) instead of keys.

---

## 7. Telemetry consent

**Good looks like:** asked once, at a calm moment (onboarding step 3–4 or after the first successful use), in plain words with an example of what's sent, two equal buttons ("Share anonymous usage" / "No thanks"), changeable in Settings > Privacy, with a "View what's collected" link. `null` means "not asked": send nothing.

Not run — check before use.
```csharp
public interface IConsentService
{
    bool TelemetryAllowed { get; }
    Task SetTelemetryAsync(bool allowed);
}

public sealed class ConsentService(ISettingsStore store) : IConsentService
{
    public bool TelemetryAllowed => store.Current.TelemetryConsent == true;   // null or false = no
    public Task SetTelemetryAsync(bool allowed) => store.UpdateAsync(s => s with { TelemetryConsent = allowed });
}

public sealed class Telemetry(IConsentService consent, HttpClient http, IAppInfo app)
{
    private readonly System.Threading.Channels.Channel<object> _queue =
        System.Threading.Channels.Channel.CreateBounded<object>(new System.Threading.Channels.BoundedChannelOptions(500)
        { FullMode = System.Threading.Channels.BoundedChannelFullMode.DropOldest });

    public void Track(string name, IReadOnlyDictionary<string, string>? props = null)
    {
        if (!consent.TelemetryAllowed) return;                                     // check at send time, every time
        _queue.Writer.TryWrite(new { name, props, v = app.Version.ToString(), t = DateTimeOffset.UtcNow });
    }
    // A background loop batches the queue every 60 s and POSTs it; failures are dropped silently.
}
```

Rules: no device fingerprinting, no user IDs that can be joined to licence data unless disclosed; a random install ID (regenerated if the user resets consent) is enough for counting. Keep the event list in your privacy policy. Psychology and ethics: [[Dark Patterns and Ethical Monetization]], [[AI Features and User Trust Psychology]]. Desktop telemetry detail: [[Logging and Telemetry for Desktop Apps]]; metrics to track: [[Measuring Retention for Desktop Utilities]].

**Web:** cookie-less analytics may not need a banner; anything with tracking cookies does. See [[Web Analytics, Privacy and Cookie Consent]]. **Roblox:** use `AnalyticsService` (funnels, economy, custom events); it's covered by Roblox's own terms, so no separate in-game consent prompt, but don't send personal data in custom fields.

---

## 8. Theme switcher (System / Light / Dark)

**Good looks like:** three options, "System" default, switches instantly without restart, follows Windows changes live when on System, title bar matches (dark title bar via DWM), accent colour respected, high-contrast mode honoured (don't override system colours then).

Not run — check before use.
```csharp
public interface IThemeService { void Apply(string mode); }

public sealed class ThemeService : IThemeService
{
    private string _mode = "System";

    public ThemeService()
    {
        Microsoft.Win32.SystemEvents.UserPreferenceChanged += (_, e) =>
        {
            if (e.Category == Microsoft.Win32.UserPreferenceCategory.General && _mode == "System")
                Application.Current.Dispatcher.Invoke(() => Apply("System"));
        };
    }

    public void Apply(string mode)
    {
        _mode = mode;
        if (SystemParameters.HighContrast) return;                    // let system colours win
        var dark = mode switch { "Dark" => true, "Light" => false, _ => IsSystemDark() };

        var dicts = Application.Current.Resources.MergedDictionaries;
        var old = dicts.FirstOrDefault(d => d.Source?.OriginalString.Contains("/Themes/") == true);
        if (old is not null) dicts.Remove(old);
        dicts.Add(new ResourceDictionary { Source = new Uri($"/Themes/{(dark ? "Dark" : "Light")}.xaml", UriKind.Relative) });

        foreach (Window w in Application.Current.Windows) DarkTitleBar.Set(w, dark);
    }

    private static bool IsSystemDark()
    {
        using var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize");
        return key?.GetValue("AppsUseLightTheme") is int v && v == 0;
    }
}

internal static class DarkTitleBar
{
    [System.Runtime.InteropServices.DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
    private const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;

    public static void Set(Window w, bool dark)
    {
        var hwnd = new System.Windows.Interop.WindowInteropHelper(w).EnsureHandle();
        int v = dark ? 1 : 0;
        DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, ref v, sizeof(int));
    }
}
```

Bind every colour through `DynamicResource` brushes named by role (`SurfaceBrush`, `TextPrimaryBrush`, `AccentBrush`), never hard-coded hex in views. On .NET 9+, WPF's Fluent theme has `ThemeMode` (`Application.ThemeMode = ThemeMode.System`) which may replace most of this (**unverified** API stability in .NET 10; it was experimental in .NET 9). Tokens: [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]; dark mode craft: [[Dark Mode, Glass and Neon Styles Done Right]].

**Web:** `prefers-color-scheme` + a `data-theme` attribute set by an inline script before paint (no flash), choice in a cookie so SSR matches. **Roblox:** if you offer light/dark UI, store in the profile and swap a palette ModuleScript; most games ship one theme.

---

## 9. Hotkey picker control

**Good looks like:** a box that says "Press a shortcut…" when focused, records the combination live (shows `Ctrl + Alt + M`), requires at least one modifier (except F13–F24/media keys), warns on conflicts ("Already used by Windows / another app" when `RegisterHotKey` fails), Esc cancels, Backspace clears, a reset button.

Not run — check before use.
```csharp
public readonly record struct Hotkey(ModifierKeys Modifiers, Key Key)
{
    public override string ToString() =>
        string.Join(" + ", new[] {
            Modifiers.HasFlag(ModifierKeys.Control) ? "Ctrl" : null,
            Modifiers.HasFlag(ModifierKeys.Alt) ? "Alt" : null,
            Modifiers.HasFlag(ModifierKeys.Shift) ? "Shift" : null,
            Modifiers.HasFlag(ModifierKeys.Windows) ? "Win" : null,
            Key.ToString() }.Where(s => s is not null));
}

public sealed class HotkeyBox : TextBox
{
    public static readonly DependencyProperty HotkeyProperty = DependencyProperty.Register(
        nameof(Hotkey), typeof(Hotkey?), typeof(HotkeyBox),
        new FrameworkPropertyMetadata(null, FrameworkPropertyMetadataOptions.BindsTwoWayByDefault,
            (d, e) => ((HotkeyBox)d).Text = e.NewValue?.ToString() ?? "None"));

    public Hotkey? Hotkey { get => (Hotkey?)GetValue(HotkeyProperty); set => SetValue(HotkeyProperty, value); }

    public HotkeyBox() { IsReadOnly = true; IsReadOnlyCaretVisible = false; }

    protected override void OnGotKeyboardFocus(KeyboardFocusChangedEventArgs e) { base.OnGotKeyboardFocus(e); Text = "Press a shortcut…"; }
    protected override void OnLostKeyboardFocus(KeyboardFocusChangedEventArgs e) { base.OnLostKeyboardFocus(e); Text = Hotkey?.ToString() ?? "None"; }

    protected override void OnPreviewKeyDown(KeyEventArgs e)
    {
        e.Handled = true;
        var key = e.Key == Key.System ? e.SystemKey : e.Key;                    // Alt combos arrive as Key.System
        if (key is Key.LeftCtrl or Key.RightCtrl or Key.LeftAlt or Key.RightAlt or Key.LeftShift or Key.RightShift or Key.LWin or Key.RWin)
            return;                                                             // wait for the real key
        if (key == Key.Escape) { Keyboard.ClearFocus(); return; }
        if (key is Key.Back or Key.Delete && Keyboard.Modifiers == ModifierKeys.None) { Hotkey = null; return; }

        var mods = Keyboard.Modifiers;
        if (Keyboard.IsKeyDown(Key.LWin) || Keyboard.IsKeyDown(Key.RWin)) mods |= ModifierKeys.Windows;
        var isFunctionKey = key is >= Key.F13 and <= Key.F24;
        if (mods == ModifierKeys.None && !isFunctionKey) { Text = "Add Ctrl, Alt or Shift"; return; }
        Hotkey = new Hotkey(mods, key);
    }
}
```

After the user picks, the view model tries to register it globally (`RegisterHotKey` via P/Invoke on a message-only window, or a library such as NHotkey.Wpf) and shows the conflict message if it fails; keep the old one active until the new one succeeds. Win-key combos are mostly reserved by Windows. Global hotkeys in games: some anti-cheats dislike low-level keyboard hooks; `RegisterHotKey` is the safe API. Detail: [[Tray Startup Single Instance and Hotkeys]] and [[Hotkeys, Audio, Input and RGB]].

**Web:** in-page shortcuts only (`keydown` with `event.key` + modifiers; respect inputs being focused); show them in the command palette. **Roblox:** keybind remapping via `ContextActionService:BindAction` with a settings list; store `Enum.KeyCode.Name` strings in the profile; support gamepad equivalents.

---

## 10. Log viewer and "Export diagnostics"

**Good looks like:** Help > "Open logs folder" and "Export diagnostics…" (creates a zip on the Desktop and selects it in Explorer). Optional in-app log viewer with level filter, search and "Copy". The zip contains: last 7 days of logs (scrubbed), `system.txt` (OS, .NET, app version, display/GPU info relevant to your app, locale, DPI), settings with secrets removed, crash files. A `README.txt` inside says what's included. No licence key, no tokens, no user documents.

Not run — check before use.
```csharp
public sealed class DiagnosticsExporter(IAppInfo app, ISettingsStore settings)
{
    public async Task<string> CreateZipAsync()
    {
        var stamp = DateTime.Now.ToString("yyyyMMdd-HHmmss");
        var zipPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), $"MyApp-diagnostics-{stamp}.zip");
        using var zip = System.IO.Compression.ZipFile.Open(zipPath, System.IO.Compression.ZipArchiveMode.Create);

        await AddText(zip, "README.txt", "This file contains MyApp logs, system info and settings (without keys or tokens). Nothing else.");
        await AddText(zip, "system.txt", string.Join(Environment.NewLine,
            $"App: {app.Name} {app.Version} ({app.Channel})",
            $"OS: {Environment.OSVersion.VersionString} {System.Runtime.InteropServices.RuntimeInformation.OSArchitecture}",
            $"Runtime: {System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription}",
            $"Culture: {System.Globalization.CultureInfo.CurrentCulture.Name}",
            $"Screens: {SystemParameters.PrimaryScreenWidth}x{SystemParameters.PrimaryScreenHeight}, DPI scale {VisualTreeHelper.GetDpi(Application.Current.MainWindow).DpiScaleX:0.##}"));

        var safeSettings = settings.Current with { };            // remove any secret fields here if you add them
        await AddText(zip, "settings.json", System.Text.Json.JsonSerializer.Serialize(safeSettings, new System.Text.Json.JsonSerializerOptions { WriteIndented = true }));

        foreach (var log in new DirectoryInfo(app.LogDir).GetFiles("app-*.log").Where(f => f.LastWriteTime > DateTime.Now.AddDays(-7)))
        {
            using var fs = new FileStream(log.FullName, FileMode.Open, FileAccess.Read, FileShare.ReadWrite); // log file is still open
            using var sr = new StreamReader(fs);
            await AddText(zip, $"logs/{log.Name}", Scrub(await sr.ReadToEndAsync()));
        }
        System.Diagnostics.Process.Start("explorer.exe", $"/select,\"{zipPath}\"");
        return zipPath;
    }

    private static async Task AddText(System.IO.Compression.ZipArchive zip, string name, string text)
    {
        var entry = zip.CreateEntry(name, System.IO.Compression.CompressionLevel.Optimal);
        await using var w = new StreamWriter(entry.Open());
        await w.WriteAsync(text);
    }

    private static string Scrub(string s) => s.Replace(Environment.UserName, "<user>", StringComparison.OrdinalIgnoreCase);
}
```

In-app viewer: a `ListView` virtualised (`VirtualizingPanel.IsVirtualizing="True"`) bound to the last N lines parsed into `{Time, Level, Message}`, filter by level, search box, "Copy selected". Serilog's `Serilog.Sinks.Observable` or an in-memory ring buffer sink can feed it live (**unverified** package names; a custom `ILogEventSink` with a bounded queue is 30 lines). Logging design: [[Logging and Telemetry for Desktop Apps]], [[Observability Design for Desktop Apps]].

**Web:** "Copy debug info" button (browser, OS, build id, feature flags, last errors) for support tickets. **Roblox:** an admin-only debug panel (check `UserId` allow-list on the server) showing server stats and recent errors. See [[Admin, Moderation and Reporting Tools]].

---

## 11. Command palette

**Good looks like:** Ctrl+Shift+P or Ctrl+K opens a centred box, type to fuzzy-filter, arrows to move, Enter to run, Esc to close, shows shortcuts on the right, recent commands first, every menu action and setting reachable. Examples: VS Code, Linear, Raycast, PowerToys Command Palette. See [[Raycast and PowerToys Command Palette Extensions]].

Not run — check before use.
```csharp
public sealed record AppCommand(string Id, string Title, string Category, string[] Keywords, string? Shortcut,
                                Func<Task> Execute, Func<bool>? CanExecute = null);

public interface ICommandRegistry
{
    void Register(AppCommand command);
    IReadOnlyList<AppCommand> All { get; }
}

public sealed class CommandRegistry : ICommandRegistry
{
    private readonly List<AppCommand> _all = [];
    public IReadOnlyList<AppCommand> All => _all;
    public void Register(AppCommand c) => _all.Add(c);
}

public partial class CommandPaletteViewModel : ObservableObject
{
    private readonly ICommandRegistry _registry;
    private readonly List<string> _recent = [];
    [ObservableProperty] private string _query = "";
    [ObservableProperty] private AppCommand? _selected;
    public ObservableCollection<AppCommand> Results { get; } = [];
    public event EventHandler? CloseRequested;

    public CommandPaletteViewModel(ICommandRegistry registry) { _registry = registry; OnQueryChanged(""); }

    partial void OnQueryChanged(string value)
    {
        var ranked = _registry.All
            .Where(c => c.CanExecute?.Invoke() ?? true)
            .Select(c => (c, score: Score(c, value)))
            .Where(x => x.score > 0)
            .OrderByDescending(x => x.score)
            .ThenBy(x => _recent.IndexOf(x.c.Id) is var i && i >= 0 ? i : int.MaxValue)
            .Take(50).Select(x => x.c);
        Results.Clear();
        foreach (var c in ranked) Results.Add(c);
        Selected = Results.FirstOrDefault();
    }

    // Simple fuzzy score: all query chars appear in order; bonus for word starts and contiguous runs.
    private static int Score(AppCommand c, string q)
    {
        if (string.IsNullOrWhiteSpace(q)) return 1;
        var hay = $"{c.Title} {c.Category} {string.Join(' ', c.Keywords)}".ToLowerInvariant();
        q = q.ToLowerInvariant();
        int score = 0, hi = 0, run = 0;
        foreach (var ch in q)
        {
            var found = hay.IndexOf(ch, hi);
            if (found < 0) return 0;
            run = found == hi ? run + 1 : 1;
            score += 1 + run + (found == 0 || hay[found - 1] == ' ' ? 5 : 0);
            hi = found + 1;
        }
        return score;
    }

    [RelayCommand]
    private async Task RunAsync()
    {
        if (Selected is null) return;
        _recent.Remove(Selected.Id); _recent.Insert(0, Selected.Id);
        CloseRequested?.Invoke(this, EventArgs.Empty);
        await Selected.Execute();
    }
}
```

View: a borderless `Window` (or a `Popup`) with a `TextBox` and `ListBox`; handle Up/Down in the TextBox's `PreviewKeyDown` to move `Selected`; close on `Deactivated`. Register commands at startup from each feature: `registry.Register(new("settings.open", "Open Settings", "App", ["preferences", "options"], "Ctrl+,", OpenSettings))`. Commands also power menus and the undo system: [[Undo Redo and Command History]].

**Web:** `cmdk` (React) is the common base (**unverified** maintenance status in 2026); same registry idea. **Roblox:** not usually; an admin command bar for your own testing is the closest.

---

## 12. "What's new" dialog

**Good looks like:** shown once after an update (compare `LastSeenVersion` with current), never on first install, 3–5 items with a small image or icon each, top item is the one users asked for, "See full changelog" link, closes with one click, never blocks a hotkey/tray workflow (show it next time the main window opens, not on silent tray start). Release notes style: [[Versioning, Changelogs and Release Notes]].

Not run — check before use.
```csharp
public sealed record WhatsNewItem(string Title, string Body, string? ImageUri = null);
public sealed record WhatsNewRelease(Version Version, DateOnly Date, IReadOnlyList<WhatsNewItem> Items);

public sealed class WhatsNewService(ISettingsStore store, IAppInfo app)
{
    // Embed a JSON resource generated from the changelog at build time: Assets/whatsnew.json
    public IReadOnlyList<WhatsNewRelease> Pending(IReadOnlyList<WhatsNewRelease> all)
    {
        var last = Version.TryParse(store.Current.LastSeenVersion, out var v) ? v : null;
        if (last is null) return [];                                       // first install: show onboarding instead
        return all.Where(r => r.Version > last && r.Version <= app.Version)
                  .OrderByDescending(r => r.Version).Take(3).ToList();     // cap if they skipped many versions
    }

    public Task MarkSeenAsync() => store.UpdateAsync(s => s with { LastSeenVersion = app.Version.ToString() });
}

// On main window first shown:
// var pending = whatsNew.Pending(releases);
// if (pending.Count > 0) new WhatsNewDialog(pending) { Owner = this }.ShowDialog();
// await whatsNew.MarkSeenAsync();   // also on first install, so the next update compares correctly
```

Set `LastSeenVersion` on first install (after onboarding) so the first update shows its notes. Keep the dialog content in the repo next to `CHANGELOG.md` so one release task updates both.

**Web:** a "What's new" badge on the help icon with a dot until opened; a changelog page with anchors per version. **Roblox:** an update-log board or a small "NEW" badge on changed menus; show a popup only for big updates, and tie it to an event if there is one ([[Analytics, Live Ops and Events]]).

---

## Build order for a new app

| Order | Blueprint | Why first |
|---|---|---|
| 1 | Foundation (settings store, app info, logging) | Everything depends on it |
| 2 | Crash reporter | Catch problems from the first beta |
| 3 | Theme switcher | Every view uses the brushes |
| 4 | Command palette registry | Features register commands as you build them |
| 5 | Settings with search | Grows with each feature |
| 6 | Log viewer / diagnostics export | First support request needs it |
| 7 | Update notification | Before first public release |
| 8 | Onboarding + telemetry consent | Once the core loop is stable |
| 9 | Licence activation | Before the paid release |
| 10 | Feedback form, What's new, hotkey picker | Polish for launch |

## Checklist

- [ ] Every blueprint works with keyboard only and has `AutomationProperties.Name` on icon buttons.
- [ ] Every blueprint respects the theme (no hard-coded colours).
- [ ] Nothing sends data without consent; crash and feedback flows show what's sent.
- [ ] Settings migrations back up the old file first.
- [ ] Update, licence and crash flows fail quietly and never block startup.
- [ ] Every user-facing action is registered in the command palette.
- [ ] What's new and onboarding never both show on the same launch.

## Worked example

**Situation:** the blueprints are written for C#/WPF, but the same shapes apply on the web. An example React SaaS dashboard (a team task tracker) needs a command palette, a "what's new" dialog and searchable settings before launch.

1. **Foundation first (§0):** the web equivalents are a typed settings API (`/api/settings`, Zod-validated, versioned JSON column), an `appInfo` module (version from the build, environment), structured logging on the server and a consent flag stored per user.
2. **Command registry (§11):** one list that every feature adds to, used by both the palette and keyboard shortcuts:
   Not run — check before use.
   ```ts
   export type AppCommand = {
     id: string;                 // "task.create"
     title: string;              // "Create task"
     keywords?: string[];        // ["new", "add"]
     shortcut?: string;          // "c" or "mod+k"
     canRun?: () => boolean;     // hide when not allowed (e.g. no edit rights)
     run: () => void | Promise<void>;
   };

   const commands = new Map<string, AppCommand>();
   export const registerCommand = (c: AppCommand) => { commands.set(c.id, c); return () => commands.delete(c.id); };

   export function searchCommands(query: string): AppCommand[] {
     const q = query.trim().toLowerCase();
     return [...commands.values()]
       .filter((c) => c.canRun?.() ?? true)
       .filter((c) => !q || [c.title, ...(c.keywords ?? [])].some((t) => t.toLowerCase().includes(q)))
       .slice(0, 20);
   }
   ```
   Open it on `Ctrl+K`/`⌘K` in a native `<dialog>` with the [[Cookbook - React and Frontend Recipes]] combobox pattern for keyboard and screen-reader support.
3. **Settings with search (§1):** settings are data — each definition has a key, label, category and keywords; the search box filters definitions, and the page renders the matching groups. Deep-link each setting (`/settings?focus=notifications.email`).
4. **What's new (§12):** store `lastSeenVersion` per user; show the dialog once after an upgrade, never on first sign-up (show onboarding instead); content comes from the same release notes as the changelog.
5. **Telemetry consent (§7):** `null` = not asked, ask after the first successful task, not on the first screen.
6. **Check against the blueprint checklist:** keyboard-only works, themes respected, nothing sent without consent, every user action is in the palette.

The same registry idea works in a Roblox game (a table of commands bound with `ContextActionService`) and in an Electron/Tauri app (menu items generated from the registry).

## What great looks like
Added 2026-12-01.

- [ ] Each blueprint used has all its states designed: first run, empty, loading, success, failure, offline.
- [ ] Settings search finds settings by synonyms; changes apply instantly or clearly say "restart required".
- [ ] Onboarding is skippable, short (≤ 3 steps) and never shown again after completion; it teaches by doing.
- [ ] Update notices are quiet (badge or InfoBar), never modal during work, with release notes one click away.
- [ ] Crash reporter asks consent, shows exactly what will be sent, and strips personal data and paths.
- [ ] Telemetry consent is opt-in where law requires (UK/EU), clearly explained elsewhere, and revocable in settings.
- [ ] Licence activation works offline after first activation and fails gracefully with a clear message.
- [ ] Hotkey picker detects conflicts and refuses system-reserved combos.
- [ ] Diagnostics export produces one zip with logs, versions and settings (secrets redacted).
- [ ] Every blueprint passes [[Premium UI Polish Pass - Checklist per Platform]] for its platform.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Modal onboarding tours that block the app | Users skip and forget | Inline hints and empty-state prompts |
| Telemetry on by default with no settings toggle | Legal risk and lost trust | Consent screen plus a toggle; document what is sent |
| Crash reports with full file paths and user names | Personal data leak | Redact paths and identifiers before sending |
| Update check on every startup with a blocking dialog | Annoying, slows startup | Background check, non-blocking notice, respect "remind later" |
| Licence key checks only on the client with a hard-coded secret | Trivially cracked | Signed licences verified with a public key ([[In-App Licensing Engineering]]) |
| Hotkeys registered without handling failure | Silent conflicts | Report registration failure and offer another combo |
| Theme switcher that only changes some windows | Mixed themes | Central theme service and resource dictionaries |

## Pitfalls

- **Settings saved on a timer or on exit only.** Crash = lost settings. Fix: atomic write on change (temp file + `File.Move`).
- **Crash handler that throws or does network I/O.** Fix: write a local file, nothing else; send next launch.
- **Telemetry consent stored as `bool` defaulting to `false`, then treated as "asked".** Fix: `bool?` with `null` = not asked.
- **Licence status stored as a plain flag.** Trivially edited. Fix: signed token verified with a public key.
- **Update dialogs while the user is gaming.** Fix: badge or tray notification; restart prompt only when the window is open.
- **Hotkey picker that registers each key press.** Fix: record into the box, register only on commit, keep the old hotkey until the new one succeeds.
- **What's new on first install.** It means nothing to a new user. Fix: show onboarding instead and set `LastSeenVersion`.
- **Command palette that lists disabled commands.** Fix: `CanExecute` filter.
- **Diagnostics zip with usernames in every path.** Fix: scrub `Environment.UserName` and machine name; say what's included.
- **Generating the whole settings UI from metadata.** It looks generic. Fix: hand-built pages, metadata only for search.
- **A command palette nobody discovers.** Fix: show the shortcut in the UI (search box placeholder "Search or press Ctrl+K") and in onboarding.

## FAQ

**Which blueprints does a small app really need at launch?** The foundation, crash reporter, theme support, settings and update notification. The rest (palette, what's new, feedback, hotkey picker) are polish that can follow in the first updates — see [[#Build order for a new app]].

**Are these WPF-only?** The code skeletons are C#/WPF; each blueprint has web and Roblox notes, and the designs (states, consent rules, data shapes) carry over to any stack.

**Should the crash reporter send automatically?** Not without consent. Write the crash file locally, then ask on the next start and show exactly what will be sent.

**How do I store settings so updates don't break them?** Versioned JSON with migrations and a backup before migrating; see [[Data Formats and Serialisation Cheat Sheet]] and the settings recipes in [[Cookbook - CSharp Everyday Tasks]].

**How should licence activation fail?** Quietly and safely: if the licence server is down, keep the app usable with the last verified signed token for a grace period, and never block start-up on a network call.

**What should a diagnostics export include?** App version, OS version, recent logs, settings (with secrets removed) and hardware basics — with usernames and machine names scrubbed and a preview before sharing.

**Do I need a command palette in a small app?** Not at first, but registering commands from day one costs little and gives you shortcuts, menus and the palette from one list later.

## Unverified / changes fast

- WPF Fluent theme `Application.ThemeMode` API status in .NET 10 **unverified** (experimental in .NET 9).
- `DWMWA_USE_IMMERSIVE_DARK_MODE` value 20 is correct for Windows 10 20H1+ and Windows 11 (older builds used 19) — from knowledge, **unverified** for 2026 builds.
- Serilog observable/in-memory sink package names, `cmdk` maintenance status, NHotkey.Wpf status **unverified**.
- Discord webhook blocking of Roblox `HttpService` requests **unverified** for 2026.
- `SHQueryUserNotificationState` as the best "user is in a fullscreen game" check **unverified**.
- Code skeletons were written from knowledge on 2026-11-28 and not compiled.

## Real-world references

- [[Screen Blueprints - Common App and Web Screens]] — layouts for settings, onboarding, update and error screens.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — dialog, toast and command-palette behaviour.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Files and others implementing these features.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how editors structure commands and settings.
- VS Code command palette and contribution points (a mature command registry) — https://code.visualstudio.com/api/extension-guides/command
- cmdk (React command menu) — https://github.com/dip/cmdk
- Sentry crash reporting docs (.NET, JS) — https://docs.sentry.io/

## Sources

- CommunityToolkit.Mvvm docs (ObservableProperty, RelayCommand, ObservableValidator): https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/ (from knowledge)
- Microsoft Learn, WPF unhandled exceptions (`DispatcherUnhandledException`): https://learn.microsoft.com/dotnet/api/system.windows.application.dispatcherunhandledexception (from knowledge)
- Microsoft Learn, `RegisterHotKey`: https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-registerhotkey (from knowledge)
- Microsoft Learn, `DwmSetWindowAttribute`: https://learn.microsoft.com/windows/win32/api/dwmapi/nf-dwmapi-dwmsetwindowattribute (from knowledge)
- Serilog file sink: https://github.com/serilog/serilog-sinks-file (from knowledge)
- Roblox Creator Docs, `ContextActionService`, `AnalyticsService`, `ScriptContext.Error`: https://create.roblox.com/docs/reference/engine (from knowledge)

## Related

- [[Secure Coding Quick Checks by Stack]] · [[Dependency and Supply-Chain Hygiene]] · [[Performance Budgets and Measurement Recipes]] · [[Release Readiness Checklist - Any App]]
- [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Onboarding Patterns That Work]] · [[Delight and Polish Details]]
- [[Desktop Starter Template]] · [[MVVM and Dependency Injection]] · [[Notifications Settings Logging and System Integration]] · [[Tray Startup Single Instance and Hotkeys]]
- [[In-App Licensing Engineering]] · [[Logging and Telemetry for Desktop Apps]] · [[Auto-Update Options]] · [[Configuration and Feature Flags]]

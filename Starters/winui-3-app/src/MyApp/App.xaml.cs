using System.Globalization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;
using MyApp.Core.Abstractions;
using MyApp.Core.Settings;
using MyApp.Core.ViewModels;
using MyApp.Services;
using Serilog;
using Serilog.Events;

namespace MyApp;

public partial class App : Application
{
    private readonly IHost _host;
    private MainWindow? _window;

    public static IServiceProvider Services => ((App)Current)._host.Services;

    public App()
    {
        InitializeComponent();

        Directory.CreateDirectory(AppPaths.Logs);
        HostApplicationBuilder builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
        {
            ContentRootPath = AppContext.BaseDirectory,
        });
        builder.Services.AddSerilog((_, lc) => lc
            .MinimumLevel.Information()
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .WriteTo.File(Path.Combine(AppPaths.Logs, "app-.log"),
                          formatProvider: CultureInfo.InvariantCulture,
                          rollingInterval: RollingInterval.Day, retainedFileCountLimit: 7));

        builder.Services.AddSingleton<ISettingsStore>(_ => new JsonSettingsStore(AppPaths.SettingsFile));
        builder.Services.AddSingleton(sp => sp.GetRequiredService<ISettingsStore>().Load());
        builder.Services.AddSingleton<NavigationService>();
        builder.Services.AddSingleton<INavigationService>(sp => sp.GetRequiredService<NavigationService>());
        builder.Services.AddSingleton<ThemeService>();
        builder.Services.AddSingleton<IThemeService>(sp => sp.GetRequiredService<ThemeService>());
        builder.Services.AddTransient<HomeViewModel>();
        builder.Services.AddTransient<SettingsViewModel>();
        builder.Services.AddSingleton<MainWindow>();
        _host = builder.Build();

        UnhandledException += (_, e) =>
        {
            _host.Services.GetRequiredService<ILogger<App>>().LogError(e.Exception, "Unhandled UI exception");
            e.Handled = true;
        };
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        _host.Start();
        _window = _host.Services.GetRequiredService<MainWindow>();
        _window.Closed += async (_, _) =>
        {
            await _host.StopAsync(TimeSpan.FromSeconds(5));
            _host.Dispose();
        };
        _window.Activate();
    }

    /// <summary>Called from Program when a second launch redirects to us (background thread).</summary>
    public static void OnRedirectedActivation(AppActivationArguments e)
    {
        if (Current is App { _window: { } window })
        {
            window.DispatcherQueue.TryEnqueue(window.BringToFront);
        }
    }
}

using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MyTray.Core.Settings;
using MyTray.Services;
using MyTray.Shell;
using MyTray.ViewModels;
using MyTray.Views;

namespace MyTray.Hosting;

public static class ServiceRegistration
{
    public static IServiceCollection AddMyTray(this IServiceCollection services, IConfiguration config)
    {
        services.Configure<UpdateOptions>(config.GetSection("Updates"));

        services.AddSingleton<ISettingsStore>(_ => new JsonSettingsStore(AppPaths.SettingsFile));
        services.AddSingleton(sp => sp.GetRequiredService<ISettingsStore>().Load());   // AppSettings

        services.AddSingleton<TrayIconService>();
        services.AddSingleton<HotkeyService>();
        services.AddSingleton<StartupService>();
        services.AddSingleton<UpdateService>();
        services.AddSingleton<ShellService>();

        services.AddSingleton<SettingsViewModel>();
        services.AddSingleton<MainWindow>();   // one window, hidden not destroyed
        return services;
    }
}

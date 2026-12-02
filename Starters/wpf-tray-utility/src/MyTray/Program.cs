using System.Globalization;
using System.IO;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MyTray.Hosting;
using MyTray.Shell;
using Serilog;
using Serilog.Events;
using Velopack;

namespace MyTray;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        // 1. Velopack FIRST: on install/update/uninstall it runs the hook and exits the process.
        VelopackApp.Build()
            .OnBeforeUninstallFastCallback(_ => StartupService.RemoveRegistration())
            .Run();

        // 2. Bootstrap logger so start-up crashes leave a file.
        Directory.CreateDirectory(AppPaths.Logs);
        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Debug()
            .WriteTo.File(Path.Combine(AppPaths.Logs, "startup-.log"),
                          formatProvider: CultureInfo.InvariantCulture,
                          rollingInterval: RollingInterval.Day, retainedFileCountLimit: 3)
            .CreateBootstrapLogger();

        try
        {
            // 3. Single instance: a second launch forwards its args and exits.
            using var instance = new SingleInstance(AppIdentity.InstanceKey);
            if (!instance.IsFirst)
            {
                instance.ForwardToFirst(args);
                return 0;
            }

            // 4. Generic Host: DI, config (appsettings.json), logging.
            using IHost host = BuildHost(args, instance);

            // 5. WPF: create App before starting the host so Application.Current exists.
            var app = new App(host.Services);
            app.InitializeComponent();
            host.Start();
            int exitCode = app.Run();

            // 6. Stop hosted services off the UI thread (avoids a Dispatcher deadlock).
            Task.Run(() => host.StopAsync(TimeSpan.FromSeconds(5))).GetAwaiter().GetResult();
            return exitCode;
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Fatal start-up error");
            return 1;
        }
        finally
        {
            Log.CloseAndFlush();
        }
    }

    private static IHost BuildHost(string[] args, SingleInstance instance)
    {
        HostApplicationBuilder builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
        {
            Args = args,
            ContentRootPath = AppContext.BaseDirectory,   // the Run key starts us in System32
        });
        builder.Services.AddSerilog((_, lc) => lc
            .MinimumLevel.Information()
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .Enrich.FromLogContext()
            .WriteTo.File(Path.Combine(AppPaths.Logs, "app-.log"),
                          formatProvider: CultureInfo.InvariantCulture,
                          rollingInterval: RollingInterval.Day,
                          retainedFileCountLimit: 7,
                          fileSizeLimitBytes: 10 * 1024 * 1024,
                          rollOnFileSizeLimit: true));
        builder.Services.AddSingleton(instance);
        builder.Services.AddMyTray(builder.Configuration);
        return builder.Build();
    }
}

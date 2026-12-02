using Avalonia;
using Avalonia.Headless;

[assembly: AvaloniaTestApplication(typeof(HabitTracker.Tests.TestAppBuilder))]

namespace HabitTracker.Tests;

public static class TestAppBuilder
{
    // Same App as production, but on the headless platform (no window server needed, works in CI).
    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<HabitTracker.App.App>().UseHeadless(new AvaloniaHeadlessPlatformOptions());
}

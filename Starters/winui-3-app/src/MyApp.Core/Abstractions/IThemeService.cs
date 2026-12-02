namespace MyApp.Core.Abstractions;

public enum AppTheme { System = 0, Light = 1, Dark = 2 }

public interface IThemeService
{
    AppTheme Current { get; }
    void Apply(AppTheme theme);
}

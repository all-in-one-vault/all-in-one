using System.Diagnostics.CodeAnalysis;
using System.IO;
using Microsoft.Win32;

namespace MyTray.Shell;

/// <summary>Start with Windows via HKCU\...\Run (per user, no admin). Opt-in only.</summary>
public sealed class StartupService
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";

    [SuppressMessage("Performance", "CA1822:Mark members as static", Justification = "Injected service; keep it an instance API")]
    public bool IsEnabled()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKey);
        return key?.GetValue(AppIdentity.RunValueName) is string;
    }

    [SuppressMessage("Performance", "CA1822:Mark members as static", Justification = "Injected service; keep it an instance API")]
    public void SetEnabled(bool enabled)
    {
        using RegistryKey key = Registry.CurrentUser.CreateSubKey(RunKey);
        if (enabled) key.SetValue(AppIdentity.RunValueName, $"\"{LauncherPath()}\" --minimized");
        else key.DeleteValue(AppIdentity.RunValueName, throwOnMissingValue: false);
    }

    /// <summary>Called from the Velopack uninstall hook: leave nothing behind.</summary>
    public static void RemoveRegistration()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKey, writable: true);
        key?.DeleteValue(AppIdentity.RunValueName, throwOnMissingValue: false);
    }

    // Velopack layout: <root>\MyTray.exe (stable stub) and <root>\current\MyTray.exe (replaced on update).
    // Point the Run key at the stub so it survives updates.
    private static string LauncherPath()
    {
        string exe = Environment.ProcessPath ?? throw new InvalidOperationException("No process path");
        string dir = Path.GetDirectoryName(exe)!;
        if (string.Equals(Path.GetFileName(dir), "current", StringComparison.OrdinalIgnoreCase))
        {
            string stub = Path.Combine(Path.GetDirectoryName(dir)!, Path.GetFileName(exe));
            if (File.Exists(stub)) return stub;
        }
        return exe;   // dev build or portable copy
    }
}

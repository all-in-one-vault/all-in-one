using System.Diagnostics;
using System.Runtime.InteropServices;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;
using MyApp.Services;

namespace MyApp;

public static partial class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
#if !PACKAGED
        // 1. Velopack first (install/update/uninstall hooks exit here).
        Velopack.VelopackApp.Build().Run();
#endif
        // 2. COM wrappers before any WinRT call.
        WinRT.ComWrappersSupport.InitializeComWrappers();

        // 3. Single instance: a second launch hands its activation to the first and exits.
        if (RedirectIfNotFirstInstance()) return 0;

        // 4. Start XAML with a DispatcherQueue sync context.
        Application.Start(p =>   // not "_ =>": then "_ = new App()" assigns to the lambda parameter (CS0029)
        {
            var context = new DispatcherQueueSynchronizationContext(DispatcherQueue.GetForCurrentThread());
            SynchronizationContext.SetSynchronizationContext(context);
            _ = new App();
        });
        return 0;
    }

    private static bool RedirectIfNotFirstInstance()
    {
        AppActivationArguments activation = AppInstance.GetCurrent().GetActivatedEventArgs();
        AppInstance keyInstance = AppInstance.FindOrRegisterForKey(AppIdentity.InstanceKey);

        if (keyInstance.IsCurrent)
        {
            keyInstance.Activated += (_, e) => App.OnRedirectedActivation(e);   // raised on a background thread
            return false;
        }

        RedirectActivationTo(activation, keyInstance);
        return true;
    }

    // Pattern from Microsoft's "single-instanced app" doc: wait on another thread while pumping COM,
    // because blocking the STA thread on RedirectActivationToAsync can deadlock.
    private static void RedirectActivationTo(AppActivationArguments args, AppInstance keyInstance)
    {
        nint redirectEvent = CreateEvent(0, bManualReset: true, bInitialState: false, null);
        _ = Task.Run(() =>
        {
#pragma warning disable RS0030 // Task.Wait is intentional here: runs on a pool thread, not the UI thread
            keyInstance.RedirectActivationToAsync(args).AsTask().Wait();
#pragma warning restore RS0030
            SetEvent(redirectEvent);
        });

        const uint CwmoDefault = 0;
        const uint Infinite = 0xFFFFFFFF;
        _ = CoWaitForMultipleObjects(CwmoDefault, Infinite, 1, [redirectEvent], out _);
        CloseHandle(redirectEvent);

        // Bring the first instance's window forward.
        using Process first = Process.GetProcessById((int)keyInstance.ProcessId);
        if (first.MainWindowHandle != 0) SetForegroundWindow(first.MainWindowHandle);
    }

    [LibraryImport("kernel32.dll", EntryPoint = "CreateEventW", StringMarshalling = StringMarshalling.Utf16, SetLastError = true)]
    private static partial nint CreateEvent(nint lpEventAttributes,
        [MarshalAs(UnmanagedType.Bool)] bool bManualReset,
        [MarshalAs(UnmanagedType.Bool)] bool bInitialState,
        string? lpName);

    [LibraryImport("kernel32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetEvent(nint hEvent);

    [LibraryImport("kernel32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool CloseHandle(nint hObject);

    [LibraryImport("ole32.dll")]
    private static partial int CoWaitForMultipleObjects(uint dwFlags, uint dwMilliseconds, uint nHandles,
        nint[] pHandles, out uint dwIndex);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetForegroundWindow(nint hWnd);
}

using System.Runtime.InteropServices;
using System.Windows.Interop;
using Microsoft.Extensions.Logging;
using MyTray.Core.Hotkeys;

namespace MyTray.Shell;

public enum HotkeyResult { Ok, InUse, Failed }

public sealed class HotkeyPressedEventArgs(int id) : EventArgs
{
    public int Id { get; } = id;
}

/// <summary>RegisterHotKey on a message-only window. Create and use on the UI thread only.</summary>
public sealed partial class HotkeyService(ILogger<HotkeyService> logger) : IDisposable
{
    private const int WmHotkey = 0x0312;
    private const uint ModNoRepeat = 0x4000;
    private const int ErrorHotkeyAlreadyRegistered = 1409;
    private static readonly nint HwndMessage = new(-3);

    private readonly HashSet<int> _registered = [];
    private HwndSource? _source;

    public event EventHandler<HotkeyPressedEventArgs>? Pressed;

    private HwndSource Source => _source ??= CreateSource();

    public HotkeyResult Register(int id, HotkeyGesture gesture)
    {
        Unregister(id);
        if (RegisterHotKey(Source.Handle, id, (uint)gesture.Modifiers | ModNoRepeat, gesture.VirtualKey))
        {
            _registered.Add(id);
            if (logger.IsEnabled(LogLevel.Information))
            {
                logger.LogInformation("Hotkey {Id} registered as {Gesture}", id, gesture);
            }
            return HotkeyResult.Ok;
        }

        int error = Marshal.GetLastPInvokeError();
        logger.LogWarning("RegisterHotKey {Gesture} failed with {Error}", gesture, error);
        return error == ErrorHotkeyAlreadyRegistered ? HotkeyResult.InUse : HotkeyResult.Failed;
    }

    public void Unregister(int id)
    {
        if (_registered.Remove(id) && _source is not null) UnregisterHotKey(_source.Handle, id);
    }

    private HwndSource CreateSource()
    {
        var parameters = new HwndSourceParameters("MyTray.Hotkeys")
        {
            ParentWindow = HwndMessage,   // message-only window: invisible, no taskbar entry
            WindowStyle = 0,
            Width = 0,
            Height = 0,
        };
        var source = new HwndSource(parameters);
        source.AddHook(WndProc);
        return source;
    }

    private nint WndProc(nint hwnd, int msg, nint wParam, nint lParam, ref bool handled)
    {
        if (msg == WmHotkey)
        {
            Pressed?.Invoke(this, new HotkeyPressedEventArgs((int)wParam));
            handled = true;
        }
        return 0;
    }

    public void Dispose()
    {
        foreach (int id in _registered.ToArray()) Unregister(id);
        _source?.Dispose();
        _source = null;
    }

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool RegisterHotKey(nint hWnd, int id, uint fsModifiers, uint vk);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool UnregisterHotKey(nint hWnd, int id);
}

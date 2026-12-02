using System.Windows.Controls;
using System.Windows.Media.Imaging;
using CommunityToolkit.Mvvm.Input;
using H.NotifyIcon;
using H.NotifyIcon.Core;   // PopupActivationMode lives here

namespace MyTray.Shell;

public sealed class TrayIconService : IDisposable
{
    private TaskbarIcon? _icon;

    public void Create(Action onOpen, Action onQuit)
    {
        var menu = new ContextMenu();
        menu.Items.Add(Item("_Open", onOpen));
        menu.Items.Add(new Separator());
        menu.Items.Add(Item("_Quit", onQuit));

        _icon = new TaskbarIcon
        {
            ToolTipText = AppIdentity.DisplayName,
            IconSource = new BitmapImage(new Uri("pack://application:,,,/Assets/tray.ico")),
            ContextMenu = menu,
            MenuActivation = PopupActivationMode.RightClick,
            NoLeftClickDelay = true,                       // no double-click wait
            LeftClickCommand = new RelayCommand(onOpen),
        };
        // Created in code, not in the visual tree, so it must be forced into existence.
        _icon.ForceCreate(enablesEfficiencyMode: false);
    }

    public void SetToolTip(string text)
    {
        if (_icon is not null) _icon.ToolTipText = text;
    }

    private static MenuItem Item(string header, Action action)
    {
        var item = new MenuItem { Header = header };
        item.Click += (_, _) => action();
        return item;
    }

    public void Dispose()
    {
        _icon?.Dispose();   // removes the icon now, so no ghost icon stays until mouse-over
        _icon = null;
    }
}

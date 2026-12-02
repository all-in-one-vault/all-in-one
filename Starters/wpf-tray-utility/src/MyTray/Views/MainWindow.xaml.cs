using System.ComponentModel;
using MyTray.ViewModels;
using Wpf.Ui.Appearance;
using Wpf.Ui.Controls;

namespace MyTray.Views;

public partial class MainWindow : FluentWindow
{
    public MainWindow(SettingsViewModel viewModel)
    {
        InitializeComponent();
        DataContext = viewModel;
        SystemThemeWatcher.Watch(this);   // follow Windows light/dark while "System" is selected
    }

    /// <summary>Set by ShellService.Quit; otherwise the close button only hides to tray.</summary>
    public bool AllowClose { get; set; }

    protected override void OnClosing(CancelEventArgs e)
    {
        if (!AllowClose)
        {
            e.Cancel = true;
            Hide();
        }
        base.OnClosing(e);
    }
}

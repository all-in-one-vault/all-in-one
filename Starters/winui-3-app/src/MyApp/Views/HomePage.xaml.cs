using Microsoft.Extensions.DependencyInjection;
using Microsoft.UI.Xaml.Controls;
using MyApp.Core.ViewModels;

namespace MyApp.Views;

public sealed partial class HomePage : Page
{
    // Frame creates pages with a parameterless constructor, so resolve the view model here.
    public HomeViewModel ViewModel { get; } = App.Services.GetRequiredService<HomeViewModel>();

    public HomePage() => InitializeComponent();
}

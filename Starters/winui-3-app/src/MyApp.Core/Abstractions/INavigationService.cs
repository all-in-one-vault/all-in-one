namespace MyApp.Core.Abstractions;

public interface INavigationService
{
    bool CanGoBack { get; }
    bool NavigateTo(string pageKey, object? parameter = null);
    void GoBack();
}

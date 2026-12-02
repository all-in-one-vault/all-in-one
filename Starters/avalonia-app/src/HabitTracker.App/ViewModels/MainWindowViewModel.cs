using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using HabitTracker.Core;

namespace HabitTracker.App.ViewModels;

public sealed partial class MainWindowViewModel(IHabitStore store, TimeProvider clock) : ObservableObject
{
    public ObservableCollection<HabitItemViewModel> Habits { get; } = [];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(AddCommand))]
    public partial string NewName { get; set; } = "";

    [ObservableProperty]
    public partial string? Error { get; set; }

    private DateOnly Today => DateOnly.FromDateTime(clock.GetLocalNow().DateTime);

    public async Task LoadAsync()
    {
        try
        {
            Habits.Clear();
            foreach (var h in await store.LoadAsync())
            {
                Habits.Add(new HabitItemViewModel(h, Today));
            }
        }
        catch (Exception ex) when (ex is IOException or InvalidDataException or System.Text.Json.JsonException)
        {
            Error = $"Couldn't load habits: {ex.Message}";
        }
    }

    private bool CanAdd() => NewName.Trim().Length is > 0 and <= 60;

    [RelayCommand(CanExecute = nameof(CanAdd))]
    private async Task AddAsync()
    {
        Habits.Add(new HabitItemViewModel(Habit.Create(NewName), Today));
        NewName = "";
        await SaveAsync();
    }

    [RelayCommand]
    private async Task ToggleAsync(HabitItemViewModel item)
    {
        item.Habit = item.Habit.Toggle(Today);
        await SaveAsync();
    }

    [RelayCommand]
    private async Task RemoveAsync(HabitItemViewModel item)
    {
        Habits.Remove(item);
        await SaveAsync();
    }

    private async Task SaveAsync()
    {
        try
        {
            await store.SaveAsync([.. Habits.Select(h => h.Habit)]);
            Error = null;
        }
        catch (IOException ex)
        {
            Error = $"Couldn't save: {ex.Message}";
        }
    }
}

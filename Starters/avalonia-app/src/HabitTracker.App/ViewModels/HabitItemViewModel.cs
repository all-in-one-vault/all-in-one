using CommunityToolkit.Mvvm.ComponentModel;
using HabitTracker.Core;

namespace HabitTracker.App.ViewModels;

public sealed partial class HabitItemViewModel(Habit habit, DateOnly today) : ObservableObject
{
    [ObservableProperty]
    public partial Habit Habit { get; set; } = habit;

    public string Name => Habit.Name;

    public bool DoneToday => Habit.IsDoneOn(today);

    public string StreakText => Habit.CurrentStreak(today) switch
    {
        0 => "No streak yet",
        1 => "1 day",
        var n => $"{n} days",
    };

    partial void OnHabitChanged(Habit value)
    {
        OnPropertyChanged(nameof(DoneToday));
        OnPropertyChanged(nameof(StreakText));
    }
}

using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Headless.XUnit;
using Avalonia.Input;
using HabitTracker.App.ViewModels;
using HabitTracker.App.Views;
using HabitTracker.Core;

namespace HabitTracker.Tests;

public class MainWindowTests
{
    private sealed class MemoryStore : IHabitStore
    {
        public List<Habit> Saved { get; } = [];

        public Task<IReadOnlyList<Habit>> LoadAsync(CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<Habit>>(Saved.ToList());

        public Task SaveAsync(IReadOnlyList<Habit> habits, CancellationToken ct = default)
        {
            Saved.Clear();
            Saved.AddRange(habits);
            return Task.CompletedTask;
        }
    }

    [AvaloniaFact]
    public void Typing_a_name_and_pressing_Add_creates_and_saves_a_habit()
    {
        var store = new MemoryStore();
        var vm = new MainWindowViewModel(store, TimeProvider.System);
        var window = new MainWindow { DataContext = vm };
        window.Show();

        var box = window.FindControl<TextBox>("NewHabitBox")!;
        var add = window.FindControl<Button>("AddButton")!;
        Assert.False(add.IsEffectivelyEnabled); // empty name: command disabled

        box.Focus();
        window.KeyTextInput("Drink water");
        Assert.True(add.IsEffectivelyEnabled);

        window.KeyPressQwerty(PhysicalKey.Enter, RawInputModifiers.None); // IsDefault button
        Assert.Single(vm.Habits);
        Assert.Equal("Drink water", store.Saved.Single().Name);
        Assert.Equal("", box.Text);
    }
}

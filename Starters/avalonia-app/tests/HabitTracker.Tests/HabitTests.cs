using HabitTracker.Core;

namespace HabitTracker.Tests;

public class HabitTests
{
    private static readonly DateOnly Today = new(2026, 12, 1);

    [Fact]
    public void Streak_counts_back_from_yesterday_when_today_not_done()
    {
        var h = Habit.Create("Read")
            .Toggle(Today.AddDays(-1))
            .Toggle(Today.AddDays(-2))
            .Toggle(Today.AddDays(-4));
        Assert.Equal(2, h.CurrentStreak(Today));
        Assert.Equal(3, h.Toggle(Today).CurrentStreak(Today));
    }

    [Fact]
    public void Toggle_twice_undoes()
    {
        var h = Habit.Create("Walk");
        Assert.False(h.Toggle(Today).Toggle(Today).IsDoneOn(Today));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_rejects_blank_names(string name) =>
        Assert.Throws<ArgumentException>(() => Habit.Create(name));

    [Fact]
    public async Task Store_round_trips_and_writes_atomically()
    {
        var dir = Directory.CreateTempSubdirectory();
        try
        {
            var path = Path.Combine(dir.FullName, "habits.json");
            var store = new JsonHabitStore(path);
            var ct = TestContext.Current.CancellationToken;
            await store.SaveAsync([Habit.Create("Stretch").Toggle(Today)], ct);
            var loaded = await store.LoadAsync(ct);
            Assert.Single(loaded);
            Assert.True(loaded[0].IsDoneOn(Today));
            Assert.False(File.Exists(path + ".tmp"));
        }
        finally
        {
            dir.Delete(recursive: true);
        }
    }
}

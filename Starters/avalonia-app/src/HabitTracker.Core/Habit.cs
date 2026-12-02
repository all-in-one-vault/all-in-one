namespace HabitTracker.Core;

/// <summary>A habit and the local dates it was done. Immutable: changes return a new instance.</summary>
public sealed record Habit(Guid Id, string Name, IReadOnlySet<DateOnly> DoneOn)
{
    public static Habit Create(string name)
    {
        var trimmed = name.Trim();
        if (trimmed.Length is 0 or > 60)
        {
            throw new ArgumentException("Name must be 1-60 characters.", nameof(name));
        }

        return new Habit(Guid.NewGuid(), trimmed, new HashSet<DateOnly>());
    }

    public bool IsDoneOn(DateOnly day) => DoneOn.Contains(day);

    public Habit Toggle(DateOnly day)
    {
        var next = new HashSet<DateOnly>(DoneOn);
        if (!next.Remove(day))
        {
            next.Add(day);
        }

        return this with { DoneOn = next };
    }

    /// <summary>Consecutive days done, counting back from <paramref name="today"/> (or yesterday if today isn't done yet).</summary>
    public int CurrentStreak(DateOnly today)
    {
        var day = IsDoneOn(today) ? today : today.AddDays(-1);
        var streak = 0;
        while (DoneOn.Contains(day))
        {
            streak++;
            day = day.AddDays(-1);
        }

        return streak;
    }
}

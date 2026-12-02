using System.Text.Json;
using System.Text.Json.Serialization;

namespace HabitTracker.Core;

public interface IHabitStore
{
    Task<IReadOnlyList<Habit>> LoadAsync(CancellationToken ct = default);
    Task SaveAsync(IReadOnlyList<Habit> habits, CancellationToken ct = default);
}

/// <summary>JSON file store with atomic replace, so a crash mid-save never corrupts the data.</summary>
public sealed class JsonHabitStore(string filePath) : IHabitStore
{
    private const int SchemaVersion = 1;

    public static string DefaultPath() =>
        Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "HabitTracker",
            "habits.json");

    public async Task<IReadOnlyList<Habit>> LoadAsync(CancellationToken ct = default)
    {
        if (!File.Exists(filePath))
        {
            return [];
        }

        await using var stream = File.OpenRead(filePath);
        var doc = await JsonSerializer.DeserializeAsync(stream, StoreJson.Default.HabitFile, ct).ConfigureAwait(false);
        if (doc is null || doc.Version > SchemaVersion)
        {
            throw new InvalidDataException($"Unsupported habits file version {doc?.Version}.");
        }

        return [.. doc.Habits.Select(h => new Habit(h.Id, h.Name, h.DoneOn.ToHashSet()))];
    }

    public async Task SaveAsync(IReadOnlyList<Habit> habits, CancellationToken ct = default)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(filePath)!);
        var doc = new HabitFile(
            SchemaVersion,
            [.. habits.Select(h => new HabitDto(h.Id, h.Name, [.. h.DoneOn.Order()]))]);
        var temp = filePath + ".tmp";
        await using (var stream = File.Create(temp))
        {
            await JsonSerializer.SerializeAsync(stream, doc, StoreJson.Default.HabitFile, ct).ConfigureAwait(false);
        }

        File.Move(temp, filePath, overwrite: true);
    }
}

internal sealed record HabitFile(int Version, List<HabitDto> Habits);

internal sealed record HabitDto(Guid Id, string Name, List<DateOnly> DoneOn);

[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(HabitFile))]
internal sealed partial class StoreJson : JsonSerializerContext;

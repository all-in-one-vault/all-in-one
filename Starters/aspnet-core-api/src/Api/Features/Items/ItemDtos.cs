using System.ComponentModel.DataAnnotations;
using Api.Data;

namespace Api.Features.Items;

public sealed record ItemResponse(Guid Id, string Title, bool Done, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt, uint Version)
{
    public static ItemResponse From(Item i) => new(i.Id, i.Title, i.Done, i.CreatedAt, i.UpdatedAt, i.Version);
}

public sealed class CreateItemRequest
{
    [Required, StringLength(200, MinimumLength = 1)]
    public string Title { get; init; } = "";
}

public sealed class UpdateItemRequest
{
    [Required, StringLength(200, MinimumLength = 1)]
    public string Title { get; init; } = "";

    public bool Done { get; init; }

    /// <summary>The Version you last read. A mismatch means someone else changed it: 409.</summary>
    public uint Version { get; init; }
}

public sealed class ListItemsQuery
{
    [Range(1, 100)]
    public int? Limit { get; init; }

    /// <summary>Cursor: the last Id from the previous page.</summary>
    public Guid? After { get; init; }
}

public sealed record PagedResult<T>(IReadOnlyList<T> Items, Guid? NextCursor);

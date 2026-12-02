namespace Api.Data;

public sealed class Item
{
    public Guid Id { get; set; } = Guid.CreateVersion7();   // time-ordered: good index locality, keyset paging
    public required string OwnerId { get; set; }            // the token's "sub"
    public required string Title { get; set; }
    public bool Done { get; set; }
    public DateTimeOffset CreatedAt { get; set; }           // always UTC (timestamptz)
    public DateTimeOffset UpdatedAt { get; set; }
    public uint Version { get; set; }                       // mapped to Postgres xmin: optimistic concurrency
}

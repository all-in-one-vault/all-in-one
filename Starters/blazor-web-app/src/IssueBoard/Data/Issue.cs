using System.ComponentModel.DataAnnotations;

namespace IssueBoard.Data;

public enum IssueStatus { Open, InProgress, Done }
public enum IssuePriority { Low, Normal, High }

public sealed class Issue
{
    public int Id { get; set; }
    [MaxLength(120)] public required string Title { get; set; }
    [MaxLength(4000)] public string? Body { get; set; }
    public IssueStatus Status { get; set; } = IssueStatus.Open;
    public IssuePriority Priority { get; set; } = IssuePriority.Normal;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

/// <summary>Form model: what the user may set. Never bind forms directly to the entity.</summary>
public sealed class IssueForm
{
    [Required, StringLength(120, MinimumLength = 3)]
    public string Title { get; set; } = "";

    [StringLength(4000)]
    public string? Body { get; set; }

    public IssuePriority Priority { get; set; } = IssuePriority.Normal;
}

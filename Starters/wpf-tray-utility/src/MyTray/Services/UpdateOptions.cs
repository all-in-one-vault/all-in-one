namespace MyTray.Services;

public sealed class UpdateOptions
{
    public string RepoUrl { get; set; } = "";
    public bool Prerelease { get; set; }
}

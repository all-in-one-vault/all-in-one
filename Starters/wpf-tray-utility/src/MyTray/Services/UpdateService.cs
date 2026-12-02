using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Velopack;
using Velopack.Sources;

namespace MyTray.Services;

public sealed class UpdateService(IOptions<UpdateOptions> options, ILogger<UpdateService> logger)
{
    private readonly UpdateManager _manager = new(
        new GithubSource(options.Value.RepoUrl, accessToken: null, prerelease: options.Value.Prerelease));
    private UpdateInfo? _pending;

    /// <summary>False when running from the IDE or a plain folder: updates only work in an installed copy.</summary>
    public bool IsInstalled => _manager.IsInstalled;
    public bool IsUpdateReady => _pending is not null;

    /// <summary>Returns the downloaded version, or null if up to date / not installed.</summary>
    public async Task<string?> CheckAndDownloadAsync()
    {
        if (!_manager.IsInstalled) return null;
        UpdateInfo? info = await _manager.CheckForUpdatesAsync();
        if (info is null) return null;

        await _manager.DownloadUpdatesAsync(info);
        _pending = info;
        string version = info.TargetFullRelease.Version.ToString();
        if (logger.IsEnabled(LogLevel.Information))
        {
            logger.LogInformation("Update {Version} downloaded", version);
        }
        return version;
    }

    public void ApplyAndRestart()
    {
        if (_pending is not null) _manager.ApplyUpdatesAndRestart(_pending);
    }
}

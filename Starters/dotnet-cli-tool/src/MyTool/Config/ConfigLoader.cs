using System.Globalization;
using System.Text.Json;
using MyTool.Json;

namespace MyTool.Config;

/// <summary>Defaults → config file → environment. Flags are applied later by each command.</summary>
public sealed class ConfigLoader(string? pathOverride = null, Func<string, string?>? env = null)
{
    private readonly Func<string, string?> _env = env ?? Environment.GetEnvironmentVariable;

    public string ConfigPath => pathOverride ?? _env("MYTOOL_CONFIG") ?? DefaultPath();

    /// <summary>The effective config: file plus environment overrides.</summary>
    public ToolConfig Load()
    {
        ToolConfig config = LoadFile();
        if (int.TryParse(_env("MYTOOL_TOP"), NumberStyles.Integer, CultureInfo.InvariantCulture, out int top)) config.DefaultTop = top;
        if (SizeParser.TryParse(_env("MYTOOL_MIN_SIZE"), out long min)) config.DefaultMinSizeBytes = min;
        if (_env("NO_COLOR") is { Length: > 0 }) config.Color = false;   // https://no-color.org
        return config;
    }

    /// <summary>The file only (or defaults). `config set` edits this, so env overrides never get saved.</summary>
    public ToolConfig LoadFile()
    {
        if (!File.Exists(ConfigPath)) return new ToolConfig();
        try
        {
            using FileStream s = File.OpenRead(ConfigPath);
            return JsonSerializer.Deserialize(s, ToolJsonContext.Default.ToolConfig) ?? new ToolConfig();
        }
        catch (JsonException ex)
        {
            throw new ConfigException($"Config file '{ConfigPath}' is not valid JSON: {ex.Message}", ex);
        }
    }

    public void Save(ToolConfig config)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(ConfigPath)!);
        string temp = ConfigPath + ".tmp";
        using (FileStream s = File.Create(temp))
        {
            JsonSerializer.Serialize(s, config, ToolJsonContext.Default.ToolConfig);
        }
        File.Move(temp, ConfigPath, overwrite: true);
    }

    private static string DefaultPath()
    {
        // Windows: %APPDATA%\mytool\config.json   Linux/macOS: $XDG_CONFIG_HOME or ~/.config/mytool/config.json
        string baseDir = OperatingSystem.IsWindows()
            ? Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData)
            : Environment.GetEnvironmentVariable("XDG_CONFIG_HOME")
              ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".config");
        return Path.Combine(baseDir, "mytool", "config.json");
    }
}

public sealed class ConfigException(string message, Exception? inner = null) : Exception(message, inner);

public static class SizeParser
{
    /// <summary>Parses "500", "200KB", "50MB", "2GB" (binary units).</summary>
    public static bool TryParse(string? text, out long bytes)
    {
        bytes = 0;
        if (string.IsNullOrWhiteSpace(text)) return false;
        string t = text.Trim().ToUpperInvariant();
        long multiplier = 1;
        foreach ((string suffix, long mult) in new[] { ("GB", 1L << 30), ("MB", 1L << 20), ("KB", 1L << 10), ("B", 1L) })
        {
            if (t.EndsWith(suffix, StringComparison.Ordinal))
            {
                multiplier = mult;
                t = t[..^suffix.Length].Trim();
                break;
            }
        }
        if (!double.TryParse(t, NumberStyles.Float, CultureInfo.InvariantCulture, out double value) || value < 0) return false;
        bytes = (long)(value * multiplier);
        return true;
    }
}

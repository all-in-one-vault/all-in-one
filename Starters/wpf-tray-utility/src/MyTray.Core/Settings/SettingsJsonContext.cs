using System.Text.Json.Serialization;

namespace MyTray.Core.Settings;

// Source-generated JSON: faster start-up, no reflection, trim/AOT safe if you ever need it.
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(AppSettings))]
public sealed partial class SettingsJsonContext : JsonSerializerContext
{
}

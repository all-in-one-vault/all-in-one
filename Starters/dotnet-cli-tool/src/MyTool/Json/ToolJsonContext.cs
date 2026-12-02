using System.Text.Json.Serialization;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Json;

// Source-generated: the only JSON path that works under Native AOT.
[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(ToolConfig))]
[JsonSerializable(typeof(ScanReport))]
internal sealed partial class ToolJsonContext : JsonSerializerContext
{
}

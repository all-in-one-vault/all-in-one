namespace MyTool.Config;

public sealed class ToolConfig
{
    public int DefaultTop { get; set; } = 10;
    public long DefaultMinSizeBytes { get; set; } = 1024 * 1024;   // 1 MB
    public bool Color { get; set; } = true;
}

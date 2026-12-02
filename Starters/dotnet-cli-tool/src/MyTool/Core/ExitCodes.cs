namespace MyTool.Core;

/// <summary>The exit-code contract. Document it in README; scripts depend on it.</summary>
public static class ExitCodes
{
    public const int Ok = 0;
    public const int Error = 1;        // unexpected failure (bug, IO error)
    public const int Usage = 2;        // bad arguments; help was printed
    public const int NotFound = 3;     // the thing asked for doesn't exist
    public const int Cancelled = 130;  // Ctrl+C (128 + SIGINT), shell convention
}

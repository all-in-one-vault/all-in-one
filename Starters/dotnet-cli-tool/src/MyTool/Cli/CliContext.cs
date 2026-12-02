using MyTool.Config;
using Spectre.Console;

namespace MyTool.Cli;

/// <summary>Everything a command needs from the outside world. Tests swap in StringWriters.</summary>
public sealed record CliContext(TextWriter Out, TextWriter Error, IAnsiConsole Console, ConfigLoader Config)
{
    /// <summary>A Spectre console bound to any writer. Pass Console.Error instead of Console.Out
    /// if you want tables on stderr and stdout reserved for data only.</summary>
    public static IAnsiConsole ConsoleFor(TextWriter writer, bool color, bool interactive = true) =>
        AnsiConsole.Create(new AnsiConsoleSettings
        {
            Out = new AnsiConsoleOutput(writer),
            ColorSystem = color ? ColorSystemSupport.Detect : ColorSystemSupport.NoColors,
            Ansi = color ? AnsiSupport.Detect : AnsiSupport.No,
            Interactive = interactive ? InteractionSupport.Detect : InteractionSupport.No,
        });
}

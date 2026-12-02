using System.CommandLine;
using System.Text.Json;
using MyTool.Config;
using MyTool.Core;
using MyTool.Json;
using Spectre.Console;

namespace MyTool.Cli;

public static class ScanCommand
{
    public static Command Create(CliContext ctx)
    {
        var pathArgument = new Argument<DirectoryInfo>("path")
        {
            Description = "Folder to scan (default: current folder)",
            DefaultValueFactory = _ => new DirectoryInfo(Environment.CurrentDirectory),
        };

        var topOption = new Option<int?>("--top", "-n") { Description = "How many files to list" };
        topOption.Validators.Add(r =>
        {
            if (r.GetValueOrDefault<int?>() is < 1 or > 10_000) r.AddError("--top must be between 1 and 10000.");
        });

        var minSizeOption = new Option<string?>("--min-size", "-m") { Description = "Ignore files smaller than this (e.g. 500KB, 50MB, 2GB)" };
        minSizeOption.Validators.Add(r =>
        {
            string? v = r.GetValueOrDefault<string?>();
            if (v is not null && !SizeParser.TryParse(v, out _)) r.AddError($"Can't read size '{v}'. Use e.g. 500KB, 50MB.");
        });

        var jsonOption = new Option<bool>("--json") { Description = "Write machine-readable JSON to stdout" };

        var command = new Command("scan", "List the largest files under a folder")
        {
            pathArgument, topOption, minSizeOption, jsonOption,
        };

        command.SetAction(async (parseResult, ct) =>
        {
            DirectoryInfo root = parseResult.GetValue(pathArgument)!;
            if (!root.Exists)
            {
                await ctx.Error.WriteLineAsync($"Folder not found: {root.FullName}");
                return ExitCodes.NotFound;
            }

            ToolConfig config = ctx.Config.Load();
            int top = parseResult.GetValue(topOption) ?? config.DefaultTop;                 // flag > env/file > default
            long min = SizeParser.TryParse(parseResult.GetValue(minSizeOption), out long m) ? m : config.DefaultMinSizeBytes;
            bool json = parseResult.GetValue(jsonOption);

            ScanReport report = json
                ? await Task.Run(() => FileScanner.Scan(root, min, top, ct), ct)
                : await ctx.Console.Status().StartAsync("Scanning…",                        // spinner on interactive terminals
                    _ => Task.Run(() => FileScanner.Scan(root, min, top, ct), ct));

            if (json)
            {
                await ctx.Out.WriteLineAsync(JsonSerializer.Serialize(report, ToolJsonContext.Default.ScanReport));
                return ExitCodes.Ok;
            }

            WriteTable(ctx.Console, report);
            return ExitCodes.Ok;
        });

        return command;
    }

    // Separate method keeps Create under Meziantou's 60-line limit (MA0051).
    private static void WriteTable(IAnsiConsole console, ScanReport report)
    {
        var table = new Table().RoundedBorder()
            .AddColumn(new TableColumn("Size").RightAligned())
            .AddColumn("Path");
        foreach (FileHit hit in report.Largest)
        {
            table.AddRow(Markup.Escape(Format(hit.Bytes)), Markup.Escape(hit.Path));   // paths can contain [ ]
        }
        console.Write(table);
        console.MarkupLine($"[grey]{report.FilesSeen:N0} files checked, {report.Largest.Count} at or above {Markup.Escape(Format(report.MinSizeBytes))}.[/]");
    }

    internal static string Format(long bytes) => bytes switch
    {
        >= 1L << 30 => $"{bytes / (double)(1L << 30):0.0} GB",
        >= 1L << 20 => $"{bytes / (double)(1L << 20):0.0} MB",
        >= 1L << 10 => $"{bytes / (double)(1L << 10):0.0} KB",
        _ => $"{bytes} B",
    };
}

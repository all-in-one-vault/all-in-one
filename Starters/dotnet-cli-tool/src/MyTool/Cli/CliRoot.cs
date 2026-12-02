using System.CommandLine;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Cli;

public static class CliRoot
{
    public static RootCommand Build(CliContext ctx)
    {
        // Recursive = available on every subcommand. Parsed early in Program for colour.
        var noColor = new Option<bool>("--no-color") { Description = "Disable colours", Recursive = true };

        var root = new RootCommand("mytool — find the biggest files, fast")
        {
            ScanCommand.Create(ctx),
            ConfigCommand.Create(ctx),
        };
        root.Options.Add(noColor);
        return root;
    }

    /// <summary>Parse, map parse errors to exit code 2, run, map exceptions to codes.</summary>
    public static async Task<int> RunAsync(string[] args, CliContext ctx, CancellationToken ct = default)
    {
        RootCommand root = Build(ctx);
        ParseResult parseResult = root.Parse(args);
        // EnableDefaultExceptionHandler = false: otherwise System.CommandLine catches every exception
        // inside InvokeAsync (prints a stack trace, returns 1) and the catch blocks below never run.
        var invocation = new InvocationConfiguration { Output = ctx.Out, Error = ctx.Error, EnableDefaultExceptionHandler = false };

        if (parseResult.Errors.Count > 0)
        {
            await parseResult.InvokeAsync(invocation, ct);   // prints errors + help
            return ExitCodes.Usage;
        }

        try
        {
            return await parseResult.InvokeAsync(invocation, ct);
        }
        catch (OperationCanceledException)
        {
            await ctx.Error.WriteLineAsync("Cancelled.");
            return ExitCodes.Cancelled;
        }
        catch (ConfigException ex)
        {
            await ctx.Error.WriteLineAsync(ex.Message);
            return ExitCodes.Usage;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            await ctx.Error.WriteLineAsync($"Error: {ex.Message}");
            return ExitCodes.Error;
        }
        catch (Exception ex)
        {
            await ctx.Error.WriteLineAsync($"Unexpected error: {ex}");   // a bug: keep the stack trace
            return ExitCodes.Error;
        }
    }
}

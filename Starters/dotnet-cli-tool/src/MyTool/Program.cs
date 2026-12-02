using MyTool.Cli;
using MyTool.Config;

// Colour decision needs to happen before Spectre's console exists.
var loader = new ConfigLoader();
bool color = !args.Contains("--no-color") && SafeLoadColor(loader);

var ctx = new CliContext(Console.Out, Console.Error, CliContext.ConsoleFor(Console.Out, color), loader);
return await CliRoot.RunAsync(args, ctx);
// Ctrl+C: System.CommandLine cancels the action's CancellationToken (ProcessTerminationTimeout, default 2 s),
// FileScanner throws OperationCanceledException, RunAsync returns 130.

static bool SafeLoadColor(ConfigLoader loader)
{
    try { return loader.Load().Color; }
    catch (ConfigException) { return true; }   // the command itself will report the bad file
}

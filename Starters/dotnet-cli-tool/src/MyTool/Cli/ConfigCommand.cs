using System.CommandLine;
using System.Globalization;
using System.Text.Json;
using MyTool.Config;
using MyTool.Core;
using MyTool.Json;

namespace MyTool.Cli;

public static class ConfigCommand
{
    private static readonly string[] Keys = ["top", "min-size", "color"];

    public static Command Create(CliContext ctx)
    {
        var show = new Command("show", "Print the effective config as JSON");
        show.SetAction(async (_, _) =>
        {
            await ctx.Out.WriteLineAsync(JsonSerializer.Serialize(ctx.Config.Load(), ToolJsonContext.Default.ToolConfig));
            return ExitCodes.Ok;
        });

        var path = new Command("path", "Print the config file location");
        path.SetAction(async (_, _) =>
        {
            await ctx.Out.WriteLineAsync(ctx.Config.ConfigPath);
            return ExitCodes.Ok;
        });

        var keyArg = new Argument<string>("key") { Description = "top | min-size | color" };
        keyArg.AcceptOnlyFromAmong(Keys);
        var valueArg = new Argument<string>("value") { Description = "New value" };
        var set = new Command("set", "Change a setting in the config file") { keyArg, valueArg };
        set.SetAction(async (parseResult, _) =>
        {
            string key = parseResult.GetValue(keyArg)!;
            string value = parseResult.GetValue(valueArg)!;
            ToolConfig config = ctx.Config.LoadFile();   // not Load(): don't save env overrides into the file
            bool ok = key switch
            {
                "top" => int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out int t) && t > 0 && Set(() => config.DefaultTop = t),
                "min-size" => SizeParser.TryParse(value, out long b) && Set(() => config.DefaultMinSizeBytes = b),
                "color" => bool.TryParse(value, out bool c) && Set(() => config.Color = c),
                _ => false,
            };
            if (!ok)
            {
                await ctx.Error.WriteLineAsync($"Invalid value '{value}' for {key}.");
                return ExitCodes.Usage;
            }
            ctx.Config.Save(config);
            await ctx.Error.WriteLineAsync($"Saved {key} = {value} to {ctx.Config.ConfigPath}");
            return ExitCodes.Ok;
        });

        return new Command("config", "Show or change settings") { show, path, set };
    }

    private static bool Set(Action apply)
    {
        apply();
        return true;
    }
}

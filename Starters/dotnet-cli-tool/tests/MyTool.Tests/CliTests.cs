using System.Text.Json;
using MyTool.Cli;
using MyTool.Config;
using MyTool.Core;

namespace MyTool.Tests;

public sealed class CliTests : IDisposable
{
    private static readonly string[] ExpectedBiggest = ["big.bin", "mid.bin"];   // CA1861: no constant array arguments
    private readonly string _dir = Directory.CreateTempSubdirectory("mytool-tests-").FullName;
    private readonly StringWriter _out = new();
    private readonly StringWriter _err = new();

    private static CancellationToken Ct => TestContext.Current.CancellationToken;   // xUnit1051

    private CliContext Context(Dictionary<string, string>? env = null)
    {
        var loader = new ConfigLoader(Path.Combine(_dir, "config.json"), k => env?.GetValueOrDefault(k));
        return new CliContext(_out, _err, CliContext.ConsoleFor(_out, color: false, interactive: false), loader);
    }

    private void MakeFile(string name, int bytes) => File.WriteAllBytes(Path.Combine(_dir, name), new byte[bytes]);

    [Fact]
    public async Task Scan_Json_ListsBiggestFirst()
    {
        MakeFile("small.bin", 10);
        MakeFile("big.bin", 5000);
        MakeFile("mid.bin", 2000);

        int code = await CliRoot.RunAsync(["scan", _dir, "--top", "2", "--min-size", "100B", "--json"], Context(), Ct);

        Assert.Equal(ExitCodes.Ok, code);
        using JsonDocument doc = JsonDocument.Parse(_out.ToString());
        string[] names = doc.RootElement.GetProperty("largest").EnumerateArray()
            .Select(e => Path.GetFileName(e.GetProperty("path").GetString()!)).ToArray();
        Assert.Equal(ExpectedBiggest, names);
    }

    [Fact]
    public async Task Scan_MissingFolder_Returns3()
    {
        int code = await CliRoot.RunAsync(["scan", Path.Combine(_dir, "nope")], Context(), Ct);
        Assert.Equal(ExitCodes.NotFound, code);
        Assert.Contains("not found", _err.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("scan", "--top", "0")]
    [InlineData("scan", "--min-size", "lots")]
    [InlineData("frobnicate")]
    public async Task BadArguments_Return2(params string[] args)
    {
        Assert.Equal(ExitCodes.Usage, await CliRoot.RunAsync(args, Context(), Ct));
    }

    [Fact]
    public async Task EnvironmentVariable_SetsDefaultTop_FlagStillWins()
    {
        for (int i = 0; i < 5; i++) MakeFile($"f{i}.bin", 1000 + i);
        var env = new Dictionary<string, string>(StringComparer.Ordinal) { ["MYTOOL_TOP"] = "3", ["MYTOOL_MIN_SIZE"] = "1B" };

        await CliRoot.RunAsync(["scan", _dir, "--json"], Context(env), Ct);
        Assert.Equal(3, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("largest").GetArrayLength());

        _out.GetStringBuilder().Clear();
        await CliRoot.RunAsync(["scan", _dir, "--json", "--top", "1"], Context(env), Ct);
        Assert.Equal(1, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("largest").GetArrayLength());
    }

    [Fact]
    public async Task ConfigSet_ThenShow_RoundTrips()
    {
        Assert.Equal(ExitCodes.Ok, await CliRoot.RunAsync(["config", "set", "top", "7"], Context(), Ct));
        _out.GetStringBuilder().Clear();
        await CliRoot.RunAsync(["config", "show"], Context(), Ct);
        Assert.Equal(7, JsonDocument.Parse(_out.ToString()).RootElement.GetProperty("defaultTop").GetInt32());
    }

    [Fact]
    public async Task ConfigSet_DoesNotSaveEnvironmentOverrides()
    {
        var env = new Dictionary<string, string>(StringComparer.Ordinal) { ["NO_COLOR"] = "1", ["MYTOOL_TOP"] = "3" };
        await CliRoot.RunAsync(["config", "set", "min-size", "2MB"], Context(env), Ct);
        string saved = await File.ReadAllTextAsync(Path.Combine(_dir, "config.json"), Ct);
        using JsonDocument doc = JsonDocument.Parse(saved);
        Assert.True(doc.RootElement.GetProperty("color").GetBoolean());
        Assert.Equal(10, doc.RootElement.GetProperty("defaultTop").GetInt32());
    }

    [Fact]
    public async Task BadConfigFile_Returns2_WithoutStackTrace()
    {
        await File.WriteAllTextAsync(Path.Combine(_dir, "config.json"), "{ not json", Ct);
        Assert.Equal(ExitCodes.Usage, await CliRoot.RunAsync(["config", "show"], Context(), Ct));
        Assert.DoesNotContain("   at ", _err.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Cancelled_Returns130()
    {
        using var cts = new CancellationTokenSource();
        await cts.CancelAsync();
        Assert.Equal(ExitCodes.Cancelled, await CliRoot.RunAsync(["scan", _dir, "--json"], Context(), cts.Token));
    }

    public void Dispose()
    {
        _out.Dispose();
        _err.Dispose();
        Directory.Delete(_dir, recursive: true);
    }
}

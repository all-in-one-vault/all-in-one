using System.IO;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text.Json;

namespace MyTray.Shell;

public sealed class ArgumentsReceivedEventArgs(IReadOnlyList<string> args) : EventArgs
{
    public IReadOnlyList<string> Args { get; } = args;
}

/// <summary>Mutex decides who is first; a per-user named pipe forwards the second launch's args.</summary>
public sealed partial class SingleInstance : IDisposable
{
    private const int MaxArgs = 32;
    private const int MaxArgLength = 32 * 1024;

    private readonly Mutex _mutex;
    private readonly string _pipeName;
    private readonly CancellationTokenSource _cts = new();

    public bool IsFirst { get; }
    public event EventHandler<ArgumentsReceivedEventArgs>? ArgumentsReceived;

    public SingleInstance(string appKey)
    {
        string sid = WindowsIdentity.GetCurrent().User?.Value ?? "nouser";
        _mutex = new Mutex(initiallyOwned: false, $@"Local\{appKey}");
        try
        {
            IsFirst = _mutex.WaitOne(0);
        }
        catch (AbandonedMutexException)
        {
            IsFirst = true;   // previous run crashed while holding it; we own it now
        }
        _pipeName = $"{appKey}.{sid}";
    }

    public void ForwardToFirst(string[] args)
    {
        try
        {
            AllowSetForegroundWindow(-1);   // ASFW_ANY: let the first instance bring its window forward
            using var client = new NamedPipeClientStream(".", _pipeName, PipeDirection.Out, PipeOptions.CurrentUserOnly);
            client.Connect(timeout: 3000);
            JsonSerializer.Serialize(client, args);
        }
        catch (Exception ex) when (ex is TimeoutException or IOException)
        {
            // First instance is starting or hung: exit quietly rather than start a second copy.
        }
    }

    public void StartListening() => _ = Task.Run(async () =>
    {
        while (!_cts.IsCancellationRequested)
        {
            try
            {
                await using var server = new NamedPipeServerStream(_pipeName, PipeDirection.In, 1,
                    PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await server.WaitForConnectionAsync(_cts.Token);
                string[] args = await JsonSerializer.DeserializeAsync<string[]>(server, cancellationToken: _cts.Token) ?? [];
                if (args.Length <= MaxArgs && args.All(a => a.Length <= MaxArgLength))
                {
                    ArgumentsReceived?.Invoke(this, new ArgumentsReceivedEventArgs(args));   // raised on a pool thread: marshal to the UI
                }
            }
            catch (OperationCanceledException) { break; }
            catch (Exception ex) when (ex is IOException or JsonException) { /* bad client: keep listening */ }
        }
    });

    public void Dispose()
    {
        _cts.Cancel();
        if (IsFirst) _mutex.ReleaseMutex();   // must run on the thread that acquired it (Main)
        _mutex.Dispose();
        _cts.Dispose();
    }

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool AllowSetForegroundWindow(int dwProcessId);
}

namespace MySolution.Core;

/// <summary>Example of house style: file-scoped namespace, primary constructor, TimeProvider.</summary>
public sealed class Greeter(TimeProvider clock)
{
    public string Greet(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        int hour = clock.GetLocalNow().Hour;
        string part = hour switch { < 12 => "morning", < 18 => "afternoon", _ => "evening" };
        return $"Good {part}, {name}.";
    }
}

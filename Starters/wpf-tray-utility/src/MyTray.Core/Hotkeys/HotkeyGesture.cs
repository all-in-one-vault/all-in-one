using System.Diagnostics.CodeAnalysis;
using System.Globalization;
using System.Runtime.InteropServices;

namespace MyTray.Core.Hotkeys;

/// <summary>Win32 MOD_* values, so the platform layer can pass them straight to RegisterHotKey.</summary>
[Flags]
public enum HotkeyModifiers : uint
{
    None = 0,
    Alt = 0x0001,
    Control = 0x0002,
    Shift = 0x0004,
    Win = 0x0008,
}

/// <summary>A parsed hotkey like "Ctrl+Alt+M". Pure logic, no WPF, fully testable.</summary>
[StructLayout(LayoutKind.Auto)]   // Meziantou MA0008
public readonly record struct HotkeyGesture(HotkeyModifiers Modifiers, uint VirtualKey)
{
    public const uint VkF12 = 0x7B;   // reserved for debuggers: RegisterHotKey docs say don't use it

    public static bool TryParse(string? text, [NotNullWhen(true)] out HotkeyGesture? gesture, out string? error)
    {
        gesture = null;
        error = null;
        if (string.IsNullOrWhiteSpace(text)) { error = "Enter a hotkey such as Ctrl+Alt+M."; return false; }

        string[] parts = text.Split('+', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var mods = HotkeyModifiers.None;
        for (int i = 0; i < parts.Length - 1; i++)
        {
            HotkeyModifiers? m = parts[i].ToUpperInvariant() switch
            {
                "CTRL" or "CONTROL" => HotkeyModifiers.Control,
                "ALT" => HotkeyModifiers.Alt,
                "SHIFT" => HotkeyModifiers.Shift,
                "WIN" or "WINDOWS" => HotkeyModifiers.Win,
                _ => null,
            };
            if (m is null) { error = $"Unknown modifier '{parts[i]}'."; return false; }
            mods |= m.Value;
        }

        if (parts.Length == 0 || !TryParseKey(parts[^1], out uint vk))
        {
            error = "The last part must be a letter, digit, F1–F24 or Space.";
            return false;
        }
        if (vk == VkF12) { error = "F12 is reserved by Windows for debuggers."; return false; }

        bool isHighFunctionKey = vk is >= 0x7C and <= 0x87;   // F13–F24 are safe without modifiers
        if (mods == HotkeyModifiers.None && !isHighFunctionKey)
        {
            error = "Add at least one modifier (Ctrl, Alt, Shift or Win).";
            return false;
        }

        gesture = new HotkeyGesture(mods, vk);
        return true;
    }

    private static bool TryParseKey(string key, out uint vk)
    {
        vk = 0;
        string k = key.ToUpperInvariant();
        if (k.Length == 1 && k[0] is >= 'A' and <= 'Z') { vk = k[0]; return true; }   // VK_A..VK_Z = 'A'..'Z'
        if (k.Length == 1 && k[0] is >= '0' and <= '9') { vk = k[0]; return true; }   // VK_0..VK_9 = '0'..'9'
        if (string.Equals(k, "SPACE", StringComparison.Ordinal)) { vk = 0x20; return true; }
        if (k.Length is 2 or 3 && k[0] == 'F' && int.TryParse(k.AsSpan(1), CultureInfo.InvariantCulture, out int n) && n is >= 1 and <= 24)
        {
            vk = (uint)(0x70 + n - 1);                                                  // VK_F1 = 0x70
            return true;
        }
        return false;
    }

    public override string ToString()
    {
        var parts = new List<string>(5);
        if (Modifiers.HasFlag(HotkeyModifiers.Control)) parts.Add("Ctrl");
        if (Modifiers.HasFlag(HotkeyModifiers.Alt)) parts.Add("Alt");
        if (Modifiers.HasFlag(HotkeyModifiers.Shift)) parts.Add("Shift");
        if (Modifiers.HasFlag(HotkeyModifiers.Win)) parts.Add("Win");
        parts.Add(VirtualKey switch
        {
            0x20 => "Space",
            >= 0x70 and <= 0x87 => $"F{VirtualKey - 0x70 + 1}",
            _ => ((char)VirtualKey).ToString(),
        });
        return string.Join('+', parts);
    }
}

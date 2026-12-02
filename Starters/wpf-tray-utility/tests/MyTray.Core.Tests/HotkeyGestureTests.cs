using MyTray.Core.Hotkeys;

namespace MyTray.Core.Tests;

public sealed class HotkeyGestureTests
{
    [Theory]
    [InlineData("Ctrl+Alt+M", HotkeyModifiers.Control | HotkeyModifiers.Alt, 0x4Du, "Ctrl+Alt+M")]
    [InlineData(" shift + win + 5 ", HotkeyModifiers.Shift | HotkeyModifiers.Win, 0x35u, "Shift+Win+5")]
    [InlineData("Ctrl+F9", HotkeyModifiers.Control, 0x78u, "Ctrl+F9")]
    [InlineData("F13", HotkeyModifiers.None, 0x7Cu, "F13")]
    public void TryParse_Valid(string text, HotkeyModifiers mods, uint vk, string normalised)
    {
        Assert.True(HotkeyGesture.TryParse(text, out HotkeyGesture? g, out _));
        Assert.Equal(mods, g.Value.Modifiers);
        Assert.Equal(vk, g.Value.VirtualKey);
        Assert.Equal(normalised, g.Value.ToString());
    }

    [Theory]
    [InlineData("")]
    [InlineData("M")]            // no modifier
    [InlineData("Ctrl+F12")]     // reserved
    [InlineData("Hyper+M")]      // unknown modifier
    [InlineData("Ctrl+Tab")]     // unsupported key in this template
    public void TryParse_Invalid(string text)
    {
        Assert.False(HotkeyGesture.TryParse(text, out _, out string? error));
        Assert.False(string.IsNullOrEmpty(error));
    }
}

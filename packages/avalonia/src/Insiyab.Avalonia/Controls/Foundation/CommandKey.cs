using Avalonia;
using Avalonia.Input;
using Avalonia.Input.Platform;

namespace Insiyab.Avalonia.Controls;

/// <summary>The keys the library's own shortcuts are held with, by the system: on macOS ⌘ for commands and ⌥ for a word (Avalonia's <c>PlatformHotkeyConfiguration</c>, <c>CommandModifiers</c> and <c>WholeWordTextActionModifiers</c>, read from it, never copied); on an iPad's keyboard the same (Avalonia.iOS leaves its table at Ctrl, so the Apple keys are named here); elsewhere Ctrl, as the library always had it. Written without a Mac or an iPad: untested there.</summary>
internal static class CommandKey
{
    /// <summary>True on the systems whose shortcuts are held with ⌘.</summary>
    internal static bool IsApple => Os.IsMacOS || Os.IsIOS;

    private static PlatformHotkeyConfiguration? Table => Application.Current?.PlatformSettings?.HotkeyConfiguration;

    /// <summary>The command key: ⌘ (Meta) on macOS, iOS and iPadOS; Ctrl elsewhere.</summary>
    internal static KeyModifiers Modifier =>
        !IsApple ? KeyModifiers.Control
        : Os.IsMacOS && Table?.CommandModifiers is { } mac && mac != KeyModifiers.None ? mac
        : KeyModifiers.Meta;

    /// <summary>The key that moves by a word: ⌥ (Alt) on macOS, iOS and iPadOS; Ctrl elsewhere.</summary>
    internal static KeyModifiers Word =>
        !IsApple ? KeyModifiers.Control
        : Os.IsMacOS && Table?.WholeWordTextActionModifiers is { } mac && mac != KeyModifiers.None ? mac
        : KeyModifiers.Alt;

    /// <summary>The default gestures of a shortcut on <paramref name="key"/>: ⌘ with it on Apple systems (Ctrl there is a key of its own: Ctrl+K deletes to the line's end in a Mac text field); Ctrl or the Windows key with it elsewhere, as before.</summary>
    internal static KeyGesture[] Gestures(Key key) =>
        IsApple ? [new KeyGesture(key, Modifier)] : [new KeyGesture(key, KeyModifiers.Control), new KeyGesture(key, KeyModifiers.Meta)];

    /// <summary>Whether a key's modifiers hold the command key: ⌘ on Apple systems; Ctrl or the Windows key elsewhere, as the library always took them.</summary>
    internal static bool Held(KeyModifiers modifiers) =>
        IsApple ? (modifiers & Modifier) != 0 : (modifiers & (KeyModifiers.Control | KeyModifiers.Meta)) != 0;
}

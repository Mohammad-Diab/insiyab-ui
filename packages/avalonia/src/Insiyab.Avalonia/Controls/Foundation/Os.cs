using System.Runtime.Versioning;

namespace Insiyab.Avalonia.Controls;

internal enum OsKind
{
    Windows,
    MacOS,
    Linux,
    Android,
    Browser,
    IOS,
}

/// <summary>The system the library runs on, asked in one place so the tests can stand in another one.</summary>
internal static class Os
{
    internal static OsKind? Fake { get; set; }

    [SupportedOSPlatformGuard("windows")]
    public static bool IsWindows => Fake is { } f ? f == OsKind.Windows : OperatingSystem.IsWindows();

    [SupportedOSPlatformGuard("macos")]
    public static bool IsMacOS => Fake is { } f ? f == OsKind.MacOS : OperatingSystem.IsMacOS();

    [SupportedOSPlatformGuard("linux")]
    public static bool IsLinux => Fake is { } f ? f == OsKind.Linux : OperatingSystem.IsLinux();

    [SupportedOSPlatformGuard("android")]
    public static bool IsAndroid => Fake is { } f ? f == OsKind.Android : OperatingSystem.IsAndroid();

    /// <summary>iOS and iPadOS (Mac Catalyst too, which .NET counts as iOS).</summary>
    [SupportedOSPlatformGuard("ios")]
    public static bool IsIOS => Fake is { } f ? f == OsKind.IOS : OperatingSystem.IsIOS();

    /// <summary>A phone or a tablet, used by a finger from the start: Android, iOS and iPadOS (Mac Catalyst has a mouse).</summary>
    public static bool IsMobile => IsAndroid || (IsIOS && !OperatingSystem.IsMacCatalyst());
}

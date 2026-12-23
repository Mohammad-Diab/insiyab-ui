using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using System.Text;

namespace Insiyab.Avalonia.Controls;

/// <summary>The few Apple calls the library makes itself, as plain C (the Objective-C runtime and UIKit's C functions): no bindings, nothing loaded until a call is made on macOS or iOS. Every caller checks the system first and catches a failure. Written without a Mac: untested.</summary>
internal static unsafe class AppleNative
{
    private const string Objc = "/usr/lib/libobjc.A.dylib";
    private const string UIKit = "/System/Library/Frameworks/UIKit.framework/UIKit";

    /// <summary>NSSize / CGSize: two doubles on every Mac and iPad .NET runs on (64-bit).</summary>
    [StructLayout(LayoutKind.Sequential)]
    internal struct CGSize(double width, double height)
    {
        public double Width = width;
        public double Height = height;
    }

    [DllImport(Objc)] private static extern nint objc_getClass(byte* name);
    [DllImport(Objc)] private static extern nint sel_registerName(byte* name);
    [DllImport(Objc, EntryPoint = "objc_msgSend")] private static extern nint Send(nint receiver, nint selector);
    [DllImport(Objc, EntryPoint = "objc_msgSend")] private static extern nint Send(nint receiver, nint selector, nint argument);
    [DllImport(Objc, EntryPoint = "objc_msgSend")] private static extern byte SendBool(nint receiver, nint selector);
    [DllImport(Objc, EntryPoint = "objc_msgSend")] private static extern byte SendBool(nint receiver, nint selector, nint argument);
    [DllImport(Objc, EntryPoint = "objc_msgSend")] private static extern void SendSize(nint receiver, nint selector, CGSize size);

    // UIAccessibility.IsReduceMotionEnabled is this C function
    [DllImport(UIKit)] private static extern byte UIAccessibilityIsReduceMotionEnabled();

    /// <summary>macOS: System Settings → Accessibility → Display → Reduce motion (<c>NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion</c>, macOS 10.12 and later).</summary>
    [SupportedOSPlatform("macos")]
    internal static bool MacReducesMotion()
    {
        var workspace = Send(Class("NSWorkspace"), Selector("sharedWorkspace"));
        var ask = Selector("accessibilityDisplayShouldReduceMotion");
        return workspace != 0 && SendBool(workspace, Selector("respondsToSelector:"), ask) != 0 && SendBool(workspace, ask) != 0;
    }

    /// <summary>iOS and iPadOS: Settings → Accessibility → Motion → Reduce Motion.</summary>
    [SupportedOSPlatform("ios")]
    internal static bool IosReducesMotion() => UIAccessibilityIsReduceMotionEnabled() != 0;

    /// <summary>What a double-click on a Mac window's title bar does, from System Settings → Desktop &amp; Dock («Double-click a window's title bar to»): the global <c>AppleActionOnDoubleClick</c> default ("Maximize" for zoom, "Fill" on macOS 15, "Minimize", "None"); without it, the older <c>AppleMiniaturizeOnDoubleClick</c> switch; else zoom, the system's default.</summary>
    [SupportedOSPlatform("macos")]
    internal static MacDoubleClick MacTitleBarDoubleClick()
    {
        var defaults = Send(Class("NSUserDefaults"), Selector("standardUserDefaults"));
        if (defaults == 0) return MacDoubleClick.Zoom;
        var action = WithString("AppleActionOnDoubleClick", key => ReadString(Send(defaults, Selector("stringForKey:"), key)));
        if (action is not null) return TitleBarAction(action);
        return WithString("AppleMiniaturizeOnDoubleClick", key => SendBool(defaults, Selector("boolForKey:"), key) != 0) ? MacDoubleClick.Minimize : MacDoubleClick.Zoom;
    }

    /// <summary>The action an <c>AppleActionOnDoubleClick</c> value names; an unknown one zooms, the system's default.</summary>
    internal static MacDoubleClick TitleBarAction(string value) => value switch
    {
        "Minimize" => MacDoubleClick.Minimize,
        "None" => MacDoubleClick.Nothing,
        _ => MacDoubleClick.Zoom,
    };

    /// <summary>A window's content keeps <paramref name="aspect"/> (width over height) while the person resizes it (<c>NSWindow.contentAspectRatio</c>); 0 lets any shape through again (<c>contentResizeIncrements</c> of 1 × 1, which Apple documents as replacing the ratio).</summary>
    [SupportedOSPlatform("macos")]
    internal static void SetContentAspect(nint nsWindow, double aspect)
    {
        if (nsWindow == 0) return;
        if (aspect > 0) SendSize(nsWindow, Selector("setContentAspectRatio:"), new CGSize(aspect * 1000, 1000));
        else SendSize(nsWindow, Selector("setContentResizeIncrements:"), new CGSize(1, 1));
    }

    private static T WithString<T>(string text, Func<nint, T> use)
    {
        nint value;
        fixed (byte* utf8 = Encoding.UTF8.GetBytes(text + "\0"))
            value = Send(Send(Class("NSString"), Selector("alloc")), Selector("initWithUTF8String:"), (nint)utf8);
        try
        {
            return use(value);
        }
        finally
        {
            if (value != 0) Send(value, Selector("release"));
        }
    }

    private static string? ReadString(nint nsString) => nsString == 0 ? null : Marshal.PtrToStringUTF8(Send(nsString, Selector("UTF8String")));

    private static nint Class(string name)
    {
        fixed (byte* utf8 = Encoding.UTF8.GetBytes(name + "\0"))
            return objc_getClass(utf8);
    }

    private static nint Selector(string name)
    {
        fixed (byte* utf8 = Encoding.UTF8.GetBytes(name + "\0"))
            return sel_registerName(utf8);
    }
}

/// <summary>What a double-click on a Mac window's title bar does, by the person's own setting.</summary>
internal enum MacDoubleClick
{
    Zoom,
    Minimize,
    Nothing,
}

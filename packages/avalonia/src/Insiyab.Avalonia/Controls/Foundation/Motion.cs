using System.Runtime.InteropServices;
using Avalonia;
using Avalonia.Animation.Easings;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Controls.Primitives;
using Avalonia.Interactivity;

namespace Insiyab.Avalonia.Controls;

/// <summary>The web's «تخفيف المؤثرات» (<c>data-ins-fx="off"</c>) together with the system's reduced motion (Windows' animations off, Android's "Remove animations", a Linux desktop's animations off, Reduce motion on macOS, iOS and iPadOS): while a window is still, hovers and presses lose their movement and keep their colour (a released press holds it a moment, <see cref="PressHold"/>), and motion run from code is skipped. A still window carries <c>:ins-still</c>.</summary>
public static class Motion
{
    /// <summary>The pseudo-class a TopLevel carries while it is still.</summary>
    public const string StillPseudoClass = ":ins-still";

    /// <summary>On a TopLevel: true turns its effects off, the app's own preference whatever the system says.</summary>
    public static readonly AttachedProperty<bool> StillProperty =
        AvaloniaProperty.RegisterAttached<TopLevel, bool>("Still", typeof(Motion));

    private static bool? s_system;
    private static bool _registered;
    private static bool s_watchingReturn;
    private static readonly List<WeakReference<TopLevel>> s_tops = [];

    public static bool GetStill(TopLevel top) => top.GetValue(StillProperty);
    public static void SetStill(TopLevel top, bool value) => top.SetValue(StillProperty, value);

    /// <summary>Whether the system asks for less motion: Windows' "Show animations in Windows" turned off, Android's animator duration scale at 0 ("Remove animations"), on Linux the desktop portal's reduced-motion, GNOME's animations turned off or KDE's animation speed at "Instant" (read without waiting; followed while the app runs), or Reduce motion in the accessibility settings of macOS, iOS and iPadOS (read again each time the app comes back to the front). False on other systems.</summary>
    public static bool SystemReducesMotion => SystemOverride ?? (s_system ??= ReadSystem());

    // Tests stand in for the system setting.
    internal static bool? SystemOverride { get; set; }

    /// <summary>Whether motion should be skipped where this visual is: its window is still, or the system reduces motion.</summary>
    public static bool IsStill(Visual? visual) =>
        SystemReducesMotion || (OverlayHost.Top(visual) is { } top && GetStill(top));

    /// <summary>Raised on the UI thread when the system's setting changed while the app runs and the library saw it (on Linux, the desktop portal said so; on macOS, iOS and iPadOS, the app came back to the front with the setting changed); every window has followed already.</summary>
    public static event EventHandler? SystemChanged;

    /// <summary>Reads the system setting again, after the user changed it, and updates the given windows.</summary>
    public static void Refresh(params TopLevel[] tops)
    {
        s_system = null;
        foreach (var top in tops) Update(top);
    }

    // Linux: the desktop portal told of a change; macOS, iOS: the app came back to the front (on the UI thread)
    internal static void SystemSettingChanged()
    {
        var before = s_system;
        s_system = null;
        if (SystemReducesMotion == before) return;
        UpdateAll();
        SystemChanged?.Invoke(null, EventArgs.Empty);
    }

    internal static void Register()
    {
        if (_registered) return;
        _registered = true;
        PressHold.Register();
        StillProperty.Changed.AddClassHandler<TopLevel>((top, _) => Update(top));
        Control.LoadedEvent.AddClassHandler<TopLevel>((top, _) =>
        {
            Remember(top);
            WatchReturn();
            Update(top);
        });
    }

    // A setting changed while the app was away is read again when it comes back. Apple systems change it in their Settings app, so the app is always away then (Avalonia raises the return as Background: applicationDidBecomeActive on macOS and iOS); there a change also raises SystemChanged, as Linux's does.
    private static void WatchReturn()
    {
        var apple = Os.IsMacOS || Os.IsIOS;
        if (s_watchingReturn || !(Os.IsAndroid || apple) || Application.Current?.TryGetFeature<IActivatableLifetime>() is not { } life) return;
        s_watchingReturn = true;
        life.Activated += (_, e) =>
        {
            if (e.Kind != ActivationKind.Background) return;
            if (apple) SystemSettingChanged();
            else Refresh([.. Tops()]);
        };
    }

    private static void Remember(TopLevel top)
    {
        s_tops.RemoveAll(w => !w.TryGetTarget(out var t) || t == top);
        s_tops.Add(new WeakReference<TopLevel>(top));
    }

    // The TopLevels shown so far that are still alive.
    internal static IEnumerable<TopLevel> Tops()
    {
        foreach (var w in s_tops.ToArray())
            if (w.TryGetTarget(out var top)) yield return top;
    }

    // After the app-wide effects change.
    internal static void UpdateAll()
    {
        foreach (var top in Tops()) Update(top);
    }

    internal static void Update(TopLevel top)
    {
        var still = IsStill(top);
        ((IPseudoClasses)top.Classes).Set(StillPseudoClass, still);
        if (still) top.SetValue(ClassTheme.StillProperty, true);
        else top.ClearValue(ClassTheme.StillProperty);
        var light = InsiyabTheme.Effects == EffectsLevel.Light;
        ((IPseudoClasses)top.Classes).Set(InsiyabTheme.LightEffectsPseudoClass, light);
        StillShadows.Set(top, still ? ShadowMode.Flat : light ? ShadowMode.Simple : ShadowMode.Full);
    }

    /// <summary>Whether the effects are light where this visual is (<see cref="InsiyabTheme.Effects"/>).</summary>
    internal static bool IsLight(Visual? visual) => InsiyabTheme.Effects == EffectsLevel.Light;

    /// <summary>The longest fade a still window keeps (the light-feedback rule: effects off remove movement, never a short colour or opacity fade): a menu, an entrance's fade part, an icon's cross-fade and a chart's fades come in over this, with no movement.</summary>
    internal static readonly TimeSpan StillFade = TimeSpan.FromMilliseconds(150);

    // The motion tokens, read where the control is so a theme can retime them.
    internal static TimeSpan Enter(Control at) => Time(at, "InsTEnter", 280);
    internal static TimeSpan Exit(Control at) => Time(at, "InsTExit", 180);
    internal static TimeSpan Pop(Control at) => Time(at, "InsTPop", 220);
    internal static TimeSpan Base(Control at) => Time(at, "InsTBase", 250);

    internal static Easing Ease(Control at) =>
        at.TryFindResource("InsEase", at.ActualThemeVariant, out var value) && value is Easing easing ? easing : new SplineEasing(0.22, 1, 0.36, 1);

    private static TimeSpan Time(Control at, string key, int fallback) =>
        at.TryFindResource(key, at.ActualThemeVariant, out var value) && value is TimeSpan time ? time : TimeSpan.FromMilliseconds(fallback);

    private static bool ReadSystem()
    {
        if (Os.IsAndroid) return AndroidDevice.AnimatorScale == 0;
        if (Os.IsLinux) return OperatingSystem.IsLinux() && LinuxMotion.Read();
        if (Os.IsMacOS || Os.IsIOS) return ReadApple();
        if (!Os.IsWindows) return false;
        try { return SystemParametersInfo(SpiGetClientAreaAnimation, 0, out var on, 0) != 0 && on == 0; }
        catch (Exception) { return false; }
    }

    // macOS: NSWorkspace's accessibilityDisplayShouldReduceMotion; iOS and iPadOS: UIAccessibilityIsReduceMotionEnabled. Written without a Mac or an iPad: untested.
    private static bool ReadApple()
    {
        try
        {
            if (OperatingSystem.IsMacOS()) return AppleNative.MacReducesMotion();
            if (OperatingSystem.IsIOS()) return AppleNative.IosReducesMotion();
        }
        catch (Exception)
        {
        }
        return false;
    }

    private const uint SpiGetClientAreaAnimation = 0x1042;

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW")]
    private static extern int SystemParametersInfo(uint action, uint param, out int value, uint winIni);
}

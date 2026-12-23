using System.Globalization;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Data.Converters;
using Avalonia.Media;
using Avalonia.Media.Transformation;

namespace Insiyab.Avalonia.Controls;

/// <summary>What the shell's containers hand down to its parts: the split view's states, the brand island and the screen's brand block, whether the brand link is under the pointer, and what its themes switch on.</summary>
internal static class ShellLook
{
    /// <summary>Set by a split view: its content and pane parts take their split-view insets.</summary>
    public static readonly AttachedProperty<bool> InSplitViewProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("InSplitView", typeof(ShellLook), inherits: true);

    /// <summary>Set by a split view whose pane is closed.</summary>
    public static readonly AttachedProperty<bool> ClosedProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("Closed", typeof(ShellLook), inherits: true);

    /// <summary>Set by a split view that is a drawer.</summary>
    public static readonly AttachedProperty<bool> OverlayProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("Overlay", typeof(ShellLook), inherits: true);

    /// <summary>Set by a split view at phone width: the bar tightens and the brand goes.</summary>
    public static readonly AttachedProperty<bool> NarrowProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("Narrow", typeof(ShellLook), inherits: true);

    /// <summary>Set by a split view at the narrowest width: the line under the title goes.</summary>
    public static readonly AttachedProperty<bool> XNarrowProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("XNarrow", typeof(ShellLook), inherits: true);

    /// <summary>Set on a top bar's grid while its parts do not fit at their full width (<see cref="TopbarColumns"/>), 0 to 4: 1 the account island shows its picture alone (<c>.island.folds</c>), the title's second line and the brand go; 2 the back and status islands show their mark alone (<c>.island.folds-last</c>); 3 an island marked <c>.folds-away</c> goes, and the gaps, the title's side room and the caption island tighten; 4 an island marked <c>.folds-away-last</c> goes (only where step 3 was not enough). Then the title takes what is left.</summary>
    public static readonly AttachedProperty<int> FoldProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, int>("Fold", typeof(ShellLook), inherits: true);

    /// <summary>Set by the brand island of the top bar: its mark is the small one and its row runs horizontally.</summary>
    public static readonly AttachedProperty<bool> InBrandProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("InBrand", typeof(ShellLook), inherits: true);

    /// <summary>Set by the brand block of a screen: its mark is the large one.</summary>
    public static readonly AttachedProperty<bool> InScreenBrandProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("InScreenBrand", typeof(ShellLook), inherits: true);

    /// <summary>Set by a brand link under the pointer: its mark tilts.</summary>
    public static readonly AttachedProperty<bool> HotProperty =
        AvaloniaProperty.RegisterAttached<StyledElement, bool>("Hot", typeof(ShellLook), inherits: true);

    /// <summary>On a ListBox whose template has a <c>Canvas#PART_Flight</c>: a change of selection flies the marker from the old item to the new one. Set by the <c>shell-nav</c> theme.</summary>
    public static readonly AttachedProperty<bool> FlyMarkerProperty =
        AvaloniaProperty.RegisterAttached<ListBox, bool>("FlyMarker", typeof(ShellLook));

    /// <summary>On a title island: it fades and settles in when it arrives and again each time its <c>TextBlock.shell-title</c> or its content changes (the web's <c>ins-island-in</c> on every page). Set by the topbar theme.</summary>
    public static readonly AttachedProperty<bool> EntersProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("Enters", typeof(ShellLook));

    /// <summary>On a title bar drag area (<see cref="TitleBar.IsDragAreaProperty"/>), set by the library on macOS only: the area lies under the window's traffic lights (the system keeps them at the window's top left in both directions), so its theme leaves them room (<c>.topbar</c> at its left end, <c>.shell-brand</c> above it). Never set elsewhere, nor in full screen, where macOS hides the lights with its own bar.</summary>
    public static readonly AttachedProperty<bool> UnderLightsProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("UnderLights", typeof(ShellLook));

    /// <summary>On a back island (<c>.island.back</c>, set by the topbar's styles): while it shows, the brand island of its zone yields its place to it.</summary>
    public static readonly AttachedProperty<bool> BackProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("Back", typeof(ShellLook));

    /// <summary>On a brand island while a back island of its zone shows: it hides (the topbar's styles), and enters again when the back island goes.</summary>
    public static readonly AttachedProperty<bool> YieldedProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("Yielded", typeof(ShellLook));

    /// <summary>Turns a SplitView's OpenPaneLength into the drawer's closed offset, a little past its own width.</summary>
    public static IValueConverter DrawerOffset { get; } = new FuncValueConverter<double, ITransform>(len =>
        TransformOperations.Parse(string.Create(CultureInfo.InvariantCulture, $"translateX({-(len + 16)}px)")));

    /// <summary>The same offset for a pane placed on the end side, which slides out the other way.</summary>
    public static IValueConverter DrawerOffsetEnd { get; } = new FuncValueConverter<double, ITransform>(len =>
        TransformOperations.Parse(string.Create(CultureInfo.InvariantCulture, $"translateX({len + 16}px)")));

    static ShellLook()
    {
        FlyMarkerProperty.Changed.AddClassHandler<ListBox>(Shell.FlyMarkerChanged);
        EntersProperty.Changed.AddClassHandler<Control>(Shell.EntersChanged);
        BackProperty.Changed.AddClassHandler<Control>(Shell.BackChanged);
    }

    public static bool GetUnderLights(Control control) => control.GetValue(UnderLightsProperty);
    public static void SetUnderLights(Control control, bool value) => control.SetValue(UnderLightsProperty, value);
    public static bool GetInSplitView(StyledElement element) => element.GetValue(InSplitViewProperty);
    public static void SetInSplitView(StyledElement element, bool value) => element.SetValue(InSplitViewProperty, value);
    public static bool GetClosed(StyledElement element) => element.GetValue(ClosedProperty);
    public static void SetClosed(StyledElement element, bool value) => element.SetValue(ClosedProperty, value);
    public static bool GetOverlay(StyledElement element) => element.GetValue(OverlayProperty);
    public static void SetOverlay(StyledElement element, bool value) => element.SetValue(OverlayProperty, value);
    public static bool GetNarrow(StyledElement element) => element.GetValue(NarrowProperty);
    public static void SetNarrow(StyledElement element, bool value) => element.SetValue(NarrowProperty, value);
    public static bool GetXNarrow(StyledElement element) => element.GetValue(XNarrowProperty);
    public static void SetXNarrow(StyledElement element, bool value) => element.SetValue(XNarrowProperty, value);
    public static int GetFold(StyledElement element) => element.GetValue(FoldProperty);
    public static void SetFold(StyledElement element, int value) => element.SetValue(FoldProperty, value);
    public static bool GetInBrand(StyledElement element) => element.GetValue(InBrandProperty);
    public static void SetInBrand(StyledElement element, bool value) => element.SetValue(InBrandProperty, value);
    public static bool GetInScreenBrand(StyledElement element) => element.GetValue(InScreenBrandProperty);
    public static void SetInScreenBrand(StyledElement element, bool value) => element.SetValue(InScreenBrandProperty, value);
    public static bool GetHot(StyledElement element) => element.GetValue(HotProperty);
    public static void SetHot(StyledElement element, bool value) => element.SetValue(HotProperty, value);
    public static bool GetFlyMarker(ListBox list) => list.GetValue(FlyMarkerProperty);
    public static void SetFlyMarker(ListBox list, bool value) => list.SetValue(FlyMarkerProperty, value);
    public static bool GetEnters(Control control) => control.GetValue(EntersProperty);
    public static bool GetBack(Control control) => control.GetValue(BackProperty);
    public static void SetBack(Control control, bool value) => control.SetValue(BackProperty, value);
    public static bool GetYielded(Control control) => control.GetValue(YieldedProperty);
    public static void SetYielded(Control control, bool value) => control.SetValue(YieldedProperty, value);
    public static void SetEnters(Control control, bool value) => control.SetValue(EntersProperty, value);
}

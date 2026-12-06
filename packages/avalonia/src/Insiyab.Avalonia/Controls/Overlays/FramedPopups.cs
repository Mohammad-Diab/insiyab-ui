using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.LogicalTree;
using Avalonia.VisualTree;

namespace Insiyab.Avalonia.Controls;

/// <summary>The popups Avalonia places itself (a tooltip, a date picker's calendar, the bell's card, a tags input's list, any Popup with a placement of its own) in a window that draws its own frame on Linux (WindowFrame). The frame keeps the window's layers inside its see-through shadow margin, and Avalonia gives a popup's anchor in the window's coordinates but sets it in the layer's, so each stood off its place by the margin and could reach past the visible edge, where the frame cuts it. Each time Avalonia sets such a popup's place, it is moved back by the layer's corner and kept inside the layer (the visible frame): where Avalonia left room it is exactly where it should be; where Avalonia slid it to the far edge it stays flush there, whole. The library's own pops (PopMenu, PopCard, their submenus and selects, <see cref="PlacementMode.Custom"/>) place themselves inside the frame already and are left alone. A window with no margin (Windows, macOS, a maximised one) is never touched.</summary>
internal static class FramedPopups
{
    /// <summary>A popup the library places itself inside the frame (its offsets already count the layer's corner): never moved here.</summary>
    public static readonly AttachedProperty<bool> OwnPlaceProperty =
        AvaloniaProperty.RegisterAttached<Popup, bool>("OwnPlace", typeof(FramedPopups));

    public static void SetOwnPlace(Popup popup, bool value) => popup.SetValue(OwnPlaceProperty, value);

    private static bool _on;
    private static bool _moving;

    /// <summary>Hears every overlay popup's place from now on (once).</summary>
    public static void Init()
    {
        if (_on) return;
        _on = true;
        Canvas.LeftProperty.Changed.AddClassHandler<OverlayPopupHost>((host, _) => Keep(host, horizontal: true));
        Canvas.TopProperty.Changed.AddClassHandler<OverlayPopupHost>((host, _) => Keep(host, horizontal: false));
    }

    // Avalonia sets the two axes one after the other: each is moved back once, when Avalonia sets it
    private static void Keep(OverlayPopupHost host, bool horizontal)
    {
        if (_moving || host.GetVisualParent() is not Visual layer || OverlayHost.Top(host) is not { } top) return;
        if ((host.Content as ILogical)?.LogicalParent is Popup popup && (popup.Placement == PlacementMode.Custom || popup.GetValue(OwnPlaceProperty))) return;
        if (layer.TranslatePoint(default, top) is not { } a || layer.TranslatePoint(new Point(layer.Bounds.Width, layer.Bounds.Height), top) is not { } b) return;
        var corner = new Point(Math.Min(a.X, b.X), Math.Min(a.Y, b.Y));
        if (corner == default) return; // no frame round the layer: Avalonia's place is right
        var size = host.DesiredSize;
        _moving = true;
        try
        {
            if (horizontal)
                Canvas.SetLeft(host, Place(Canvas.GetLeft(host), corner.X, layer.Bounds.Width, size.Width));
            else
                Canvas.SetTop(host, Place(Canvas.GetTop(host), corner.Y, layer.Bounds.Height, size.Height));
        }
        finally
        {
            _moving = false;
        }
    }

    /// <summary>One axis: <paramref name="at"/> is Avalonia's place in the layer, worked out from an anchor in the window's coordinates (<paramref name="corner"/> too far); the place is moved back by the corner and kept inside the layer's <paramref name="room"/>. Avalonia's slide to the far edge (its place exactly there) is kept.</summary>
    internal static double Place(double at, double corner, double room, double size)
    {
        if (double.IsNaN(at)) return at;
        var far = Math.Max(0, room - size);
        if (size > 0 && Math.Abs(at - far) < 0.5) return far;
        return Math.Clamp(at - corner, 0, size > 0 ? far : Math.Max(0, room));
    }
}

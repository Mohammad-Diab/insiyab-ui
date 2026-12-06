using Avalonia.Animation;
using Avalonia.Media;

namespace Insiyab.Avalonia.Controls;

/// <summary>The library's shadow transition: a shadow one end lacks is that end's own shadow made clear, so a surface with no shadow at rest grows its lifted shadow through the whole fade. Avalonia's own <see cref="BoxShadowsTransition"/> keeps the old number of shadows until the very end: from none it draws nothing for the whole duration and the shadow pops in at the last frame (a hoverable inner tile's border turned light first, its shadow came only after). Offsets, blur and spread meet linearly, colours in premultiplied colour (as <see cref="BrushFade"/>); an inset shadow only ever meets an inset one (else it switches halfway).</summary>
public class ShadowFade : InterpolatingTransitionBase<BoxShadows>
{
    protected override BoxShadows Interpolate(double progress, BoxShadows from, BoxShadows to)
    {
        if (progress >= 1)
            return to;
        if (progress <= 0)
            return from;
        var count = Math.Max(from.Count, to.Count);
        if (count == 0)
            return default;
        var mixed = new BoxShadow[count];
        for (var i = 0; i < count; i++)
        {
            var a = i < from.Count ? from[i] : Clear(to[i]);
            var b = i < to.Count ? to[i] : Clear(from[i]);
            mixed[i] = a.IsInset == b.IsInset ? Mix(progress, a, b) : progress < 0.5 ? a : b;
        }
        return new BoxShadows(mixed[0], mixed[1..]);
    }

    // the same shadow with no colour: where a shadow fades in from, or out to
    private static BoxShadow Clear(BoxShadow s) => s with { Color = Color.FromArgb(0, s.Color.R, s.Color.G, s.Color.B) };

    private static BoxShadow Mix(double p, BoxShadow a, BoxShadow b) => new()
    {
        OffsetX = Lerp(a.OffsetX, b.OffsetX, p),
        OffsetY = Lerp(a.OffsetY, b.OffsetY, p),
        Blur = Lerp(a.Blur, b.Blur, p),
        Spread = Lerp(a.Spread, b.Spread, p),
        Color = MixColour(p, a.Color, b.Color),
        IsInset = b.IsInset,
    };

    private static double Lerp(double a, double b, double p) => a + (b - a) * p;

    private static Color MixColour(double p, Color from, Color to)
    {
        var (fa, ta) = (from.A / 255.0, to.A / 255.0);
        var alpha = Lerp(fa, ta, p);
        if (alpha <= 0)
            return Color.FromArgb(0, to.R, to.G, to.B);
        byte Channel(byte x, byte y) => (byte)Math.Clamp(Math.Round(Lerp(x * fa, y * ta, p) / alpha), 0, 255);
        return Color.FromArgb((byte)Math.Round(alpha * 255), Channel(from.R, to.R), Channel(from.G, to.G), Channel(from.B, to.B));
    }
}

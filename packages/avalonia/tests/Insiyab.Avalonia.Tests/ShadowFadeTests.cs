using Avalonia.Media;
using Insiyab.Avalonia.Controls;

namespace Insiyab.Avalonia.Tests;

// A hoverable surface with no shadow at rest (glass-inner) grows its lifted shadow through the whole fade, never only at its last frame.
public class ShadowFadeTests
{
    private sealed class Probe : ShadowFade
    {
        public BoxShadows At(double p, BoxShadows from, BoxShadows to) => Interpolate(p, from, to);
    }

    private static readonly BoxShadows Lifted = BoxShadows.Parse("0 8 24 0 #40000000, inset 0 1 0 0 #80FFFFFF");

    [Fact]
    public void A_shadow_from_none_grows_from_the_first_frame_and_ends_as_the_target()
    {
        var probe = new Probe();
        var early = probe.At(0.3, default, Lifted);
        Assert.Equal(2, early.Count);
        Assert.InRange(early[0].Color.A, 1, 0x40 - 1);       // on its way in: some, not all
        Assert.True(early[1].IsInset);
        var later = probe.At(0.7, default, Lifted);
        Assert.True(later[0].Color.A > early[0].Color.A);
        Assert.Equal(Lifted, probe.At(1, default, Lifted));
    }

    [Fact]
    public void A_shadow_to_none_fades_out_and_shadows_alike_meet_linearly()
    {
        var probe = new Probe();
        var going = probe.At(0.5, Lifted, default);
        Assert.Equal(2, going.Count);
        Assert.InRange(going[0].Color.A, 0x10, 0x30);
        var a = BoxShadows.Parse("0 2 4 0 #20000000");
        var b = BoxShadows.Parse("0 10 20 0 #20000000");
        var mid = probe.At(0.5, a, b)[0];
        Assert.Equal((6.0, 12.0, (byte)0x20), (mid.OffsetY, mid.Blur, mid.Color.A));
    }
}

using Avalonia.Controls;
using Avalonia.Headless.XUnit;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.VisualTree;
using Insiyab.Avalonia.Controls;

using static Insiyab.Avalonia.Tests.Ui;

namespace Insiyab.Avalonia.Tests;

// On Windows every template's shadow part is blurred whole in its own cache: Avalonia's Windows renderer drew a dark line in a button's shadow tail where the edge of a neighbour's redrawn part cut it while that neighbour's hover shadow eased (reproduced on the real renderer only, not headless).
public class ShadowCacheTests
{
    [AvaloniaFact]
    public void On_windows_every_shadow_part_is_drawn_from_its_own_cache_and_a_surface_with_content_is_not()
    {
        Assert.True(Os.IsWindows);
        var primary = new Button { Classes = { "primary", "sm" }, Content = "انضم" };
        var plain = new Button { Content = "إلغاء" };
        var split = new SplitButton { Classes = { "primary" }, Content = "انضم" };
        var field = new TextBox { Text = "نص" };
        var card = new Border { Classes = { "card" }, Child = new TextBlock { Text = "بطاقة" } };
        Show(new StackPanel { Spacing = 12, Children = { primary, plain, split, field, card } }, FlowDirection.RightToLeft);
        Settle();

        foreach (var control in new Control[] { primary, plain, split, field })
        {
            var shadows = control.GetVisualDescendants().OfType<TemplateBorder>().Where(b => b.Name == "PART_Shadow").ToList();
            Assert.NotEmpty(shadows);
            Assert.All(shadows, s => Assert.IsType<BitmapCache>(s.CacheMode));
        }
        // the primary button's shadow is still drawn (the cache holds it): its rest shadow is the brand's
        Assert.NotEqual(default, primary.GetVisualDescendants().OfType<TemplateBorder>().First(b => b.Name == "PART_Shadow").BoxShadow);
        // a surface with content keeps no cache (it would redraw its whole content into it on every change)
        Assert.Null(card.CacheMode);
    }

    [AvaloniaFact]
    public void Off_windows_no_cache_is_added()
    {
        Os.Fake = OsKind.Android;
        try
        {
            var styles = new Styles();
            ShadowCache.Register(styles);
            Assert.Empty(styles);
        }
        finally
        {
            Os.Fake = null;
        }
    }
}

using System.Diagnostics;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Headless.XUnit;
using Avalonia.Input;
using Avalonia.Layout;
using Avalonia.Media;
using Avalonia.Media.Imaging;
using Avalonia.Threading;
using Insiyab.Avalonia.Controls;
using static Insiyab.Avalonia.Tests.Ui;

namespace Insiyab.Avalonia.Tests;

// The sidebar's marker settles once: the bar flies to the chosen link and stays where it landed while the pointer leaves, comes back or presses. (It rode the hover's 2px nudge: chosen under the pointer, it landed nudged, then slid back 2px once the pointer left, after its flight had ended.)
public class ShellMarkerHoverTests
{
    private static ListBox Nav()
    {
        ListBoxItem Link(string text) => new()
        {
            Content = new StackPanel { Orientation = Orientation.Horizontal, Children = { new Icon { Data = Geometry.Parse("M0,0 L24,24") }, new TextBlock { Text = text } } },
        };
        return new ListBox
        {
            Classes = { "shell-nav" },
            Items = { new ListBoxItem { Classes = { "shell-group" }, Content = "يومي" }, Link("الرئيسية"), Link("التقويم"), Link("البريد") },
            SelectedIndex = 1,
        };
    }

    // The bar's start edge in the window's units: the real marker once landed, the stand-in while it flies.
    private static double Edge(Control bar, Window w) => new Rect(bar.Bounds.Size).TransformToAABB(bar.TransformToVisual(w)!.Value).Left;

    // Pumps frames for a while and returns the farthest the edge went from where it was.
    private static double Drift(Window w, Func<double> edge, double from, int ms, Action<long>? each = null)
    {
        var most = 0d;
        var clock = Stopwatch.StartNew();
        while (clock.ElapsedMilliseconds < ms)
        {
            w.InvalidateVisual();
            Dispatcher.UIThread.RunJobs();
            AvaloniaHeadlessPlatform.ForceRenderTimerTick();
            most = Math.Max(most, Math.Abs(edge() - from));
            each?.Invoke(clock.ElapsedMilliseconds);
            Thread.Sleep(8);
        }
        return most;
    }

    private static void Shot(Window w, string name)
    {
        w.InvalidateVisual();
        Dispatcher.UIThread.RunJobs();
        AvaloniaHeadlessPlatform.ForceRenderTimerTick();
        w.CaptureRenderedFrame()?.Save(Path.Combine(ShotsDir(), name + ".png"), PngBitmapEncoderOptions.Default);
    }

    [AvaloniaTheory]
    [InlineData(FlowDirection.RightToLeft)]
    [InlineData(FlowDirection.LeftToRight)]
    public void The_marker_lands_where_it_stays_and_hover_or_press_never_moves_it(FlowDirection dir)
    {
        var nav = Nav();
        var w = Show(new SplitView { IsPaneOpen = true, Pane = nav, Content = new Panel() }, dir, width: 1000, height: 360);
        var mail = (ListBoxItem)nav.ContainerFromIndex(3)!;
        var marker = Part<Border>(mail, "PART_Marker");
        var at = Center(mail, w);
        var box = new Rect(nav.Bounds.Size).TransformToAABB(nav.TransformToVisual(w)!.Value);
        var away = new Point(box.Left > 60 ? box.Left - 60 : box.Right + 60, at.Y);
        var tag = dir == FlowDirection.RightToLeft ? "rtl" : "ltr";

        // under the pointer the link nudges toward the content, then it is chosen
        w.MouseMove(at);
        Settle(400);
        Assert.True(mail.IsPointerOver);
        Assert.NotEqual(0, mail.RenderTransform!.Value.M31, 1);
        w.MouseDown(at, MouseButton.Left);
        w.MouseUp(at, MouseButton.Left);
        Dispatcher.UIThread.RunJobs();
        var flight = Assert.Single(Part<Canvas>(nav, "PART_Flight").Children.OfType<Border>());
        var flying = Edge(flight, w);
        Settle(900);
        Assert.Equal(3, nav.SelectedIndex);
        Assert.Empty(Part<Canvas>(nav, "PART_Flight").Children);
        Assert.Equal(1, marker.RenderTransform!.Value.M22, 2);

        // it lands where it flew, and stays there while the pointer rests, leaves, comes back and presses
        var landed = Edge(marker, w);
        Assert.Equal(flying, landed, 1);
        Shot(w, $"349-1-hover-on-chosen-{tag}");
        Assert.True(Drift(w, () => Edge(marker, w), landed, 300) < 0.5, "moved while the pointer rested on it");

        w.MouseMove(away);
        Shot(w, $"349-2-hover-out-{tag}");
        bool at100 = false, at400 = false;
        var drift = Drift(w, () => Edge(marker, w), landed, 700, ms =>
        {
            if (!at100 && ms >= 100) { at100 = true; Shot(w, $"349-3-out-100ms-{tag}"); }
            if (!at400 && ms >= 400) { at400 = true; Shot(w, $"349-4-out-400ms-{tag}"); }
        });
        Assert.True(drift < 0.5, $"moved {drift:0.##}px after the pointer left");

        w.MouseMove(at);
        Assert.True(Drift(w, () => Edge(marker, w), landed, 400) < 0.5, "moved when the pointer came back");
        w.MouseDown(at, MouseButton.Left);
        Assert.True(Drift(w, () => Edge(marker, w), landed, 300) < 0.5, "moved under a press");
        w.MouseUp(at, MouseButton.Left);
        w.MouseMove(away);
        Assert.True(Drift(w, () => Edge(marker, w), landed, 400) < 0.5, "moved after the press");
    }

    [AvaloniaFact]
    public void A_still_sidebar_shows_the_chosen_marker_at_once_and_never_moves_it()
    {
        var nav = Nav();
        var w = Show(new SplitView { IsPaneOpen = true, Pane = nav, Content = new Panel() }, FlowDirection.RightToLeft, width: 1000, height: 360);
        Motion.SetStill(w, true);
        try
        {
            var mail = (ListBoxItem)nav.ContainerFromIndex(3)!;
            var marker = Part<Border>(mail, "PART_Marker");
            var at = Center(mail, w);
            w.MouseMove(at);
            Settle(300);
            w.MouseDown(at, MouseButton.Left);
            w.MouseUp(at, MouseButton.Left);
            Dispatcher.UIThread.RunJobs();
            AvaloniaHeadlessPlatform.ForceRenderTimerTick();
            Assert.Empty(Part<Canvas>(nav, "PART_Flight").Children);
            Assert.Equal(1, marker.RenderTransform!.Value.M22, 2);
            var landed = Edge(marker, w);
            w.MouseMove(new Point(20, at.Y));
            Assert.True(Drift(w, () => Edge(marker, w), landed, 400) < 0.01, "moved after the pointer left");
        }
        finally { Motion.SetStill(w, false); }
    }
}

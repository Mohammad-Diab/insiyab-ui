using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Headless.XUnit;
using Avalonia.Input;
using Avalonia.Layout;
using Avalonia.Media;
using Insiyab.Avalonia.Controls;

using static Insiyab.Avalonia.Tests.Ui;

namespace Insiyab.Avalonia.Tests;

// The library on macOS and iPadOS, as far as it can be seen off a Mac: the title bar's traffic-light room, the ⌘ shortcuts, the menu bar icon's labels and the double-click setting. None of the Apple calls run here (written without a Mac: untested there).
public class AppleTests
{
    private static void As(OsKind os, Action action)
    {
        Os.Fake = os;
        try { action(); }
        finally
        {
            Os.Fake = null;
            Motion.Refresh();
        }
    }

    [AvaloniaFact]
    public void On_macos_the_content_takes_the_title_bar_and_the_caption_buttons_stay_hidden()
    {
        As(OsKind.MacOS, () =>
        {
            var captions = new CaptionButtons();
            var bar = new Border { Background = Brushes.Transparent, Child = captions };
            TitleBar.SetIsDragArea(bar, true);
            var window = new Window { Width = 640, Height = 400, Content = bar };
            TitleBar.SetExtends(window, true);
            window.Show();
            Track(window);
            Settle();
            Assert.True(window.ExtendClientAreaToDecorationsHint);
            Assert.Equal(TitleBar.BandHeight, window.ExtendClientAreaTitleBarHeightHint);
            // no drawn decorations: AppKit keeps its own traffic lights
            Assert.Null(window.WindowDecorationsTheme);
            Assert.False(TitleBar.DrawsCaptions(window));
            Assert.DoesNotContain(":shown", captions.Classes);

            TitleBar.SetExtends(window, false);
            Assert.False(window.ExtendClientAreaToDecorationsHint);
        });
    }

    [AvaloniaFact]
    public void A_control_is_under_the_traffic_lights_only_where_it_meets_the_window_s_top_left_corner_in_both_directions()
    {
        foreach (var direction in new[] { FlowDirection.LeftToRight, FlowDirection.RightToLeft })
        {
            var start = new Border { Height = 64, Width = 200, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top };
            var end = new Border { Height = 64, Width = 200, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Top };
            var low = new Border { Height = 40, Width = 640, VerticalAlignment = VerticalAlignment.Bottom };
            var window = Show(new Panel { Children = { start, end, low } }, direction);
            // the lights stay at the left whatever the direction: a left-to-right window's start, a right-to-left one's end
            Assert.Equal(direction == FlowDirection.LeftToRight, TitleBar.UnderLights(start, window));
            Assert.Equal(direction == FlowDirection.RightToLeft, TitleBar.UnderLights(end, window));
            Assert.False(TitleBar.UnderLights(low, window));
            window.Close();
        }
    }

    [AvaloniaFact]
    public void A_top_bar_under_the_traffic_lights_leaves_them_room_at_its_left_end_in_both_directions()
    {
        foreach (var direction in new[] { FlowDirection.LeftToRight, FlowDirection.RightToLeft })
        {
            var bar = new Border { Classes = { "topbar" }, Child = new TextBlock { Text = "العنوان" } };
            var window = Show(bar, direction);
            Assert.Equal(new Thickness(16, 12), bar.Padding);
            ShellLook.SetUnderLights(bar, true);
            Settle(50);
            // a right-to-left bar is mirrored: its padding's right is the window's left
            Assert.Equal(direction == FlowDirection.LeftToRight ? new Thickness(88, 12, 16, 12) : new Thickness(16, 12, 88, 12), bar.Padding);
            // the content's leftmost point as drawn (a right-to-left one mirrored)
            var child = bar.Child!;
            var room = Math.Min(child.TranslatePoint(default, window)!.Value.X, child.TranslatePoint(new Point(child.Bounds.Width, 0), window)!.Value.X);
            Assert.True(room >= TitleBar.MacLights.Width, $"{direction}: {room}");
            ShellLook.SetUnderLights(bar, false);
            Settle(50);
            Assert.Equal(new Thickness(16, 12), bar.Padding);
            window.Close();
        }
    }

    [AvaloniaFact]
    public void On_apple_systems_the_library_s_shortcuts_take_command_and_elsewhere_they_stay_as_they_were()
    {
        Assert.Equal([new KeyGesture(Key.K, KeyModifiers.Control), new KeyGesture(Key.K, KeyModifiers.Meta)], new CommandPalette().Gestures);
        Assert.True(CommandKey.Held(KeyModifiers.Control));
        Assert.True(CommandKey.Held(KeyModifiers.Meta));
        Assert.Equal(KeyModifiers.Control, CommandKey.Modifier);
        Assert.Equal(KeyModifiers.Control, CommandKey.Word);
        // an iPad: Avalonia.iOS leaves its table at Ctrl, so ⌘ and ⌥ are named by the library
        As(OsKind.IOS, () =>
        {
            Assert.Equal([new KeyGesture(Key.K, KeyModifiers.Meta)], new CommandPalette().Gestures);
            Assert.Equal(KeyModifiers.Meta, CommandKey.Modifier);
            Assert.Equal(KeyModifiers.Alt, CommandKey.Word);
            Assert.True(CommandKey.Held(KeyModifiers.Meta | KeyModifiers.Shift));
            // Ctrl is a key of its own there (Ctrl+F moves the caret in a text field)
            Assert.False(CommandKey.Held(KeyModifiers.Control));
        });
        // a Mac: the keys come from Avalonia's own table (⌘ and ⌥ on a real Mac; here the headless platform's), one gesture, no copy of the table
        As(OsKind.MacOS, () =>
        {
            var table = Application.Current!.PlatformSettings!.HotkeyConfiguration;
            Assert.Equal(table.CommandModifiers, CommandKey.Modifier);
            Assert.Equal(table.WholeWordTextActionModifiers, CommandKey.Word);
            Assert.Equal([new KeyGesture(Key.K, table.CommandModifiers)], new CommandPalette().Gestures);
        });
    }

    [AvaloniaFact]
    public void An_iphone_or_ipad_starts_in_touch_until_a_mouse_moves_and_a_mac_starts_with_its_mouse()
    {
        As(OsKind.IOS, () =>
        {
            var window = Show(new Button { Content = "One" });
            Assert.Contains(InsiyabTheme.TouchPseudoClass, window.Classes);
            Assert.Contains(TouchScrollbars.PseudoClass, window.Classes);
            window.MouseMove(new Point(5, 5));
            Assert.DoesNotContain(InsiyabTheme.TouchPseudoClass, window.Classes);
            Assert.DoesNotContain(TouchScrollbars.PseudoClass, window.Classes);
            window.Close();
        });
        As(OsKind.MacOS, () =>
        {
            var window = Show(new Button { Content = "One" });
            Assert.DoesNotContain(InsiyabTheme.TouchPseudoClass, window.Classes);
            window.Close();
        });
    }

    [AvaloniaFact]
    public void The_find_bar_opens_with_command_f_on_an_ipad_s_keyboard_and_not_with_control_f()
    {
        As(OsKind.IOS, () =>
        {
            var find = new FindBar();
            var window = Show(new StackPanel { Children = { find, new TextBlock { Text = "نص" } } });
            window.KeyPress(Key.F, RawInputModifiers.Control, PhysicalKey.F, null);
            Settle(50);
            Assert.False(find.IsOpen);
            window.KeyPress(Key.F, RawInputModifiers.Meta, PhysicalKey.F, null);
            Settle(50);
            Assert.True(find.IsOpen);
            window.Close();
        });
    }

    [AvaloniaFact]
    public void The_mac_s_double_click_setting_reads_as_its_action()
    {
        Assert.Equal(MacDoubleClick.Zoom, AppleNative.TitleBarAction("Maximize"));
        Assert.Equal(MacDoubleClick.Zoom, AppleNative.TitleBarAction("Fill"));
        Assert.Equal(MacDoubleClick.Minimize, AppleNative.TitleBarAction("Minimize"));
        Assert.Equal(MacDoubleClick.Nothing, AppleNative.TitleBarAction("None"));
        Assert.Equal(MacDoubleClick.Zoom, AppleNative.TitleBarAction("something new"));
    }

    [AvaloniaFact]
    public void Off_a_mac_the_menu_bar_icon_is_not_made_and_the_template_is_only_kept()
    {
        As(OsKind.MacOS, () =>
        {
            // the Mac shell is made only on a real Mac: a faked one makes none and never fails
            using var icon = new NotifyAreaIcon([0, 0, 1, 0, 0, 0], "tip");
            Assert.False(icon.IsAdded);
            icon.MacTemplate = [1, 2, 3];
            Assert.Equal([1, 2, 3], icon.MacTemplate!);
            Assert.True(NotifyAreaIcon.IsSupported);
        });
    }
}

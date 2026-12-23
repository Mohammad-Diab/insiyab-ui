using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Chrome;
using Avalonia.Controls.Templates;
using Avalonia.Data;
using Avalonia.Input;
using Avalonia.LogicalTree;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.VisualTree;
using static Insiyab.Avalonia.Controls.TitleBarNative;

namespace Insiyab.Avalonia.Controls;

/// <summary>A title bar the app draws itself on Windows and Linux, so the caption buttons follow the window's direction and sit in the app's top bar. On Linux the app turns on Avalonia's drawn decorations (<c>X11PlatformOptions.EnableDrawnDecorations</c>, experimental in Avalonia 12); without them the system's bar stays. On macOS the window's content takes the system's bar too (a full-size content view), so there is one bar: the system keeps its traffic lights at the window's top left in both directions, the drag areas under them leave them room (their themes, through <c>ShellLook.UnderLights</c>), <see cref="CaptionButtons"/> stay hidden, a drag area moves the window and a double-click on it does what the Mac's own setting says (zoom, minimise or nothing); in full screen the lights go with macOS's bar and the room with them. Written without a Mac: untested there.</summary>
public static class TitleBar
{
    /// <summary>On a Window: on Windows, Linux and macOS the client area takes over the title bar (place a CaptionButtons and mark drag areas; on macOS the system's traffic lights stay and the buttons hide); elsewhere nothing changes.</summary>
    public static readonly AttachedProperty<bool> ExtendsProperty =
        AvaloniaProperty.RegisterAttached<Window, bool>("Extends", typeof(TitleBar));

    /// <summary>On any control: dragging it moves the window and a double-click maximises (on macOS: what the Mac's setting says); focusable controls inside stay clickable. A right-click opens nothing on Windows and macOS, and the window manager's window menu on Linux.</summary>
    public static readonly AttachedProperty<bool> IsDragAreaProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("IsDragArea", typeof(TitleBar));

    /// <summary>On the app icon (the brand mark) in the title bar: a right-click opens the window's system menu. The icon is not a drag handle.</summary>
    public static readonly AttachedProperty<bool> IsSystemMenuAreaProperty =
        AvaloniaProperty.RegisterAttached<Control, bool>("IsSystemMenuArea", typeof(TitleBar));

    internal const double BandHeight = 40;

    /// <summary>macOS: the box of the traffic lights from the window's top left corner (device-independent), as AppKit lays out a standard window's three buttons in its title bar, and the room a drag area under them leaves at its left end before its own padding.</summary>
    internal static readonly Size MacLights = new(70, 28);

    internal const double MacLightsRoom = 72;

    // Holds the role entry the library put on a focusable control inside a drag area; disposing it gives the control its own role back.
    private static readonly AttachedProperty<IDisposable?> KeptProperty =
        AvaloniaProperty.RegisterAttached<Control, IDisposable?>("Kept", typeof(TitleBar));

    private static readonly AttachedProperty<MenuHook?> HookProperty =
        AvaloniaProperty.RegisterAttached<Window, MenuHook?>("Hook", typeof(TitleBar));

    internal static readonly AttachedProperty<CaptionButtons?> CaptionsProperty =
        AvaloniaProperty.RegisterAttached<Window, CaptionButtons?>("Captions", typeof(TitleBar));

    private static readonly ControlTheme Bare = new(typeof(WindowDrawnDecorations))
    {
        Setters =
        {
            new Setter(WindowDrawnDecorations.TemplateProperty, new BareDecorations()),
            new Setter(WindowDrawnDecorations.DefaultTitleBarHeightProperty, BandHeight),
        },
    };

    // Linux: Avalonia's X11 backend asks for a shadow, a frame and resize grips round a drawn title bar. Their room is set here (the grips cover it) and WindowFrame draws them in the window's own template: a see-through shadow margin and a 1 px frame with a compositor, else a grip band over the content's edge
    internal static readonly ControlTheme LinuxSeeThrough = Linux(frame: 1, shadow: WindowFrame.ShadowRoom);
    internal static readonly ControlTheme LinuxSolid = Linux(frame: WindowFrame.SolidGrip, shadow: 0);

    private static ControlTheme Linux(double frame, double shadow) => new(typeof(WindowDrawnDecorations))
    {
        Setters =
        {
            new Setter(WindowDrawnDecorations.TemplateProperty, new BareDecorations()),
            new Setter(WindowDrawnDecorations.DefaultTitleBarHeightProperty, BandHeight),
            new Setter(WindowDrawnDecorations.DefaultFrameThicknessProperty, new Thickness(frame)),
            new Setter(WindowDrawnDecorations.DefaultShadowThicknessProperty, new Thickness(shadow)),
        },
    };

    /// <summary>The decorations for a Linux window: a shadow only where a compositor shows see-through pixels (X11 reports none as the None level).</summary>
    internal static ControlTheme LinuxDecorations(Window window) =>
        window.ActualTransparencyLevel == WindowTransparencyLevel.None ? LinuxSolid : LinuxSeeThrough;

    public static bool GetExtends(Window window) => window.GetValue(ExtendsProperty);
    public static void SetExtends(Window window, bool value) => window.SetValue(ExtendsProperty, value);
    public static bool GetIsDragArea(Control control) => control.GetValue(IsDragAreaProperty);
    public static void SetIsDragArea(Control control, bool value) => control.SetValue(IsDragAreaProperty, value);
    public static bool GetIsSystemMenuArea(Control control) => control.GetValue(IsSystemMenuAreaProperty);
    public static void SetIsSystemMenuArea(Control control, bool value) => control.SetValue(IsSystemMenuAreaProperty, value);

    /// <summary>True while the window's content takes the title bar: Extends is on, the OS is Windows, Linux or macOS and Avalonia has extended it.</summary>
    internal static bool IsActive(Window window) => GetExtends(window) && Extends && window.IsExtendedIntoWindowDecorations;

    /// <summary>True while the window's own caption buttons are the app's to draw (<see cref="CaptionButtons"/>): Windows and Linux; on macOS the system keeps its traffic lights.</summary>
    internal static bool DrawsCaptions(Window window) => IsActive(window) && Draws;

    // the systems where the app draws its own title bar and caption buttons (Android's own Linux kernel aside: a phone has no windows)
    private static bool Draws => Os.IsWindows || (Os.IsLinux && !Os.IsAndroid);

    // the systems where the content takes the title bar: those, and macOS with its own traffic lights
    private static bool Extends => Draws || Os.IsMacOS;

    static TitleBar()
    {
        ExtendsProperty.Changed.AddClassHandler<Window>((window, e) => Apply(window, e.GetNewValue<bool>()));
        IsDragAreaProperty.Changed.AddClassHandler<Control>((control, e) =>
        {
            var on = e.GetNewValue<bool>();
            // Windows moves the window from the caption role itself; on Linux that role takes the press before the app sees it, so a double-click never maximised: the library moves it there
            WindowDecorationProperties.SetElementRole(control, on && Os.IsWindows ? WindowDecorationsElementRole.TitleBar : WindowDecorationsElementRole.None);
            control.PointerPressed -= OnDragPressed;
            control.PointerReleased -= OnDragReleased;
            if (on && !Os.IsWindows)
            {
                control.PointerPressed += OnDragPressed;
                control.PointerReleased += OnDragReleased;
            }
            if (Os.IsMacOS) FollowLights(control, on);
            foreach (var inner in control.GetLogicalDescendants().OfType<Control>()) Keep(inner);
        });
        Control.LoadedEvent.AddClassHandler<Control>((control, _) => Keep(control));
        InputElement.FocusableProperty.Changed.AddClassHandler<Control>((control, _) => Keep(control));
        IsSystemMenuAreaProperty.Changed.AddClassHandler<Control>((control, e) =>
        {
            var on = e.GetNewValue<bool>();
            WindowDecorationProperties.SetElementRole(control, on ? WindowDecorationsElementRole.User : WindowDecorationsElementRole.None);
            control.PointerReleased -= OnIconReleased;
            if (on) control.PointerReleased += OnIconReleased;
        });
    }

    // Inside a drag area, anything that takes focus stays a normal control. Done here rather than by a descendant style, which put a watcher on every ancestor of every control in the app.
    private static void Keep(Control control)
    {
        var inside = control.Focusable && InDragArea(control);
        var kept = control.GetValue(KeptProperty);
        if (inside == (kept is not null)) return;
        if (inside)
            control.SetValue(KeptProperty, control.SetValue(WindowDecorationProperties.ElementRoleProperty, WindowDecorationsElementRole.User, BindingPriority.Style));
        else
        {
            control.ClearValue(KeptProperty);
            kept?.Dispose();
        }
    }

    private static bool InDragArea(Control control)
    {
        for (var p = control.GetLogicalParent(); p is not null; p = p.GetLogicalParent())
            if (p is Control c && GetIsDragArea(c)) return true;
        return false;
    }

    private static void Apply(Window window, bool on)
    {
        if (!Extends) return;
        if (Os.IsMacOS)
        {
            // AppKit: a full-size content view under a see-through title bar; the traffic lights stay the system's (Avalonia.Native's SetExtendClientArea)
            if (on)
            {
                window.ExtendClientAreaToDecorationsHint = true;
                window.ExtendClientAreaTitleBarHeightHint = BandHeight;
            }
            else
            {
                window.ClearValue(Window.ExtendClientAreaToDecorationsHintProperty);
                window.ClearValue(Window.ExtendClientAreaTitleBarHeightHintProperty);
            }
            return;
        }
        if (on)
        {
            window.ExtendClientAreaToDecorationsHint = true;
            window.ExtendClientAreaTitleBarHeightHint = BandHeight;
            window.WindowDecorationsTheme = Os.IsWindows ? Bare : LinuxDecorations(window);
            if (!Os.IsWindows)
            {
                window.PropertyChanged -= OnLinuxWindowChanged;
                window.PropertyChanged += OnLinuxWindowChanged;
            }
            if (Os.IsWindows && window.GetValue(HookProperty) is null)
            {
                var hook = new MenuHook(window);
                window.SetValue(HookProperty, hook);
                Win32Properties.AddWndProcHookCallback(window, hook.Proc);
            }
        }
        else
        {
            window.ClearValue(Window.ExtendClientAreaToDecorationsHintProperty);
            window.ClearValue(Window.ExtendClientAreaTitleBarHeightHintProperty);
            window.ClearValue(Window.WindowDecorationsThemeProperty);
            window.PropertyChanged -= OnLinuxWindowChanged;
            if (Os.IsWindows && window.GetValue(HookProperty) is { } hook)
            {
                Win32Properties.RemoveWndProcHookCallback(window, hook.Proc);
                window.ClearValue(HookProperty);
            }
        }
    }

    // a compositor started or stopped: the shadow's room comes or goes with it
    private static void OnLinuxWindowChanged(object? sender, AvaloniaPropertyChangedEventArgs e)
    {
        if (e.Property == TopLevel.ActualTransparencyLevelProperty && sender is Window window && GetExtends(window))
            window.WindowDecorationsTheme = LinuxDecorations(window);
    }

    internal static WindowDecorationsElementRole RoleAt(Visual? visual)
    {
        for (; visual is not null; visual = visual.GetVisualParent())
        {
            var role = WindowDecorationProperties.GetElementRole(visual);
            if (role != WindowDecorationsElementRole.None) return role;
        }
        return WindowDecorationsElementRole.None;
    }

    /// <summary>Writes the caption buttons' boxes into a TITLEBARINFOEX, the band from the window's top edge to the island's foot as its title bar.</summary>
    internal static void FillTitleBarInfo(nint info, CaptionButtons caps, RECT frame)
    {
        WriteTitleBarRect(info, new RECT { Left = frame.Left, Top = frame.Top, Right = frame.Right, Bottom = ScreenRect(caps).Bottom });
        foreach (var (index, button) in new[] { (TitleBarMinimize, caps.MinimizeButton), (TitleBarMaximize, caps.MaximizeButton), (TitleBarClose, caps.CloseButton) })
        {
            var shown = button is { IsEffectivelyVisible: true };
            WriteTitleBarPart(info, index, shown ? ScreenRect(button!) : default, shown);
        }
    }

    /// <summary>A control's box on the screen in device pixels, whichever way the window flows.</summary>
    internal static RECT ScreenRect(Control control)
    {
        var a = control.PointToScreen(default);
        var b = control.PointToScreen(new Point(control.Bounds.Width, control.Bounds.Height));
        return new RECT { Left = Math.Min(a.X, b.X), Top = Math.Min(a.Y, b.Y), Right = Math.Max(a.X, b.X), Bottom = Math.Max(a.Y, b.Y) };
    }

    // Off Windows a press on a drag area moves the window through the window manager (its snapping stays), and a double-click maximises or restores it (on macOS: what the Mac's own setting says)
    private static void OnDragPressed(object? sender, PointerPressedEventArgs e)
    {
        if (sender is not Control area || TopLevel.GetTopLevel(area) is not Window window || !IsActive(window)) return;
        if (!e.GetCurrentPoint(area).Properties.IsLeftButtonPressed || RoleAt(e.Source as Visual) != WindowDecorationsElementRole.None) return;
        if (e.ClickCount == 2)
        {
            var action = Os.IsMacOS ? MacDoubleClickAction() : MacDoubleClick.Zoom;
            if (action == MacDoubleClick.Minimize)
            {
                if (window.CanMinimize) window.WindowState = WindowState.Minimized;
            }
            else if (action == MacDoubleClick.Zoom && window.CanResize && window.CanMaximize)
                window.WindowState = window.WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized;
        }
        else window.BeginMoveDrag(e);
        e.Handled = true;
    }

    // the Mac's «Double-click a window's title bar to» setting, read at each double-click (zoom, its default, when it cannot be read); Avalonia's Maximized is AppKit's zoom
    private static MacDoubleClick MacDoubleClickAction()
    {
        if (!OperatingSystem.IsMacOS()) return MacDoubleClick.Zoom;
        try
        {
            return AppleNative.MacTitleBarDoubleClick();
        }
        catch (Exception)
        {
            return MacDoubleClick.Zoom;
        }
    }

    // macOS: a drag area under the traffic lights is marked so its theme leaves them room; looked at after each layout pass (only while it is a drag area, only on a Mac)
    private static void FollowLights(Control area, bool on)
    {
        area.LayoutUpdated -= OnMacLayout;
        if (on) area.LayoutUpdated += OnMacLayout;
        else area.ClearValue(ShellLook.UnderLightsProperty);
    }

    private static void OnMacLayout(object? sender, EventArgs e)
    {
        if (sender is not Control area) return;
        var under = TopLevel.GetTopLevel(area) is Window window && IsActive(window) && window.WindowState != WindowState.FullScreen && UnderLights(area, window);
        if (ShellLook.GetUnderLights(area) != under) ShellLook.SetUnderLights(area, under);
    }

    /// <summary>Whether a shown control's box (as drawn, a right-to-left one mirrored) meets the traffic lights' box at the window's top left.</summary>
    internal static bool UnderLights(Control area, Visual window)
    {
        if (!area.IsEffectivelyVisible || area.TranslatePoint(default, window) is not { } a
            || area.TranslatePoint(new Point(area.Bounds.Width, area.Bounds.Height), window) is not { } b) return false;
        return Math.Min(a.X, b.X) < MacLights.Width && Math.Max(a.X, b.X) > 0 && Math.Min(a.Y, b.Y) < MacLights.Height && Math.Max(a.Y, b.Y) > 0;
    }

    // Off Windows a right-click on the bar opens the window manager's own window menu, as a system title bar's does there
    private static void OnDragReleased(object? sender, PointerReleasedEventArgs e)
    {
        if (e.InitialPressMouseButton != MouseButton.Right || sender is not Control area || TopLevel.GetTopLevel(area) is not Window window || !IsActive(window)) return;
        if (RoleAt(e.Source as Visual) != WindowDecorationsElementRole.None) return;
        if (ShowLinuxMenu(window, area, e)) e.Handled = true;
    }

    private static bool ShowLinuxMenu(Window window, Control at, PointerEventArgs e) =>
        Os.IsLinux && !Os.IsAndroid && TitleBarX11.ShowMenu(window, at.PointToScreen(e.GetPosition(at)));

    private static void OnIconReleased(object? sender, PointerReleasedEventArgs e)
    {
        if (e.InitialPressMouseButton != MouseButton.Right || sender is not Control control) return;
        if (TopLevel.GetTopLevel(control) is not Window window || !IsActive(window)) return;
        if (!Os.IsWindows)
        {
            if (ShowLinuxMenu(window, control, e)) e.Handled = true;
            return;
        }
        if (window.GetValue(HookProperty) is not { } hook) return;
        GetCursorPos(out var p);
        hook.ShowMenu(p.X, p.Y);
        e.Handled = true;
    }

    private sealed class BareDecorations : IWindowDrawnDecorationsTemplate
    {
        public TemplateResult<WindowDrawnDecorationsContent> Build() => new(new WindowDrawnDecorationsContent(), new NameScope());
        object? ITemplate.Build() => Build();
    }

    internal sealed class MenuHook
    {
        private readonly Window _window;
        private long _closedAt;
        public readonly Win32Properties.CustomWndProcHookCallback Proc;

        public MenuHook(Window window)
        {
            _window = window;
            Proc = WndProc;
        }

        private nint WndProc(nint hWnd, uint msg, nint wParam, nint lParam, ref bool handled)
        {
            if (!IsActive(_window)) return 0;
            if (msg == WM_NCRBUTTONUP && (int)wParam == HTCAPTION)
                handled = true;
            else if (msg == WM_CONTEXTMENU && lParam != -1 && (int)SendMessageW(hWnd, WM_NCHITTEST, 0, lParam) == HTCAPTION)
                handled = true;
            else if (msg == WM_SYSCOMMAND && ((int)wParam & 0xFFF0) == SC_KEYMENU && (int)lParam == ' ')
            {
                var corner = StartCorner(hWnd);
                ShowMenu(corner.X, corner.Y);
                handled = true;
            }
            else if (msg == WM_GETTITLEBARINFOEX && lParam != 0 && _window.GetValue(CaptionsProperty) is { IsVisible: true } caps)
            {
                // Windows' own answer names no caption buttons for a drawn title bar, so this reports ours, where Snap layouts can find the maximise button
                var result = DefWindowProcW(hWnd, msg, wParam, lParam);
                GetWindowRect(hWnd, out var frame);
                FillTitleBarInfo(lParam, caps, frame);
                handled = true;
                return result;
            }
            return 0;
        }

        private POINT StartCorner(nint hWnd)
        {
            GetClientRect(hWnd, out var r);
            var p = new POINT { X = _window.FlowDirection == FlowDirection.RightToLeft ? r.Right : 0, Y = (int)(BandHeight * _window.RenderScaling) };
            ClientToScreen(hWnd, ref p);
            return p;
        }

        internal void ShowMenu(int x, int y)
        {
            if (Environment.TickCount64 - _closedAt < 300) return;
            var hWnd = _window.TryGetPlatformHandle()?.Handle ?? 0;
            if (hWnd == 0) return;
            var menu = GetSystemMenu(hWnd, 0);
            var max = _window.WindowState == WindowState.Maximized;
            void Item(uint id, bool on) => EnableMenuItem(menu, id, on ? MF_ENABLED : MF_GRAYED_DISABLED);
            Item(SC_RESTORE, max);
            Item(SC_MOVE, !max);
            Item(SC_SIZE, !max && _window.CanResize);
            Item(SC_MINIMIZE, _window.CanMinimize);
            Item(SC_MAXIMIZE, !max && _window.CanMaximize && _window.CanResize);
            Item(SC_CLOSE, true);
            SetMenuDefaultItem(menu, SC_CLOSE, 0);
            var flags = TPM_RETURNCMD | TPM_RIGHTBUTTON | (_window.FlowDirection == FlowDirection.RightToLeft ? TPM_RIGHTALIGN : 0u);
            var command = TrackPopupMenu(menu, flags, x, y, 0, hWnd, 0);
            _closedAt = Environment.TickCount64;
            if (command != 0) PostMessageW(hWnd, WM_SYSCOMMAND, command, 0);
        }
    }
}

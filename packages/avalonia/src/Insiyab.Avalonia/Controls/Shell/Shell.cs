using Avalonia;
using Avalonia.Animation;
using Avalonia.Animation.Easings;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.LogicalTree;
using Avalonia.Media;
using Avalonia.Media.Transformation;
using Avalonia.Styling;
using Avalonia.Threading;
using Avalonia.VisualTree;

namespace Insiyab.Avalonia.Controls;

/// <summary>Where a shell's sidebar stands, or is asked to go: showing, folded away on a wide window, or shut as a drawer.</summary>
public enum SidebarState
{
    Open,
    /// <summary>Folded away on a wide window.</summary>
    Collapsed,
    /// <summary>Shut, as a drawer is.</summary>
    Closed,
}

/// <summary>The application shell's behaviour as attached properties on plain controls: a SplitView is the shell, a <c>Border.topbar</c> holds the islands, a <c>ListBox.shell-nav</c> holds the links.</summary>
public static class Shell
{
    /// <summary>Below this width of its own the SplitView becomes a drawer (Overlay, closed); at or above it, a column (Inline). 0 turns the switch off. The Insiyab SplitView theme sets 900, the web's breakpoint. While on, the shell also takes the class <c>narrow</c> at 640px or less and <c>xnarrow</c> at 544px or less, the web's phone rules.</summary>
    public static readonly AttachedProperty<double> DrawerWidthProperty =
        AvaloniaProperty.RegisterAttached<SplitView, double>("DrawerWidth", typeof(Shell));

    /// <summary>On a SplitView: the sidebar's head scrolls away with its links, as on the web, instead of staying pinned above them while only the links scroll.</summary>
    public static readonly AttachedProperty<bool> HeadScrollsProperty =
        AvaloniaProperty.RegisterAttached<SplitView, bool>("HeadScrolls", typeof(Shell));

    /// <summary>On a Button: a click collapses or restores the nearest shell's sidebar, or opens and closes it while it is a drawer (the web's <c>data-ins-sidebar</c>).</summary>
    public static readonly AttachedProperty<bool> TogglesSidebarProperty =
        AvaloniaProperty.RegisterAttached<Button, bool>("TogglesSidebar", typeof(Shell));

    /// <summary>On a Button with <see cref="TogglesSidebarProperty"/>: what the click asks for, a toggle when unset, or <see cref="SidebarState.Open"/>, <see cref="SidebarState.Collapsed"/> or <see cref="SidebarState.Closed"/> (the value of the web's <c>data-ins-sidebar</c>).</summary>
    public static readonly AttachedProperty<SidebarState?> SidebarActionProperty =
        AvaloniaProperty.RegisterAttached<Button, SidebarState?>("SidebarAction", typeof(Shell));

    /// <summary>On a ScrollViewer: past 8px of scroll the nearest shown <c>.topbar</c> beside it takes the <c>scrolled</c> class and frosts.</summary>
    public static readonly AttachedProperty<bool> FrostsTopbarProperty =
        AvaloniaProperty.RegisterAttached<ScrollViewer, bool>("FrostsTopbar", typeof(Shell));

    /// <summary>On a <c>ListBox.shell-nav</c>: a search field over the links that hides the ones not matching what is typed, and a heading left with none (the web's <c>data-ins-filter</c>). «/» outside a text field focuses it.</summary>
    public static readonly AttachedProperty<bool> ShowFilterProperty =
        AvaloniaProperty.RegisterAttached<ListBox, bool>("ShowFilter", typeof(Shell));

    /// <summary>On a ListBox with <see cref="ShowFilterProperty"/>: the field's placeholder, «بحث» unless set.</summary>
    public static readonly AttachedProperty<string> FilterPlaceholderTextProperty =
        AvaloniaProperty.RegisterAttached<ListBox, string>("FilterPlaceholderText", typeof(Shell), "بحث");

    /// <summary>On a ListBox with <see cref="ShowFilterProperty"/>: the line shown when nothing matches, «لا نتائج» unless set.</summary>
    public static readonly AttachedProperty<string> FilterEmptyTextProperty =
        AvaloniaProperty.RegisterAttached<ListBox, string>("FilterEmptyText", typeof(Shell), "لا نتائج");

    /// <summary>On a link in a filtered list: more words the filter finds it by, such as its English name (the web's <c>data-keywords</c>).</summary>
    public static readonly AttachedProperty<string?> KeywordsProperty =
        AvaloniaProperty.RegisterAttached<Control, string?>("Keywords", typeof(Shell));

    private static readonly AttachedProperty<NavFilter?> NavFilterProperty =
        AvaloniaProperty.RegisterAttached<ListBox, NavFilter?>("NavFilter", typeof(Shell));

    /// <summary>Raised on the shell each time <see cref="Sidebar"/> changes it (the web's <c>ins:sidebar</c>).</summary>
    public static readonly RoutedEvent<SidebarChangedEventArgs> SidebarChangedEvent =
        RoutedEvent.Register<SplitView, SidebarChangedEventArgs>("SidebarChanged", RoutingStrategies.Bubble);

    public static void AddSidebarChangedHandler(Interactive element, EventHandler<SidebarChangedEventArgs> handler) => element.AddHandler(SidebarChangedEvent, handler);
    public static void RemoveSidebarChangedHandler(Interactive element, EventHandler<SidebarChangedEventArgs> handler) => element.RemoveHandler(SidebarChangedEvent, handler);

    private static readonly AttachedProperty<CancellationTokenSource?> EntranceProperty =
        AvaloniaProperty.RegisterAttached<Control, CancellationTokenSource?>("Entrance", typeof(Shell));

    private static readonly AttachedProperty<IDisposable?> WatchProperty =
        AvaloniaProperty.RegisterAttached<Control, IDisposable?>("Watch", typeof(Shell));

    private static readonly AttachedProperty<bool> IsDrawerModeProperty =
        AvaloniaProperty.RegisterAttached<SplitView, bool>("IsDrawerMode", typeof(Shell));

    private static readonly AttachedProperty<bool> WideOpenProperty =
        AvaloniaProperty.RegisterAttached<SplitView, bool>("WideOpen", typeof(Shell), true);

    private static readonly AttachedProperty<MarkerFlight?> FlightProperty =
        AvaloniaProperty.RegisterAttached<ListBox, MarkerFlight?>("Flight", typeof(Shell));

    static Shell()
    {
        DrawerWidthProperty.Changed.AddClassHandler<SplitView>((view, _) => WatchWidth(view));
        TogglesSidebarProperty.Changed.AddClassHandler<Button>((button, e) =>
        {
            button.Click -= OnToggleClick;
            if (e.GetNewValue<bool>()) button.Click += OnToggleClick;
        });
        FrostsTopbarProperty.Changed.AddClassHandler<ScrollViewer>((scroller, e) =>
        {
            scroller.ScrollChanged -= OnScrollChanged;
            if (e.GetNewValue<bool>()) scroller.ScrollChanged += OnScrollChanged;
        });
        ShowFilterProperty.Changed.AddClassHandler<ListBox>((list, e) =>
        {
            list.GetValue(NavFilterProperty)?.Dispose();
            list.SetValue(NavFilterProperty, e.GetNewValue<bool>() ? new NavFilter(list) : null);
            RewordFilter(list);
        });
        TextBlock.TextProperty.Changed.AddClassHandler<TextBlock>((t, e) =>
        {
            if (t.Classes.Contains("shell-title") && !Equals(e.OldValue, e.NewValue) && t.GetVisualAncestors().OfType<Control>().FirstOrDefault(ShellLook.GetEnters) is { } island) Replay(island);
        });
        ContentControl.ContentProperty.Changed.AddClassHandler<ContentControl>((c, e) =>
        {
            if (ShellLook.GetEnters(c) && !Equals(e.OldValue, e.NewValue)) Replay(c);
        });
        // an island shown again (a button that comes and goes with the page's state) enters as a new one does
        Visual.IsVisibleProperty.Changed.AddClassHandler<Control>((c, e) =>
        {
            if (e.GetNewValue<bool>() && ShellLook.GetEnters(c) && c.IsAttachedToVisualTree()) Seen.WhenSeen(c, () => Enter(c));
            if (ShellLook.GetBack(c)) Yield(c);
        });
    }

    internal static void BackChanged(Control c, AvaloniaPropertyChangedEventArgs e)
    {
        c.AttachedToVisualTree -= OnBackAttached;
        c.DetachedFromVisualTree -= OnBackAttached;
        if (e.GetNewValue<bool>())
        {
            c.AttachedToVisualTree += OnBackAttached;
            c.DetachedFromVisualTree += OnBackAttached;
        }
        Yield(c);
    }

    private static void OnBackAttached(object? sender, VisualTreeAttachmentEventArgs e)
    {
        if (sender is Control c) Yield(c);
    }

    // A back island that shows stands in the brand island's place, first after the menu button (the web's trail of one step back): the zone's brand yields, and enters again (the island entrance) when the back island goes. The back island itself enters as an island does (Enters, set by the topbar's styles).
    private static void Yield(Control back)
    {
        if (back.GetVisualParent() is not Panel zone) return;
        var shows = back.IsVisible && ShellLook.GetBack(back) && back.IsAttachedToVisualTree();
        foreach (var brand in zone.Children)
        {
            if (brand == back || !brand.Classes.Contains("island") || !brand.Classes.Contains("brand") || ShellLook.GetYielded(brand) == shows) continue;
            ShellLook.SetYielded(brand, shows);
            if (!shows && brand.IsVisible && brand.IsAttachedToVisualTree()) Seen.WhenSeen(brand, () => Enter(brand));
        }
    }

    private static Words.Own[]? s_filterWords;

    // A filtered list's own words, in the app's language unless the app gave them.
    internal static void RewordFilter(ListBox list)
    {
        if (!GetShowFilter(list)) return;
        Words.Refill(list, s_filterWords ??= [new(FilterPlaceholderTextProperty, "shell.filter"), new(FilterEmptyTextProperty, "shell.filterEmpty")]);
    }

    public static double GetDrawerWidth(SplitView view) => view.GetValue(DrawerWidthProperty);
    public static void SetDrawerWidth(SplitView view, double value) => view.SetValue(DrawerWidthProperty, value);
    public static bool GetHeadScrolls(SplitView view) => view.GetValue(HeadScrollsProperty);
    public static void SetHeadScrolls(SplitView view, bool value) => view.SetValue(HeadScrollsProperty, value);
    public static bool GetTogglesSidebar(Button button) => button.GetValue(TogglesSidebarProperty);
    public static void SetTogglesSidebar(Button button, bool value) => button.SetValue(TogglesSidebarProperty, value);
    public static SidebarState? GetSidebarAction(Button button) => button.GetValue(SidebarActionProperty);
    public static void SetSidebarAction(Button button, SidebarState? value) => button.SetValue(SidebarActionProperty, value);
    public static bool GetFrostsTopbar(ScrollViewer scroller) => scroller.GetValue(FrostsTopbarProperty);
    public static void SetFrostsTopbar(ScrollViewer scroller, bool value) => scroller.SetValue(FrostsTopbarProperty, value);
    public static bool GetShowFilter(ListBox list) => list.GetValue(ShowFilterProperty);
    public static void SetShowFilter(ListBox list, bool value) => list.SetValue(ShowFilterProperty, value);
    public static string GetFilterPlaceholderText(ListBox list) => list.GetValue(FilterPlaceholderTextProperty);
    public static void SetFilterPlaceholderText(ListBox list, string value) => list.SetValue(FilterPlaceholderTextProperty, value);
    public static string GetFilterEmptyText(ListBox list) => list.GetValue(FilterEmptyTextProperty);
    public static void SetFilterEmptyText(ListBox list, string value) => list.SetValue(FilterEmptyTextProperty, value);
    public static string? GetKeywords(Control control) => control.GetValue(KeywordsProperty);
    public static void SetKeywords(Control control, string? value) => control.SetValue(KeywordsProperty, value);

    /// <summary>Whether the shell is in its drawer form right now.</summary>
    public static bool IsDrawer(SplitView view) => view.GetValue(IsDrawerModeProperty);

    /// <summary>The web's <c>Insiyab.sidebar()</c>: a toggle when <paramref name="next"/> is null, else opens, collapses or closes it (a drawer is closed, a column collapsed). Returns the new state.</summary>
    public static SidebarState Sidebar(SplitView view, SidebarState? next = null)
    {
        var open = next switch
        {
            SidebarState.Open => true,
            SidebarState.Collapsed or SidebarState.Closed => false,
            _ => !view.IsPaneOpen,
        };
        view.SetCurrentValue(SplitView.IsPaneOpenProperty, open);
        if (!IsDrawer(view)) view.SetValue(WideOpenProperty, open);
        var state = open ? SidebarState.Open : IsDrawer(view) ? SidebarState.Closed : SidebarState.Collapsed;
        view.RaiseEvent(new SidebarChangedEventArgs(SidebarChangedEvent, state, IsDrawer(view)));
        return state;
    }

    /// <summary>The shell a control belongs to: the SplitView around it, or else the first one in its window.</summary>
    internal static SplitView? Find(Visual from) =>
        from.FindAncestorOfType<SplitView>()
        ?? (TopLevel.GetTopLevel(from) as Visual)?.GetVisualDescendants().OfType<SplitView>().FirstOrDefault();

    internal static void FlyMarkerChanged(ListBox list, AvaloniaPropertyChangedEventArgs e)
    {
        list.SelectionChanged -= OnNavSelectionChanged;
        if (e.GetNewValue<bool>()) list.SelectionChanged += OnNavSelectionChanged;
    }

    internal static void EntersChanged(Control c, AvaloniaPropertyChangedEventArgs e)
    {
        c.AttachedToVisualTree -= OnEnterAttached;
        if (e.GetNewValue<bool>()) c.AttachedToVisualTree += OnEnterAttached;
    }

    private static void OnToggleClick(object? sender, RoutedEventArgs e)
    {
        if (sender is Visual button && Find(button) is { } view) Sidebar(view, sender is Button b ? GetSidebarAction(b) : null);
    }

    private static void WatchWidth(SplitView view)
    {
        view.GetValue(WatchProperty)?.Dispose();
        view.SetValue(WatchProperty, view.GetObservable(Visual.BoundsProperty).Subscribe(new Observer<Rect>(_ => ApplyWidth(view))));
        ApplyWidth(view);
    }

    private static void ApplyWidth(SplitView view)
    {
        var w = view.Bounds.Width;
        var on = GetDrawerWidth(view) > 0 && w > 0;
        view.Classes.Set("narrow", on && w <= 640);
        view.Classes.Set("xnarrow", on && w <= 544);
        var limit = GetDrawerWidth(view);
        var width = view.Bounds.Width;
        var drawer = limit > 0 && width > 0 && width < limit;
        if (drawer == IsDrawer(view)) return;
        view.SetValue(IsDrawerModeProperty, drawer);
        if (drawer)
        {
            view.SetValue(WideOpenProperty, view.IsPaneOpen);
            view.SetCurrentValue(SplitView.IsPaneOpenProperty, false);
            view.SetCurrentValue(SplitView.DisplayModeProperty, SplitViewDisplayMode.Overlay);
        }
        else
        {
            view.SetCurrentValue(SplitView.DisplayModeProperty, SplitViewDisplayMode.Inline);
            view.SetCurrentValue(SplitView.IsPaneOpenProperty, view.GetValue(WideOpenProperty));
        }
    }

    private static void OnEnterAttached(object? sender, VisualTreeAttachmentEventArgs e)
    {
        if (sender is Control c) Seen.WhenSeen(c, () => Enter(c));
    }

    // A new page title while the island is seen plays its entrance again.
    private static void Replay(Control island)
    {
        if (Seen.Now(island)) Enter(island);
    }

    // The web's ins-island-in: it fades in, settling from a little smaller and above; a still window keeps only the fade, short (Motion.StillFade).
    private static void Enter(Control c)
    {
        c.GetValue(EntranceProperty)?.Cancel();
        c.SetValue(EntranceProperty, null);
        var still = Motion.IsStill(c);
        var run = new CancellationTokenSource();
        c.SetValue(EntranceProperty, run);
        TransformOperationsAnimator.Ensure();
        var from = TransformOperations.Parse(still ? "none" : "scale(0.88) translateY(-6px)");
        var animation = new Animation
        {
            Duration = still ? Motion.StillFade : TimeSpan.FromMilliseconds(280),
            Easing = still ? new LinearEasing() : new SplineEasing(0.22, 1, 0.36, 1),
            FillMode = FillMode.Backward,
            Children =
            {
                new KeyFrame { Cue = new Cue(0), Setters = { new Setter(Visual.OpacityProperty, 0d), new Setter(Visual.RenderTransformProperty, from) } },
                new KeyFrame { Cue = new Cue(1), Setters = { new Setter(Visual.OpacityProperty, 1d), new Setter(Visual.RenderTransformProperty, TransformOperations.Identity) } },
            },
        };
        _ = RunEntrance(animation, c, run);
    }

    private static async Task RunEntrance(Animation animation, Control c, CancellationTokenSource run)
    {
        try { await animation.RunAsync(c, run.Token); }
        catch (OperationCanceledException) { }
        if (c.GetValue(EntranceProperty) == run) c.SetValue(EntranceProperty, null);
    }

    private static void OnScrollChanged(object? sender, ScrollChangedEventArgs e)
    {
        if (sender is not ScrollViewer scroller) return;
        var bar = FindTopbar(scroller);
        bar?.Classes.Set("scrolled", scroller.Offset.Y > 8);
    }

    internal static Control? FindTopbar(Control from)
    {
        for (var node = from.Parent; node is not null; node = node.Parent)
            if (node is Panel panel)
                foreach (var child in panel.Children)
                    // a bar hidden there (a page's own, while a shell's one bar stands over it) is not the one the content scrolls under
                    if (child != from && child.IsVisible && child.Classes.Contains("topbar")) return child;
        return null;
    }

    private static void OnNavSelectionChanged(object? sender, SelectionChangedEventArgs e)
    {
        if (sender is not ListBox list || e.RemovedItems.Count == 0 || e.AddedItems.Count == 0) return;
        var from = list.ContainerFromItem(e.RemovedItems[0]!);
        var to = list.ContainerFromItem(e.AddedItems[0]!);
        Fly(list, from, to);
    }

    // The marker's rectangle in the flight layer: 3px wide on the item's start edge, inset 8px top and bottom. From the item's place in its panel, not its drawn place: a link chosen under the pointer is still easing out of its hover nudge, and the bar must land where the link settles.
    private static Rect MarkerRect(Control item, Visual layer)
    {
        var p = (item.GetVisualParent() is { } panel ? panel.TranslatePoint(item.Bounds.Position + new Point(0, 8), layer) : null) ?? default;
        return new Rect(p.X, p.Y, 3, Math.Max(0, item.Bounds.Height - 16));
    }

    /// <summary>Flies a stand-in bar from one item's marker to another's: it stretches to reach the new item, then lets go of the old end.</summary>
    internal static bool Fly(ListBox list, Control? from, Control? to)
    {
        if (from is null || to is null || from == to) return false;
        var layer = list.GetVisualDescendants().OfType<Canvas>().FirstOrDefault(c => c.Name == "PART_Flight");
        if (layer is null || list.Bounds.Width < 8) return false;
        var a = MarkerRect(from, layer);
        var b = MarkerRect(to, layer);
        if (a.Height <= 0 || b.Height <= 0) return false;

        var start = (a.Y, a.Height);
        if (list.GetValue(FlightProperty) is { IsDone: false } previous)
        {
            start = (previous.Start, previous.Length);
            previous.Land();
        }

        var bar = new Border { Classes = { "shell-indicator" }, Width = b.Width, IsHitTestVisible = false };
        Canvas.SetLeft(bar, b.X);
        MarkerFlight? run = null;
        run = MarkerFlight.Run(list, start, (b.Y, b.Height), (y, h) =>
        {
            Canvas.SetTop(bar, y);
            bar.Height = h;
        }, () =>
        {
            layer.Children.Remove(bar);
            if (list.GetValue(FlightProperty) != run) return;
            list.ClearValue(FlightProperty);
            list.Classes.Remove("moving");
        });
        if (run is null) return false;
        layer.Children.Add(bar);
        list.SetValue(FlightProperty, run);
        list.Classes.Add("moving");
        return true;
    }

    /// <summary>Filters a shell-nav ListBox the way its field does: every word must occur in a link's text, its <see cref="KeywordsProperty"/> or its heading. Returns how many links show.</summary>
    internal static int Filter(ListBox list, string? query)
    {
        var terms = ArabicSearch.Terms(query);
        list.GetValue(FlightProperty)?.Land();
        var heads = new List<(Control Head, List<Control> Links)>();
        var links = new List<Control>();
        string? headText = null;
        for (var i = 0; i < list.ItemCount; i++)
        {
            if (list.ContainerFromIndex(i) is not Control c) continue;
            if (c.Classes.Contains("shell-group"))
            {
                heads.Add((c, new List<Control>()));
                headText = ItemText(c);
                continue;
            }
            var hay = ArabicSearch.Normalize($"{ItemText(c)} {GetKeywords(c)} {headText}");
            c.Classes.Set("filtered-out", !terms.All(t => hay.Contains(t, StringComparison.Ordinal)));
            links.Add(c);
            if (heads.Count > 0) heads[^1].Links.Add(c);
        }
        foreach (var (head, under) in heads)
            head.Classes.Set("filtered-out", terms.Length > 0 && !under.Any(l => l.IsVisible));
        var shown = links.Count(l => l.IsVisible);
        list.Classes.Set("filtering", terms.Length > 0);
        if (list.GetValue(NavFilterProperty)?.Empty is { } empty) empty.IsVisible = terms.Length > 0 && shown == 0;
        return shown;
    }

    // A link's own words: its text, or every TextBlock in it but the badge's.
    private static string ItemText(Control c)
    {
        if (c is ContentControl { Content: string s }) return s;
        var blocks = c.GetLogicalDescendants().OfType<TextBlock>()
            .Where(t => !t.GetLogicalAncestors().OfType<StyledElement>().Any(a => a.Classes.Contains("shell-link-badge")))
            .Select(t => t.Text);
        return string.Join(" ", blocks);
    }

    private static Control? FirstShown(ListBox list)
    {
        for (var i = 0; i < list.ItemCount; i++)
            if (list.ContainerFromIndex(i) is Control c && c.IsVisible && !c.Classes.Contains("shell-group")) return c;
        return null;
    }

    // The field's keys, the «/» that reaches it, and the parts it drives, for one ListBox.
    private sealed class NavFilter : IDisposable
    {
        private readonly ListBox _list;
        private TextBox? _box;
        private TopLevel? _top;

        public TextBlock? Empty { get; private set; }

        public NavFilter(ListBox list)
        {
            _list = list;
            list.TemplateApplied += OnTemplate;
            list.AttachedToVisualTree += OnAttached;
            list.DetachedFromVisualTree += OnDetached;
            Bind(list.GetVisualDescendants().OfType<TextBox>().FirstOrDefault(t => t.Name == "PART_Filter"),
                 list.GetVisualDescendants().OfType<TextBlock>().FirstOrDefault(t => t.Name == "PART_FilterEmpty"));
            if (TopLevel.GetTopLevel(list) is { } top) Hook(top);
        }

        public void Dispose()
        {
            _list.TemplateApplied -= OnTemplate;
            _list.AttachedToVisualTree -= OnAttached;
            _list.DetachedFromVisualTree -= OnDetached;
            if (_box is { Text.Length: > 0 }) _box.Text = string.Empty;
            Filter(_list, null);
            Bind(null, null);
            Hook(null);
        }

        private void OnTemplate(object? sender, TemplateAppliedEventArgs e) =>
            Bind(e.NameScope.Find<TextBox>("PART_Filter"), e.NameScope.Find<TextBlock>("PART_FilterEmpty"));

        private void OnAttached(object? sender, VisualTreeAttachmentEventArgs e) => Hook(TopLevel.GetTopLevel(_list));

        private void OnDetached(object? sender, VisualTreeAttachmentEventArgs e) => Hook(null);

        private void Bind(TextBox? box, TextBlock? empty)
        {
            if (_box is not null)
            {
                _box.TextChanged -= OnText;
                _box.RemoveHandler(InputElement.KeyDownEvent, OnFieldKey);
            }
            _box = box;
            Empty = empty;
            if (box is null) return;
            box.TextChanged += OnText;
            box.AddHandler(InputElement.KeyDownEvent, OnFieldKey, RoutingStrategies.Tunnel);
        }

        private void Hook(TopLevel? top)
        {
            _top?.RemoveHandler(InputElement.KeyDownEvent, OnSlash);
            _top = top;
            top?.AddHandler(InputElement.KeyDownEvent, OnSlash, RoutingStrategies.Bubble);
        }

        private void OnText(object? sender, TextChangedEventArgs e) => Filter(_list, _box?.Text);

        private void OnFieldKey(object? sender, KeyEventArgs e)
        {
            if (_box is null) return;
            switch (e.Key)
            {
                case Key.Escape when !string.IsNullOrEmpty(_box.Text):
                    _box.Text = string.Empty;
                    e.Handled = true;
                    break;
                case Key.Escape:
                    // Left unhandled, so a drawer closes on it as well.
                    (_list.ContainerFromIndex(_list.SelectedIndex) ?? _list).Focus(NavigationMethod.Tab);
                    break;
                case Key.Down:
                    FirstShown(_list)?.Focus(NavigationMethod.Tab);
                    e.Handled = true;
                    break;
                case Key.Up or Key.PageUp or Key.PageDown:
                    e.Handled = true;
                    break;
                case Key.Enter:
                    if (FirstShown(_list) is { } first) _list.SelectedIndex = _list.IndexFromContainer(first);
                    e.Handled = true;
                    break;
            }
        }

        // Bubbling, so a command palette that claims «/» on the way down keeps it.
        private void OnSlash(object? sender, KeyEventArgs e)
        {
            if (e.Handled || e.KeyModifiers != KeyModifiers.None || _box is null || _top is null) return;
            if (e.Key != Key.Oem2 && e.Key != Key.Divide && e.PhysicalKey != PhysicalKey.Slash) return;
            if (_top.FocusManager?.GetFocusedElement() is TextBox) return;
            if (_list.FindAncestorOfType<SplitView>() is { } view)
            {
                if (IsDrawer(view)) { if (!view.IsPaneOpen) Sidebar(view, SidebarState.Open); }
                else if (!view.IsPaneOpen) return;
            }
            if (!_list.IsEffectivelyVisible) return;
            e.Handled = true;
            var box = _box;
            Dispatcher.UIThread.Post(() =>
            {
                box.Focus(NavigationMethod.Tab);
                box.SelectAll();
            }, DispatcherPriority.Loaded);
        }
    }

    private sealed class Observer<T>(Action<T> next) : IObserver<T>
    {
        public void OnCompleted() { }
        public void OnError(Exception error) { }
        public void OnNext(T value) => next(value);
    }
}

/// <summary>The sidebar's new state and whether the shell is a drawer.</summary>
public sealed class SidebarChangedEventArgs : RoutedEventArgs
{
    internal SidebarChangedEventArgs(RoutedEvent routedEvent, SidebarState state, bool isDrawer) : base(routedEvent)
    {
        State = state;
        IsDrawer = isDrawer;
    }

    public SidebarState State { get; }
    public bool IsDrawer { get; }
}

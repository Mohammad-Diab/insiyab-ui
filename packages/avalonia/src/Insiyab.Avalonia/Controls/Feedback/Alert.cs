using Avalonia;
using Avalonia.Animation.Easings;
using Avalonia.Controls;
using Avalonia.Controls.Metadata;
using Avalonia.Controls.Primitives;
using Avalonia.Data;
using Avalonia.Interactivity;
using Avalonia.Media;
using Avalonia.Styling;

namespace Insiyab.Avalonia.Controls;

/// <summary>The notched alert, the web's <c>.ins-alert</c>: a solid circle with the icon nested in a bite cut from the tinted message; <c>inset</c> puts a smaller circle inside the message instead. Tone classes <c>ok info warn bad</c>. Its <see cref="Action"/> (a retry, a way out) sits on the text's line at its end, centred on the text, and goes under the text only where the line is too narrow.</summary>
[TemplatePart("PART_Message", typeof(Border))]
[TemplatePart("PART_Close", typeof(Button))]
public class Alert : ContentControl, IWords
{
    private static Words.Own[]? s_words;

    private static Words.Own[] OwnWords => s_words ??= [new(CloseLabelProperty, "alert.close")];

    void IWords.Reword() => Words.Refill(this, OwnWords);

    public Alert()
    {
        Words.Fill(this, OwnWords);
        Classes.CollectionChanged += (_, _) => Bite();
    }

    // The bite is 1.65rem, a little more than half the 2.75rem circle, which leaves the hairline gap.
    private const double BiteRadius = 26.4;

    /// <summary>The class that puts a small circle inside the message, with no bite.</summary>
    internal const string InsetClass = "inset";

    public static readonly StyledProperty<Geometry?> IconProperty =
        AvaloniaProperty.Register<Alert, Geometry?>(nameof(Icon));

    public static readonly StyledProperty<IBrush?> IconBackgroundProperty =
        AvaloniaProperty.Register<Alert, IBrush?>(nameof(IconBackground));

    public static readonly StyledProperty<IBrush?> IconForegroundProperty =
        AvaloniaProperty.Register<Alert, IBrush?>(nameof(IconForeground));

    public static readonly StyledProperty<object?> ActionProperty =
        AvaloniaProperty.Register<Alert, object?>(nameof(Action));

    public static readonly StyledProperty<bool> IsDismissibleProperty =
        AvaloniaProperty.Register<Alert, bool>(nameof(IsDismissible));

    public static readonly StyledProperty<string> CloseLabelProperty =
        AvaloniaProperty.Register<Alert, string>(nameof(CloseLabel), "إغلاق التنبيه");

    /// <summary>Raised once the alert has been dismissed and hidden, the web's <c>ins:dismiss</c>.</summary>
    public static readonly RoutedEvent<RoutedEventArgs> DismissedEvent =
        RoutedEvent.Register<Alert, RoutedEventArgs>(nameof(Dismissed), RoutingStrategies.Bubble);

    private Border? _message;
    private Button? _close;
    private bool _going;

    public Geometry? Icon { get => GetValue(IconProperty); set => SetValue(IconProperty, value); }

    /// <summary>The circle's solid fill, the tone's saturated hue.</summary>
    public IBrush? IconBackground { get => GetValue(IconBackgroundProperty); set => SetValue(IconBackgroundProperty, value); }

    /// <summary>The glyph's colour on the circle.</summary>
    public IBrush? IconForeground { get => GetValue(IconForegroundProperty); set => SetValue(IconForegroundProperty, value); }

    /// <summary>What the alert offers (a button, or a few in a panel): on the text's line at its end, centred on the text, as Material's banner and Primer's banner place theirs; under the text, at its start, only where the text beside it would be squeezed. A hidden action takes no room.</summary>
    public object? Action { get => GetValue(ActionProperty); set => SetValue(ActionProperty, value); }

    /// <summary>Shows the bare close button that dismisses the alert, the web's <c>ins-close</c> with <c>data-ins-dismiss</c>.</summary>
    public bool IsDismissible { get => GetValue(IsDismissibleProperty); set => SetValue(IsDismissibleProperty, value); }

    /// <summary>The close button's accessible name.</summary>
    public string CloseLabel { get => GetValue(CloseLabelProperty); set => SetValue(CloseLabelProperty, value); }

    public event EventHandler<RoutedEventArgs>? Dismissed { add => AddHandler(DismissedEvent, value); remove => RemoveHandler(DismissedEvent, value); }

    protected override void OnApplyTemplate(TemplateAppliedEventArgs e)
    {
        base.OnApplyTemplate(e);
        if (_message is not null) _message.SizeChanged -= OnMessageSized;
        if (_close is not null) _close.Click -= OnCloseClick;
        _message = e.NameScope.Find<Border>("PART_Message");
        _close = e.NameScope.Find<Button>("PART_Close");
        if (_message is not null) _message.SizeChanged += OnMessageSized;
        if (_close is not null) _close.Click += OnCloseClick;
        Bite();
    }

    private void OnMessageSized(object? sender, SizeChangedEventArgs e) => Bite();

    // The bite is centred on the message's start edge, where the circle's centre sits; RTL mirrors it with the rest of the layout; an inset alert has none.
    private void Bite()
    {
        if (_message is null) return;
        var size = _message.Bounds.Size;
        _message.Clip = Classes.Contains(InsetClass) || size.Height <= 0 ? null : new CombinedGeometry(GeometryCombineMode.Exclude,
            new RectangleGeometry(new Rect(size)),
            new EllipseGeometry(new Rect(-BiteRadius, size.Height / 2 - BiteRadius, BiteRadius * 2, BiteRadius * 2)));
    }

    // It arrives from the leading edge: an interruption that slides in reads as one.
    protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
    {
        base.OnAttachedToVisualTree(e);
        Entrance.Play(this, EntranceEffect.Slide);
    }

    private void OnCloseClick(object? sender, RoutedEventArgs e) => Dismiss();

    /// <summary>Fades the alert, closes its space and hides it; <c>IsVisible = true</c> brings it back.</summary>
    public void Dismiss()
    {
        if (_going || !IsVisible) return;
        _going = true;
        var height = Bounds.Height;
        var exit = this.TryFindResource("InsTExit", ActualThemeVariant, out var t) && t is TimeSpan span ? span : TimeSpan.FromMilliseconds(180);
        var ease = this.TryFindResource("InsEase", ActualThemeVariant, out var e) && e is Easing found ? found : new SplineEasing(0.22, 1, 0.36, 1);
        if (height > 0 && IsEffectivelyVisible && Seen.Now(this) && !Motion.IsStill(this) && TopLevel.GetTopLevel(this) is { } top)
            Fold(top, height, (exit * 2).TotalMilliseconds, ease);
        else
            Hide();
    }

    // It fades over the first 45% of the time, then its space closes. The motion is stepped from the window's frames, its values laid over the alert's own at animation priority; in its last frame the alert is hidden first and its values let go after, so it is never drawn back at rest in between. (Avalonia's Animation let its values go in its last frame and the awaited code hid the alert a dispatcher turn later: that frame drew the whole alert again.)
    private void Fold(TopLevel top, double height, double length, Easing ease)
    {
        IDisposable? opacity = null, size = null;
        var start = double.NaN;
        void Hold(double o, double h)
        {
            opacity?.Dispose();
            size?.Dispose();
            opacity = SetValue(OpacityProperty, o, BindingPriority.Animation);
            size = SetValue(HeightProperty, h, BindingPriority.Animation);
        }
        void Frame(TimeSpan now)
        {
            if (double.IsNaN(start)) start = now.TotalMilliseconds;
            var t = (now.TotalMilliseconds - start) / length;
            if (t >= 1 || TopLevel.GetTopLevel(this) is null)
            {
                Hide();
                opacity?.Dispose();
                size?.Dispose();
                return;
            }
            var p = ease.Ease(Math.Max(0, t));
            Hold(p < 0.45 ? 1 - p / 0.45 : 0, p < 0.45 ? height : height * (1 - (p - 0.45) / 0.55));
            top.RequestAnimationFrame(Frame);
        }
        Hold(1, height);
        top.RequestAnimationFrame(Frame);
    }

    private void Hide()
    {
        SetCurrentValue(IsVisibleProperty, false);
        _going = false;
        RaiseEvent(new RoutedEventArgs(DismissedEvent, this));
    }
}

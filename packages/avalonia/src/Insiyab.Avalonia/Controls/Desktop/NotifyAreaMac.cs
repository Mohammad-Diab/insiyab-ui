using System.Runtime.Versioning;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Threading;

namespace Insiyab.Avalonia.Controls;

/// <summary>The Mac's side of a <see cref="NotifyAreaIcon"/>: an icon in the menu bar (Avalonia's <see cref="TrayIcon"/>, an <c>NSStatusItem</c> through Avalonia.Native) with the icon's rows as its menu. macOS opens the menu itself on a click: Avalonia passes AppKit's <c>menuNeedsUpdate:</c> on as <see cref="NativeMenu.NeedsUpdate"/>, where the rows are asked for again (<see cref="NotifyAreaIcon.MenuOpening"/>) and laid in before the menu shows (Avalonia applies a changed menu at once there). A click on the icon only opens the menu (Avalonia raises no <see cref="TrayIcon.Clicked"/> on macOS), so <see cref="NotifyAreaIcon.Activated"/> does not come. No balloons: the Mac's notification center is the app's. The menu runs in the app's own direction, as AppKit lays out its menus (no per-menu direction). Written without a Mac: untested.</summary>
[SupportedOSPlatform("macos")]
internal sealed class MacNotifyArea : INotifyAreaShell
{
    private readonly TrayIcon _icon;
    private readonly WindowIcon _picture;
    private readonly NativeMenu _menu = new();
    private bool _added, _disposed;

    private MacNotifyArea(WindowIcon picture)
    {
        _picture = picture;
        _icon = new TrayIcon { Icon = picture, Menu = _menu, IsVisible = true };
        _icon.Clicked += (_, _) => Raised?.Invoke(NotifyAreaEvent.Activated, 0, 0);
        _menu.NeedsUpdate += (_, _) => Raised?.Invoke(NotifyAreaEvent.Menu, 0, 0);
    }

    public Action<NotifyAreaEvent, int, int>? Raised { get; set; }

    /// <summary>The icon's side in the menu bar, made from .ico bytes (Avalonia decodes them; the menu bar scales the picture to its height); null without an application.</summary>
    internal static MacNotifyArea? TryMake(byte[] ico)
    {
        if (!OperatingSystem.IsMacOS() || Application.Current is null) return null;
        using var stream = new MemoryStream(ico, writable: false);
        return new MacNotifyArea(new WindowIcon(stream));
    }

    /// <summary>Puts the icon in the menu bar (the application's <see cref="TrayIcon.IconsProperty"/> set, added to when the app has one); true once Avalonia made its status item. The rows are asked for once just after, so the first menu has them.</summary>
    public bool Add(string tip)
    {
        if (_disposed) return false;
        _icon.ToolTipText = tip;
        if (_added) return true;
        if (Application.Current is not { } app) return false;
        var icons = TrayIcon.GetIcons(app);
        if (icons is null)
        {
            icons = new TrayIcons();
            TrayIcon.SetIcons(app, icons);
        }
        if (!icons.Contains(_icon)) icons.Add(_icon);
        // Avalonia makes the platform's icon as it is attached; without one (no status bar) its exporter is null
        _added = _icon.NativeMenuExporter is not null;
        if (!_added)
        {
            icons.Remove(_icon);
            return false;
        }
        Dispatcher.UIThread.Post(() =>
        {
            if (!_disposed) Raised?.Invoke(NotifyAreaEvent.Menu, 0, 0);
        });
        return true;
    }

    public void SetTip(string tip) => _icon.ToolTipText = tip;

    // the Mac's notification center is the app's
    public void ShowBalloon(string title, string text, NotifyAreaLevel level)
    {
    }

    /// <summary>Lays the rows into the status item's menu (ticks as a check mark, greyed rows disabled); a row picked raises its own click. The menu shows where macOS puts it: 0 comes back.</summary>
    public int ShowMenu(IReadOnlyList<NotifyAreaMenuItem> rows, int x, int y, bool rightToLeft)
    {
        if (_disposed) return 0;
        _menu.Items.Clear();
        foreach (var row in rows)
        {
            if (row.IsSeparator)
            {
                _menu.Items.Add(new NativeMenuItemSeparator());
                continue;
            }
            var item = new NativeMenuItem(StatusNotifier.Label(row.Text)) // Avalonia drops a lone "_" as an access key marker on macOS: doubled, a text's own stay
            {
                IsEnabled = row.IsEnabled,
                ToggleType = row.IsChecked ? MenuItemToggleType.CheckBox : MenuItemToggleType.None,
                IsChecked = row.IsChecked,
            };
            var picked = row;
            item.Click += (_, _) =>
            {
                if (!_disposed && picked.IsEnabled) picked.RaiseClick();
            };
            _menu.Items.Add(item);
        }
        return 0;
    }

    /// <summary>A black picture on clear (PNG or ICO bytes) that the menu bar draws as a template, in its own colour in light and dark (<see cref="MacOSProperties.IsTemplateIconProperty"/>); null brings the coloured icon back.</summary>
    internal void SetTemplate(byte[]? template)
    {
        if (_disposed) return;
        if (template is null)
        {
            MacOSProperties.SetIsTemplateIcon(_icon, false);
            _icon.Icon = _picture;
            return;
        }
        using var stream = new MemoryStream(template, writable: false);
        _icon.Icon = new WindowIcon(stream);
        MacOSProperties.SetIsTemplateIcon(_icon, true);
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        Raised = null;
        if (Application.Current is { } app && TrayIcon.GetIcons(app) is { } icons) icons.Remove(_icon);
        _icon.Dispose();
    }
}

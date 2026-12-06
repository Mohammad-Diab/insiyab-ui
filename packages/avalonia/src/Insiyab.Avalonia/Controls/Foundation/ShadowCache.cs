using Avalonia;
using Avalonia.Media;
using Avalonia.Styling;

namespace Insiyab.Avalonia.Controls;

/// <summary>On Windows, a template's shadow part (<c>PART_Shadow</c>: a <see cref="TemplateBorder"/> that draws a shadow and nothing else, behind every button, field and picker) is drawn once into its own cache and placed from there. Avalonia's Windows renderer (Skia on the GPU, in the WinUI or DirectComposition window that the window material needs) redraws only the changed part of the window each frame, and a shadow's blur that the edge of such a part cuts while a neighbour's shadow eases (a hovered button's) comes out too dark along that edge, frame after frame: a short line stays in the next button's shadow tail once the pointer leaves, until something redraws it whole. A cached shadow is blurred whole in its own surface, so no cut edge reaches its blur. Windows only: the line was seen there alone (a plain Avalonia app with none of this library draws it too, in every Windows rendering mode but the redirection surface), and a cache per button costs memory a phone keeps.</summary>
internal static class ShadowCache
{
    internal static void Register(Styles root)
    {
        if (!Os.IsWindows)
            return;
        root.Add(new Style(x => x.OfType<TemplateBorder>().Name("PART_Shadow"))
        {
            Setters = { new Setter(Visual.CacheModeProperty, new BitmapCache()) },
        });
    }
}

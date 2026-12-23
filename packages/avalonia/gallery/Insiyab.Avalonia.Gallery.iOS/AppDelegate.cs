using Avalonia.iOS;
using Foundation;
using UIKit;

namespace Insiyab.Avalonia.Gallery.iOS;

// The base class hands each scene its window, so the plist declares a scene manifest.
[Register("AppDelegate")]
public class AppDelegate : AvaloniaAppDelegate<App>
{
}

public static class MainClass
{
    public static void Main(string[] args) => UIApplication.Main(args, null, typeof(AppDelegate));
}

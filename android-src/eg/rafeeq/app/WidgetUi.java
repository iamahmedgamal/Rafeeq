package eg.rafeeq.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

// Shared helpers for the four home-screen widgets: resource lookup by name, current size, deep links.
final class WidgetUi {
  private WidgetUi() {}

  static int id(Context c, String name) { return c.getResources().getIdentifier(name, "id", c.getPackageName()); }
  static int layout(Context c, String name) { return c.getResources().getIdentifier(name, "layout", c.getPackageName()); }
  static int drawable(Context c, String name) { return c.getResources().getIdentifier(name, "drawable", c.getPackageName()); }

  // {width, height} in dp of the widget as currently placed (portrait values; the launcher reports min sizes).
  static int[] sizeDp(AppWidgetManager mgr, int widgetId) {
    Bundle o = mgr.getAppWidgetOptions(widgetId);
    int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
    int h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
    return new int[] { w > 0 ? w : 180, h > 0 ? h : 110 };
  }

  static PendingIntent open(Context c, int requestCode, String tabQuery) {
    Intent launch = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
    if (launch == null) launch = new Intent();
    else if (tabQuery != null) launch.setAction(Intent.ACTION_VIEW).setData(Uri.parse("eg.rafeeq.app://open?" + tabQuery));
    return PendingIntent.getActivity(c, requestCode, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  // "14:42" -> "2:42 م". Digits stay Latin. Returns "--:--" for an unreadable value.
  static String time12(String hhmm) {
    if (hhmm == null) return "--:--";
    try {
      String[] p = hhmm.trim().split(" ")[0].split(":");
      int h = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]);
      if (h < 0 || h > 23 || m < 0 || m > 59) return "--:--";
      String suffix = h >= 12 ? "م" : "ص";
      int h12 = h % 12 == 0 ? 12 : h % 12;
      return h12 + ":" + (m < 10 ? "0" : "") + m + " " + suffix;
    } catch (Exception e) { return "--:--"; }
  }
}

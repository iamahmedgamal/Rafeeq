package eg.rafeeq.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

// The Hijri date on the home screen. The date itself is decided by the app (the announced Egyptian table, with
// its estimate mark when the table stops), so this widget draws what the app last wrote and says so plainly when
// that is not today's date: a Hijri date that quietly stays a day behind is worse than a line asking to open the app.
public class HijriWidgetProvider extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String title = sp.getString("hijriTitle", "التاريخ الهجري");
    String main = sp.getString("hijriMain", "—");
    String sub = sp.getString("hijriSub", "");
    String day = sp.getString("hijriDate", "");
    String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    if (!day.isEmpty() && !day.equals(today)) sub = "افتح رفيق لتحديث التاريخ";
    PendingIntent open = WidgetUi.open(context, 9950, "tab=worship&sub=prayers");
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 90 || size[0] < 130;
      int layoutId = WidgetUi.layout(context, compact ? "wg_hijri_compact" : "wg_hijri_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wh_title"), title);
      rv.setTextViewText(WidgetUi.id(context, "wh_main"), main);
      rv.setTextViewText(WidgetUi.id(context, "wh_sub"), sub);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), open);
      mgr.updateAppWidget(id, rv);
    }
  }
}

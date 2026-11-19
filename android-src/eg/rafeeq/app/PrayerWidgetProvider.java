package eg.rafeeq.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class PrayerWidgetProvider extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) {
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String title = sp.getString("prayerTitle", "🕌 الصلاة القادمة");
    String main = sp.getString("prayerMain", "مواقيت الصلاة");
    String sub = sp.getString("prayerSub", "افتح رفيق للتحديث");
    Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    PendingIntent pi = PendingIntent.getActivity(context, 0, launch != null ? launch : new Intent(), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    for (int id : ids) {
      RemoteViews rv = new RemoteViews(context.getPackageName(), context.getResources().getIdentifier("widget_rafeeq_card", "layout", context.getPackageName()));
      rv.setTextViewText(context.getResources().getIdentifier("widget_title", "id", context.getPackageName()), title);
      rv.setTextViewText(context.getResources().getIdentifier("widget_main", "id", context.getPackageName()), main);
      rv.setTextViewText(context.getResources().getIdentifier("widget_sub", "id", context.getPackageName()), sub);
      rv.setOnClickPendingIntent(context.getResources().getIdentifier("widget_root", "id", context.getPackageName()), pi);
      mgr.updateAppWidget(id, rv);
    }
  }
}

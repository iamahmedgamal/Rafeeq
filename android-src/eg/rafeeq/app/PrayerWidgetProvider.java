package eg.rafeeq.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.util.Calendar;

public class PrayerWidgetProvider extends AppWidgetProvider {
  private static int toMins(String hhmm) {
    if (hhmm == null) return -1;
    try {
      String clean = hhmm.trim().split(" ")[0];
      String[] p = clean.split(":");
      return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
    } catch (Exception e) { return -1; }
  }

  private static void scheduleNextRefresh(Context context, int nextMins, boolean tomorrow) {
    if (nextMins < 0) return;
    try {
      AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
      if (am == null) return;
      Calendar target = Calendar.getInstance();
      if (tomorrow) target.add(Calendar.DAY_OF_YEAR, 1);
      target.set(Calendar.HOUR_OF_DAY, nextMins / 60);
      target.set(Calendar.MINUTE, nextMins % 60);
      target.set(Calendar.SECOND, 2);
      target.set(Calendar.MILLISECOND, 0);
      AppWidgetManager mgr = AppWidgetManager.getInstance(context);
      int[] ids = mgr.getAppWidgetIds(new ComponentName(context, PrayerWidgetProvider.class));
      if (ids == null || ids.length == 0) return;
      Intent i = new Intent(context, PrayerWidgetProvider.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
      i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
      PendingIntent pi = PendingIntent.getBroadcast(context, 9910, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      am.set(AlarmManager.RTC, target.getTimeInMillis(), pi);
    } catch (Exception ignored) {}
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) {
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String title = sp.getString("prayerTitle", "🕌 الصلاة القادمة");
    String main = sp.getString("prayerMain", "مواقيت الصلاة");
    String sub = sp.getString("prayerGov", sp.getString("prayerSub", "القاهرة الكبرى"));

    String[][] prayers = {
      {"الفجر", sp.getString("prayerFajr", "")},
      {"الظهر", sp.getString("prayerDhuhr", "")},
      {"العصر", sp.getString("prayerAsr", "")},
      {"المغرب", sp.getString("prayerMaghrib", "")},
      {"العشاء", sp.getString("prayerIsha", "")}
    };
    Calendar cal = Calendar.getInstance();
    int nowMins = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
    String nextName = "";
    String nextTime = "";
    int nextMins = -1;
    boolean tomorrow = false;
    for (String[] pr : prayers) {
      int pm = toMins(pr[1]);
      if (pm > nowMins) { nextName = pr[0]; nextTime = pr[1]; nextMins = pm; break; }
    }
    if (nextName.isEmpty() && !prayers[0][1].isEmpty()) {
      nextName = "الفجر (غداً)";
      nextTime = prayers[0][1];
      nextMins = toMins(prayers[0][1]);
      tomorrow = true;
    }
    if (!nextName.isEmpty()) {
      main = nextName + " · " + nextTime;
      scheduleNextRefresh(context, nextMins, tomorrow);
    }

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

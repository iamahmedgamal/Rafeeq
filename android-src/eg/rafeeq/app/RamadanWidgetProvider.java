package eg.rafeeq.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

// How many days are left until Ramadan, counted by the widget itself from the date the app wrote. One refresh a
// day is enough, so it sets a single alarm just after midnight and re-arms it on every fire; nothing else about
// this widget ever changes during the day.
public class RamadanWidgetProvider extends AppWidgetProvider {
  static final String ACTION_DAY = "eg.rafeeq.app.RAMADAN_DAY";

  @Override
  public void onReceive(Context context, Intent intent) {
    String action = intent == null ? null : intent.getAction();
    if (ACTION_DAY.equals(action)
      || Intent.ACTION_BOOT_COMPLETED.equals(action)
      || Intent.ACTION_TIME_CHANGED.equals(action)
      || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
      || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
      AppWidgetManager mgr = AppWidgetManager.getInstance(context);
      int[] ids = mgr.getAppWidgetIds(new ComponentName(context, RamadanWidgetProvider.class));
      render(context, mgr, ids);
      scheduleDaily(context);
      if (ACTION_DAY.equals(action)) return;
    }
    super.onReceive(context, intent);
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) {
    render(context, mgr, ids);
    scheduleDaily(context);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  @Override
  public void onDisabled(Context context) {
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (am != null) am.cancel(dailyIntent(context));
    super.onDisabled(context);
  }

  private static PendingIntent dailyIntent(Context context) {
    Intent i = new Intent(context, RamadanWidgetProvider.class).setAction(ACTION_DAY);
    return PendingIntent.getBroadcast(context, 9970, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private static void scheduleDaily(Context context) {
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    Calendar next = Calendar.getInstance();
    next.add(Calendar.DAY_OF_YEAR, 1);
    next.set(Calendar.HOUR_OF_DAY, 0);
    next.set(Calendar.MINUTE, 2);
    next.set(Calendar.SECOND, 0);
    next.set(Calendar.MILLISECOND, 0);
    PendingIntent pi = dailyIntent(context);
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pi);
      else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pi);
    } catch (Exception e) {
      try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pi); } catch (Exception ignored) {}
    }
  }

  // Days from today to the first of Ramadan, both counted at local midnight so a partial day never rounds the
  // countdown down by one. Inside Ramadan the widget counts up instead of down.
  static int daysTo(String startDate, long now) {
    try {
      SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
      fmt.setTimeZone(TimeZone.getDefault());
      Date start = fmt.parse(startDate);
      if (start == null) return Integer.MIN_VALUE;
      Calendar a = Calendar.getInstance();
      a.setTimeInMillis(now);
      Calendar b = Calendar.getInstance();
      b.setTimeInMillis(start.getTime());
      // Both are taken at local midnight by the calendar, so the difference of the two midnights is whole days even
      // across a daylight-saving change.
      long diff = Math.round((b.getTimeInMillis() - a.getTimeInMillis()) / 86400000.0);
      return (int) diff;
    } catch (Exception e) {
      return Integer.MIN_VALUE;
    }
  }

  static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String title = sp.getString("ramadanTitle", "رمضان");
    String start = sp.getString("ramadanStart", "");
    String dateLabel = sp.getString("ramadanDate", "");
    String main = "—";
    String sub = dateLabel;
    int days = start.isEmpty() ? Integer.MIN_VALUE : daysTo(start, System.currentTimeMillis());
    if (days == Integer.MIN_VALUE) {
      main = "افتح رفيق";
      sub = "لتحديد بداية رمضان";
    } else if (days > 1) {
      main = "فاضل " + days + " يوم";
      sub = dateLabel.isEmpty() ? "١ رمضان" : dateLabel;
    } else if (days == 1) {
      main = "بكرة أول رمضان";
    } else if (days == 0) {
      main = "رمضان كريم";
      sub = "أول يوم";
    } else {
      int dayOf = -days + 1;
      if (dayOf <= 30) { main = "يوم " + dayOf + " من رمضان"; }
      else { main = "كل عام وأنت بخير"; sub = dateLabel; }
    }
    PendingIntent open = WidgetUi.open(context, 9971, "tab=worship&sub=prayers");
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 90 || size[0] < 130;
      int layoutId = WidgetUi.layout(context, compact ? "wg_ramadan_compact" : "wg_ramadan_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wr_title"), title);
      rv.setTextViewText(WidgetUi.id(context, "wr_main"), main);
      rv.setTextViewText(WidgetUi.id(context, "wr_sub"), sub);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), open);
      mgr.updateAppWidget(id, rv);
    }
  }
}

package eg.rafeeq.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;
import java.text.SimpleDateFormat;
import org.json.JSONArray;
import org.json.JSONObject;

public class PrayerWidgetProvider extends AppWidgetProvider {
  private static int toMins(String hhmm) {
    if (hhmm == null) return -1;
    try {
      String clean = hhmm.trim().split(" ")[0];
      String[] p = clean.split(":");
      int hours = Integer.parseInt(p[0]), minutes = Integer.parseInt(p[1]);
      return hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60 ? hours * 60 + minutes : -1;
    } catch (Exception e) { return -1; }
  }

  private static String fmtTime(String t) {
    if (t == null || t.trim().isEmpty()) return "--:--";
    return t.trim().split(" ")[0];
  }

  private static void scheduleNextRefresh(Context context) {
    try {
      AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
      if (am == null) return;
      Calendar target = Calendar.getInstance();
      // Recompute countdown and select the new dated table after midnight.
      target.add(Calendar.MINUTE, 1);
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
    String gov = sp.getString("prayerGov", sp.getString("prayerSub", "القاهرة الكبرى"));
    String timezone = sp.getString("prayerTimezone", "Africa/Cairo");
    SimpleDateFormat dateFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    TimeZone prayerZone = TimeZone.getTimeZone(timezone);
    dateFormat.setTimeZone(prayerZone);
    Calendar cal = Calendar.getInstance(prayerZone);
    String today = dateFormat.format(cal.getTime());
    Calendar nextDay = (Calendar) cal.clone();
    nextDay.add(Calendar.DAY_OF_YEAR, 1);
    String tomorrowDate = dateFormat.format(nextDay.getTime());
    JSONObject timings = null;
    JSONObject tomorrowTimings = null;
    boolean fresh = today.equals(sp.getString("prayerDate", ""));
    try {
      JSONArray days = new JSONArray(sp.getString("prayerCalendar", "[]"));
      for (int idx = 0; idx < days.length(); idx++) {
        JSONObject day = days.getJSONObject(idx);
        String dateKey = day.optString("dateKey");
        if (today.equals(dateKey)) timings = day.optJSONObject("timings");
        if (tomorrowDate.equals(dateKey)) tomorrowTimings = day.optJSONObject("timings");
        if (timings != null && tomorrowTimings != null) break;
      }
    } catch (Exception ignored) {}
    String f = fmtTime(timings != null ? timings.optString("Fajr") : fresh ? sp.getString("prayerFajr", "") : "");
    String d = fmtTime(timings != null ? timings.optString("Dhuhr") : fresh ? sp.getString("prayerDhuhr", "") : "");
    String a = fmtTime(timings != null ? timings.optString("Asr") : fresh ? sp.getString("prayerAsr", "") : "");
    String m = fmtTime(timings != null ? timings.optString("Maghrib") : fresh ? sp.getString("prayerMaghrib", "") : "");
    String is = fmtTime(timings != null ? timings.optString("Isha") : fresh ? sp.getString("prayerIsha", "") : "");

    String[][] prayers = {
      {"الفجر", f}, {"الظهر", d}, {"العصر", a}, {"المغرب", m}, {"العشاء", is}
    };
    int nowMins = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
    int nextIdx = -1;
    int nextMins = -1;
    boolean tomorrow = false;
    for (int idx = 0; idx < prayers.length; idx++) {
      int pm = toMins(prayers[idx][1]);
      if (pm > nowMins) { nextIdx = idx; nextMins = pm; break; }
    }
    int tomorrowFajr = tomorrowTimings == null ? -1 : toMins(tomorrowTimings.optString("Fajr"));
    if (nextMins < 0 && tomorrowFajr >= 0) {
      nextIdx = 0;
      nextMins = tomorrowFajr;
      tomorrow = true;
    }
    String countdown;
    if (nextMins >= 0) {
      Calendar target = (Calendar) (tomorrow ? nextDay : cal).clone();
      target.set(Calendar.HOUR_OF_DAY, nextMins / 60);
      target.set(Calendar.MINUTE, nextMins % 60);
      target.set(Calendar.SECOND, 0);
      target.set(Calendar.MILLISECOND, 0);
      int diff = (int) Math.max(0, Math.ceil((target.getTimeInMillis() - cal.getTimeInMillis()) / 60000.0));
      int hh = diff / 60, mm = diff % 60;
      countdown = prayers[nextIdx][0] + " · -" + (hh > 0 ? hh + "س " : "") + mm + "د";

    } else {
      countdown = "افتح رفيق لتحديث مواقيت اليوم";

    }

    scheduleNextRefresh(context);

    Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    PendingIntent pi = PendingIntent.getActivity(context, 0, launch != null ? launch : new Intent(), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    String pkg = context.getPackageName();
    int layoutId = context.getResources().getIdentifier("widget_prayer_card", "layout", pkg);
    if (layoutId == 0) layoutId = context.getResources().getIdentifier("widget_rafeeq_card", "layout", pkg);

    String[] timeIds = {"wp_fajr_t", "wp_dhuhr_t", "wp_asr_t", "wp_maghrib_t", "wp_isha_t"};
    String[] nameIds = {"wp_fajr_n", "wp_dhuhr_n", "wp_asr_n", "wp_maghrib_n", "wp_isha_n"};
    for (int id : ids) {
      RemoteViews rv = new RemoteViews(pkg, layoutId);
      int govId = context.getResources().getIdentifier("wp_gov", "id", pkg);
      int nextId = context.getResources().getIdentifier("wp_next", "id", pkg);
      if (govId != 0) rv.setTextViewText(govId, "📍 " + gov);
      if (nextId != 0) rv.setTextViewText(nextId, countdown);
      for (int k = 0; k < 5; k++) {
        int tid = context.getResources().getIdentifier(timeIds[k], "id", pkg);
        int nid = context.getResources().getIdentifier(nameIds[k], "id", pkg);
        if (tid != 0) {
          rv.setTextViewText(tid, prayers[k][1]);
          rv.setTextColor(tid, !tomorrow && k == nextIdx ? Color.parseColor("#F4B942") : Color.parseColor("#FFFFFF"));
        }
        if (nid != 0) {
          rv.setTextColor(nid, !tomorrow && k == nextIdx ? Color.parseColor("#F4B942") : Color.parseColor("#BDE5D9"));
        }
      }
      int rootId = context.getResources().getIdentifier("widget_root", "id", pkg);
      if (rootId != 0) rv.setOnClickPendingIntent(rootId, pi);
      mgr.updateAppWidget(id, rv);
    }
  }
}

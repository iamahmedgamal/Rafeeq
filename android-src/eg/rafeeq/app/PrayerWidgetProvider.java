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

  private static PendingIntent refreshIntent(Context context) {
    Intent intent = new Intent(context, PrayerWidgetProvider.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
    return PendingIntent.getBroadcast(context, 9910, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private static void scheduleNextRefresh(Context context, long at) {
    AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (alarms != null) alarms.set(AlarmManager.RTC, at, refreshIntent(context));
  }

  @Override
  public void onDisabled(Context context) {
    AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (alarms != null) alarms.cancel(refreshIntent(context));
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    String action = intent.getAction();
    if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
        || Intent.ACTION_TIME_CHANGED.equals(action) || (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action)
        && !intent.hasExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS))) {
      AppWidgetManager widgets = AppWidgetManager.getInstance(context);
      onUpdate(context, widgets, widgets.getAppWidgetIds(new ComponentName(context, PrayerWidgetProvider.class)));
    } else super.onReceive(context, intent);
  }

  private static final String[] HIJRI_MONTHS = {"محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"};

  // Umm al-Qura Hijri date, Latin digits. Empty when the device API cannot compute it (below API 24).
  private static String hijriLabel(Calendar cal) {
    if (android.os.Build.VERSION.SDK_INT < 24) return "";
    try {
      android.icu.util.IslamicCalendar h = new android.icu.util.IslamicCalendar(new android.icu.util.ULocale("ar@calendar=islamic-umalqura"));
      h.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
      h.setTimeInMillis(cal.getTimeInMillis());
      int m = h.get(android.icu.util.Calendar.MONTH);
      if (m < 0 || m > 11) return "";
      return h.get(android.icu.util.Calendar.DAY_OF_MONTH) + " " + HIJRI_MONTHS[m] + " " + h.get(android.icu.util.Calendar.YEAR);
    } catch (Throwable t) { return ""; }
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, android.os.Bundle newOptions) {
    onUpdate(context, mgr, new int[] { id });
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null || ids.length == 0) return;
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
    Calendar midnight = (Calendar) nextDay.clone();
    midnight.set(Calendar.HOUR_OF_DAY, 0);
    midnight.set(Calendar.MINUTE, 0);
    midnight.set(Calendar.SECOND, 2);
    midnight.set(Calendar.MILLISECOND, 0);
    long now = cal.getTimeInMillis();
    long refreshAt = midnight.getTimeInMillis();
    if (nextMins >= 0) {
      Calendar target = (Calendar) (tomorrow ? nextDay : cal).clone();
      target.set(Calendar.HOUR_OF_DAY, nextMins / 60);
      target.set(Calendar.MINUTE, nextMins % 60);
      target.set(Calendar.SECOND, 0);
      target.set(Calendar.MILLISECOND, 0);
      int diff = (int) Math.max(0, Math.ceil((target.getTimeInMillis() - cal.getTimeInMillis()) / 60000.0));
      int hh = diff / 60, mm = diff % 60;
      long interval = diff <= 10 ? 60000L : 5 * 60000L;
      refreshAt = Math.min(refreshAt, Math.min(target.getTimeInMillis() + 1000, now + interval));
      countdown = "بعد " + (hh > 0 ? hh + "س " : "") + mm + "د";

    } else {
      countdown = "افتح رفيق لتحديث مواقيت اليوم";

    }

    scheduleNextRefresh(context, refreshAt);

    PendingIntent pi = WidgetUi.open(context, 9911, "tab=worship&sub=prayers");
    String nextName = nextIdx >= 0 ? prayers[nextIdx][0] : "الصلاة القادمة";
    String nextTime = nextIdx >= 0 ? (tomorrow ? WidgetUi.time12(tomorrowTimings != null ? tomorrowTimings.optString("Fajr") : "") : WidgetUi.time12(prayers[nextIdx][1])) : "--:--";
    String[] keys = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    String hijri = hijriLabel(cal);
    String phase = "night";
    for (int k = 0; k < prayers.length; k++) {
      int pm = toMins(prayers[k][1]);
      if (pm >= 0 && pm <= nowMins) phase = keys[k];
    }
    int phaseRes = WidgetUi.drawable(context, "wg_ph_" + phase);
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean full = size[0] >= 240 && size[1] >= 100;
      int layoutId = WidgetUi.layout(context, full ? "wg_prayer_full" : "wg_prayer_compact");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wp_gov"), "رفيق · مواقيت الصلاة · " + gov);
      rv.setTextViewText(WidgetUi.id(context, "wp_name"), nextName);
      rv.setTextViewText(WidgetUi.id(context, "wp_time"), nextTime);
      rv.setTextViewText(WidgetUi.id(context, "wp_cd"), countdown);
      if (phaseRes != 0) rv.setImageViewResource(WidgetUi.id(context, "wp_icon"), phaseRes);
      if (!hijri.isEmpty()) rv.setTextViewText(WidgetUi.id(context, "wp_hijri"), hijri);
      if (full) {
        rv.setTextViewText(WidgetUi.id(context, "wp_label"), tomorrow ? "فجر بكرة" : "الصلاة القادمة");
        for (int k = 0; k < 5; k++) {
          boolean on = !tomorrow && k == nextIdx;
          rv.setTextViewText(WidgetUi.id(context, "wp_" + keys[k] + "_t"), WidgetUi.time12(prayers[k][1]));
          rv.setTextColor(WidgetUi.id(context, "wp_" + keys[k] + "_t"), Color.parseColor(on ? "#06201B" : "#FFFFFF"));
          rv.setTextColor(WidgetUi.id(context, "wp_" + keys[k] + "_n"), Color.parseColor(on ? "#06201B" : "#BFD6D1"));
          rv.setInt(WidgetUi.id(context, "wp_row_" + keys[k]), "setBackgroundResource", WidgetUi.drawable(context, on ? "wg_row_on" : "wg_row_off"));
        }
      }
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), pi);
      mgr.updateAppWidget(id, rv);
    }
  }
}

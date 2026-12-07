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
import android.graphics.Typeface;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;
import java.text.SimpleDateFormat;
import org.json.JSONArray;
import org.json.JSONObject;

public class PrayerWidgetProvider extends AppWidgetProvider {
  /**
   * The meridiem set apart from the digits: one step larger, bold, behind a thin space. At row size «ص» and «م»
   * are the same smudge, and that letter is the whole difference between five in the morning and five in the
   * evening. The digits keep the view's own colour, so the highlighted row still reads on its own background.
   */
  private static CharSequence timeWithMeridiem(String time12, String meridiemColor) {
    if (time12 == null) return "";
    int cut = time12.lastIndexOf(' ');
    if (cut <= 0) return time12;
    String digits = time12.substring(0, cut);
    String meridiem = time12.substring(cut + 1);
    SpannableString out = new SpannableString(digits + "\u2009" + meridiem);
    int start = out.length() - meridiem.length();
    out.setSpan(new RelativeSizeSpan(1.15f), start, out.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    out.setSpan(new StyleSpan(Typeface.BOLD), start, out.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    out.setSpan(new ForegroundColorSpan(Color.parseColor(meridiemColor)), start, out.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    return out;
  }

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


  private static final long WEATHER_TTL_MS = 30 * 60 * 1000L, WEATHER_MAX_AGE_MS = 3 * 60 * 60 * 1000L;

  // Open-Meteo (free, no key). Cached in prefs; shown only while younger than 3 hours, otherwise the temperature is hidden.
  private static void refreshWeather(Context context) {
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    long at = sp.getLong("wxAt", 0);
    String lat = sp.getString("weatherLat", ""), lng = sp.getString("weatherLng", "");
    if (lat.isEmpty() || lng.isEmpty()) return;
    if (System.currentTimeMillis() - at < WEATHER_TTL_MS && lat.equals(sp.getString("wxLat", "")) && lng.equals(sp.getString("wxLng", ""))) return;
    java.net.HttpURLConnection c = null;
    try {
      java.net.URL u = new java.net.URL("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lng + "&current=temperature_2m&timezone=auto");
      c = (java.net.HttpURLConnection) u.openConnection();
      c.setConnectTimeout(3000); c.setReadTimeout(3000);
      if (c.getResponseCode() != 200) return;
      java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream(), "UTF-8"));
      StringBuilder sb = new StringBuilder(); String line;
      while ((line = r.readLine()) != null && sb.length() < 20000) sb.append(line);
      double t = new JSONObject(sb.toString()).getJSONObject("current").getDouble("temperature_2m");
      sp.edit().putInt("wxTemp", (int) Math.round(t)).putLong("wxAt", System.currentTimeMillis()).putString("wxLat", lat).putString("wxLng", lng).apply();
    } catch (Exception ignored) {
    } finally { if (c != null) c.disconnect(); }
  }


  // The app caches this month + next month. Without any app open, top the calendar up natively from the same free
  // Aladhan endpoint (method 5, same coordinates the app used) when fewer than 12 days are left. Tried at most every 3 hours.
  private static void topUpCalendar(Context context) {
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String lat = sp.getString("prayerLat", ""), lng = sp.getString("prayerLng", "");
    if (lat.isEmpty() || lng.isEmpty()) return;
    String zone = sp.getString("prayerTimezone", "Africa/Cairo");
    if (zone.isEmpty()) return; // the app stores an empty timezone when it has no cached schedule; never guess GMT
    SimpleDateFormat key = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    key.setTimeZone(TimeZone.getTimeZone(zone));
    Calendar c0 = Calendar.getInstance(TimeZone.getTimeZone(zone));
    String today = key.format(c0.getTime());
    Calendar lim = (Calendar) c0.clone(); lim.add(Calendar.DAY_OF_YEAR, 12);
    String need = key.format(lim.getTime());
    String last = "";
    try {
      JSONArray cur = new JSONArray(sp.getString("prayerCalendar", "[]"));
      for (int i = 0; i < cur.length(); i++) { String k = cur.getJSONObject(i).optString("dateKey"); if (k.compareTo(last) > 0) last = k; }
    } catch (Exception ignored) {}
    if (last.compareTo(need) >= 0) return;
    long tried = sp.getLong("calTryAt", 0);
    if (System.currentTimeMillis() - tried < 3 * 60 * 60 * 1000L && System.currentTimeMillis() >= tried) return;
    sp.edit().putLong("calTryAt", System.currentTimeMillis()).apply();
    java.util.TreeMap<String, JSONObject> merged = new java.util.TreeMap<>();
    try {
      JSONArray cur = new JSONArray(sp.getString("prayerCalendar", "[]"));
      for (int i = 0; i < cur.length(); i++) { JSONObject o = cur.getJSONObject(i); String k = o.optString("dateKey"); if (k.compareTo(today) >= 0) merged.put(k, o); }
    } catch (Exception ignored) {}
    final long budgetStart = System.currentTimeMillis();
    for (int off = 0; off < 2; off++) {
      // The receiver runs under goAsync (about 10 s): never start a second request when the first already used most of the budget.
      if (off > 0 && System.currentTimeMillis() - budgetStart > 4000) break;
      Calendar m = (Calendar) c0.clone(); m.set(Calendar.DAY_OF_MONTH, 1); m.add(Calendar.MONTH, off);
      java.net.HttpURLConnection c = null;
      try {
        // No method parameter: AlAdhan picks the calculation method of the country the coordinates are in, the same way the app's own GPS schedule does.
        java.net.URL u = new java.net.URL("https://api.aladhan.com/v1/calendar?month=" + (m.get(Calendar.MONTH) + 1) + "&year=" + m.get(Calendar.YEAR) + "&latitude=" + lat + "&longitude=" + lng);
        c = (java.net.HttpURLConnection) u.openConnection();
        c.setConnectTimeout(4000); c.setReadTimeout(4000);
        if (c.getResponseCode() != 200) continue;
        java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream(), "UTF-8"));
        StringBuilder sb = new StringBuilder(); String line;
        while ((line = r.readLine()) != null && sb.length() < 400000) sb.append(line);
        JSONArray data = new JSONObject(sb.toString()).getJSONArray("data");
        for (int i = 0; i < data.length(); i++) {
          JSONObject d = data.getJSONObject(i);
          String[] g = d.getJSONObject("date").getJSONObject("gregorian").getString("date").split("-");
          String k = g[2] + "-" + g[1] + "-" + g[0];
          if (k.compareTo(today) < 0) continue;
          if (!zone.equals(d.getJSONObject("meta").optString("timezone", zone))) continue;
          JSONObject o = new JSONObject();
          o.put("dateKey", k); o.put("timezone", zone); o.put("timings", d.getJSONObject("timings"));
          merged.put(k, o);
        }
      } catch (Exception ignored) {
      } finally { if (c != null) c.disconnect(); }
    }
    if (merged.isEmpty()) return;
    JSONArray out = new JSONArray();
    for (JSONObject o : merged.values()) out.put(o);
    sp.edit().putString("prayerCalendar", out.toString()).apply();
  }

  private static String tempLabel(SharedPreferences sp) {
    long at = sp.getLong("wxAt", 0);
    if (at <= 0 || System.currentTimeMillis() - at > WEATHER_MAX_AGE_MS) return "";
    return sp.getInt("wxTemp", 0) + "°C";
  }

  private static PendingIntent refreshIntent(Context context) {
    Intent intent = new Intent(context, PrayerWidgetProvider.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
    return PendingIntent.getBroadcast(context, 9910, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private static void scheduleNextRefresh(Context context, long at) {
    AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (alarms == null) return;
    // Exact alarm that also fires in Doze when allowed. The Play flavour declares only SCHEDULE_EXACT_ALARM, so fall back to an inexact alarm when the user has not granted it.
    // The clock and the countdown are drawn by the system from the real time (TextClock / Chronometer), so a late alarm never shows a wrong time.
    try {
      if (android.os.Build.VERSION.SDK_INT >= 31 && !alarms.canScheduleExactAlarms()) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, refreshIntent(context));
      else alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, refreshIntent(context));
    } catch (SecurityException e) { alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, refreshIntent(context)); }
  }

  @Override
  public void onDisabled(Context context) {
    AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (alarms != null) alarms.cancel(refreshIntent(context));
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    String action = intent.getAction();
    if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
        || Intent.ACTION_TIME_CHANGED.equals(action) || (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action)
        && !intent.hasExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS))) {
      final AppWidgetManager widgets = AppWidgetManager.getInstance(context);
      final int[] all = widgets.getAppWidgetIds(new ComponentName(context, PrayerWidgetProvider.class));
      onUpdate(context, widgets, all);
      final PendingResult pending = goAsync();
      final Context app = context.getApplicationContext();
      new Thread(() -> {
        try {
                    refreshWeather(app);
          topUpCalendar(app);
          onUpdate(app, widgets, all);
        } finally { pending.finish(); }
      }).start();
    } else super.onReceive(context, intent);
  }

  private static final String[] HIJRI_MONTHS = {"محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"};

  // The widget shows the same Egypt month table the app shows, synced through WidgetBridge, instead of computing
  // Umm al-Qura on its own. Umm al-Qura and the authority's announcement differ by a day in some months, so the
  // widget and the app used to disagree on the same day. The rows are validated by the app before they are
  // stored, so this only has to find which stored month a day falls in.
  private static String hijriFromTable(Context context, Calendar cal) {
    try {
      SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
      String raw = sp.getString("hijriMonths", null);
      if (raw == null || raw.isEmpty()) return "";
      JSONArray rows = new JSONArray(raw);
      long day = utcDayOf(cal);
      if (day < 0) return "";
      long bestStart = -1;
      int bestHy = 0, bestHm = 0;
      for (int i = 0; i < rows.length(); i++) {
        JSONObject row = rows.optJSONObject(i);
        if (row == null) continue;
        long start = utcDay(row.optString("start", ""));
        if (start < 0 || start > day) continue;
        if (start > bestStart) { bestStart = start; bestHy = row.optInt("hy", 0); bestHm = row.optInt("hm", 0); }
      }
      if (bestStart < 0 || bestHy <= 0 || bestHm < 1 || bestHm > 12) return "";
      // How long the month is comes from the next stored row, the same way the app reads it. With the next month
      // not published yet the month is only known through day 29, and a day past that is not the widget's to
      // guess: it falls back, exactly like the app does, instead of inventing day 30.
      int nextHy = bestHm == 12 ? bestHy + 1 : bestHy;
      int nextHm = bestHm == 12 ? 1 : bestHm + 1;
      long nextStart = -1;
      for (int i = 0; i < rows.length(); i++) {
        JSONObject row = rows.optJSONObject(i);
        if (row == null) continue;
        if (row.optInt("hy", 0) == nextHy && row.optInt("hm", 0) == nextHm) { nextStart = utcDay(row.optString("start", "")); break; }
      }
      int length = nextStart > bestStart ? (int) ((nextStart - bestStart) / 86400000L) : 0;
      int lastKnownDay = length > 0 ? length - 1 : 28;
      int offset = (int) ((day - bestStart) / 86400000L);
      if (offset < 0 || offset > lastKnownDay) return "";
      int dayOfMonth = offset + 1;
      if (!(length > 0 ? dayOfMonth <= length : dayOfMonth <= 29)) return "";
      return dayOfMonth + " " + HIJRI_MONTHS[bestHm - 1] + " " + bestHy;
    } catch (Throwable t) { return ""; }
  }

  // The calendar day the widget is showing, as UTC midnight, so the table's yyyy-mm-dd keys compare directly.
  private static long utcDayOf(Calendar cal) {
    try {
      Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
      c.clear();
      c.set(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH));
      return c.getTimeInMillis();
    } catch (Throwable t) { return -1; }
  }

  private static long utcDay(String key) {
    if (key == null || key.length() != 10 || key.charAt(4) != '-' || key.charAt(7) != '-') return -1;
    try {
      int y = Integer.parseInt(key.substring(0, 4)), m = Integer.parseInt(key.substring(5, 7)), d = Integer.parseInt(key.substring(8, 10));
      if (m < 1 || m > 12 || d < 1 || d > 31) return -1;
      Calendar c = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
      c.clear();
      c.set(y, m - 1, d);
      return c.getTimeInMillis();
    } catch (Throwable t) { return -1; }
  }

  // The stored table first; Umm al-Qura only for a day no stored month settles, the same way the app falls back.
  private static String hijriLabel(Context context, Calendar cal) {
    String fromTable = hijriFromTable(context, cal);
    if (!fromTable.isEmpty()) return fromTable;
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
    if (timezone == null || timezone.isEmpty()) timezone = TimeZone.getDefault().getID(); // empty = no cached schedule yet; never fall back to GMT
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
    long cdTarget = 0;
    long refreshAt = midnight.getTimeInMillis();
    if (nextMins >= 0) {
      Calendar target = (Calendar) (tomorrow ? nextDay : cal).clone();
      target.set(Calendar.HOUR_OF_DAY, nextMins / 60);
      target.set(Calendar.MINUTE, nextMins % 60);
      target.set(Calendar.SECOND, 0);
      target.set(Calendar.MILLISECOND, 0);
      cdTarget = target.getTimeInMillis();
      int diff = (int) Math.max(0, Math.ceil((target.getTimeInMillis() - cal.getTimeInMillis()) / 60000.0));
      int hh = diff / 60, mm = diff % 60;
      long interval = WEATHER_TTL_MS;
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
    String hijri = hijriLabel(context, cal);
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
      rv.setTextViewText(WidgetUi.id(context, "wp_time"), timeWithMeridiem(nextTime, "#F4B942"));
      int cdId = WidgetUi.id(context, "wp_cd");
      if (cdTarget > 0 && android.os.Build.VERSION.SDK_INT >= 24) {
        // Counts down against the system clock: base = elapsedRealtime + remaining ms computed now from the real time.
        rv.setChronometerCountDown(cdId, true);
        rv.setChronometer(cdId, android.os.SystemClock.elapsedRealtime() + Math.max(0, cdTarget - System.currentTimeMillis()), "بعد %s", true);
      } else {
        rv.setChronometer(cdId, android.os.SystemClock.elapsedRealtime(), countdown.replace("%", "%%"), false);
      }
      String temp = tempLabel(sp);
      int clockId = WidgetUi.id(context, "wp_clock");
      if (clockId != 0) rv.setString(clockId, "setTimeZone", timezone);
      int tempId = WidgetUi.id(context, "wp_temp");
      if (tempId != 0) { rv.setViewVisibility(tempId, temp.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE); rv.setTextViewText(tempId, temp); }
      if (phaseRes != 0) rv.setImageViewResource(WidgetUi.id(context, "wp_icon"), phaseRes);
      if (!hijri.isEmpty()) rv.setTextViewText(WidgetUi.id(context, "wp_hijri"), hijri);
      if (full) {
        rv.setTextViewText(WidgetUi.id(context, "wp_label"), tomorrow ? "فجر بكرة" : "الصلاة القادمة");
        for (int k = 0; k < 5; k++) {
          boolean on = !tomorrow && k == nextIdx;
          rv.setTextViewText(WidgetUi.id(context, "wp_" + keys[k] + "_t"), timeWithMeridiem(WidgetUi.time12(prayers[k][1]), on ? "#06201B" : "#5FD3B6"));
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


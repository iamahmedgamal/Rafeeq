package eg.rafeeq.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

import org.json.JSONArray;
import org.json.JSONObject;

// Owns the alarms behind the prayer alerts, so they keep arriving when the app has not been opened.
//
// The web layer writes a plan: every prayer it knows the time of, what to do at that time (play an adhan in
// the audio service, or post the ordinary alert), and how far the app's own scheduling already reaches. This
// class arms the near ones, tops the window up once a day and after a reboot, and does the one thing the plan
// says when an alarm fires. Nothing here decides a prayer time: the times come from the app's own calendar.
public final class AdhanScheduler {
  static final String PREFS = "rafeeq_adhan_plan";
  static final String KEY_PLAN = "plan";
  static final String KEY_ARMED = "armed";
  static final String ACT_ALARM = "eg.rafeeq.app.ADHAN_ALARM";
  static final String ACT_TOPUP = "eg.rafeeq.app.ADHAN_TOPUP";
  // A prayer alert that arrives more than this late is not the alert anyone wanted.
  static final long GRACE_MS = 15L * 60000L;

  private AdhanScheduler() {}

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

  // The plan as written by the app. Kept verbatim so a build that learns a new field does not have to parse
  // the old one first.
  static void savePlan(Context c, String json) {
    if (json == null) return;
    prefs(c).edit().putString(KEY_PLAN, json).apply();
  }

  static JSONArray events(Context c) {
    try {
      JSONObject plan = new JSONObject(prefs(c).getString(KEY_PLAN, "{}"));
      JSONArray rows = plan.optJSONArray("events");
      return rows == null ? new JSONArray() : rows;
    } catch (Exception e) {
      return new JSONArray();
    }
  }

  static long coveredUntil(Context c) {
    try {
      return new JSONObject(prefs(c).getString(KEY_PLAN, "{}")).optLong("coveredUntil", 0L);
    } catch (Exception e) {
      return 0L;
    }
  }

  // The events the native side is responsible for: an adhan is always native (a three minute recording cannot
  // come out of a notification channel), and an ordinary alert only past the point the app's own scheduling
  // reaches. That boundary is what keeps a phone that opens the app every day from ever getting two alerts.
  static boolean isOurs(Context c, JSONObject ev) {
    long at = ev.optLong("at", 0L);
    if (at <= 0L) return false;
    if ("adhan".equals(ev.optString("kind"))) return true;
    return at > coveredUntil(c);
  }

  // Whether Android will wake this app on the minute. Without the exemption (Android 12+, and the person can
  // withdraw it at any time) an alarm may land an hour late, and a call to prayer that late is worse than the
  // ordinary notification arriving on time. The web layer asks this before it lets an adhan replace that
  // notification, and arm() below refuses to arm an adhan while the answer is no.
  static boolean exactAllowed(Context c) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    return am != null && am.canScheduleExactAlarms();
  }

  // Arms the next fortnight. Safe to call on every app open, on every boot and after every fire: it cancels
  // what it armed last time first, so an alarm is never left behind by a plan that changed.
  static int arm(Context c) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return 0;
    cancelArmed(c, am);
    JSONArray rows = events(c);
    long now = System.currentTimeMillis();
    java.util.TreeMap<Long, JSONObject> byTime = new java.util.TreeMap<>();
    for (int i = 0; i < rows.length(); i++) {
      JSONObject ev = rows.optJSONObject(i);
      if (ev == null || !isOurs(c, ev)) continue;
      // An adhan stays in the plan without the exemption too: fire() turns it into the ordinary alert, so a
      // prayer never depends on a recording that might not start on time.
      long at = ev.optLong("at", 0L);
      if (at > 0L) byTime.put(at, ev);
    }
    long[] times = new long[byTime.size()];
    int n = 0;
    for (Long at : byTime.keySet()) times[n++] = at;
    long[] armable = AdhanSchedule.armable(now, times);
    JSONArray armed = new JSONArray();
    for (long at : armable) {
      PendingIntent pi = alarmIntent(c, at);
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
          am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } else {
          am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
        armed.put(at);
      } catch (SecurityException e) {
        try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); armed.put(at); } catch (Exception ignored) {}
      } catch (Exception ignored) {}
    }
    prefs(c).edit().putString(KEY_ARMED, armed.toString()).apply();
    armTopUp(c, am, now);
    return armed.length();
  }

  private static void cancelArmed(Context c, AlarmManager am) {
    try {
      JSONArray armed = new JSONArray(prefs(c).getString(KEY_ARMED, "[]"));
      for (int i = 0; i < armed.length(); i++) {
        long at = armed.optLong(i, 0L);
        if (at > 0L) am.cancel(alarmIntent(c, at));
      }
    } catch (Exception ignored) {}
    prefs(c).edit().remove(KEY_ARMED).apply();
  }

  private static PendingIntent alarmIntent(Context c, long at) {
    Intent i = new Intent(c, AdhanAlarmReceiver.class).setAction(ACT_ALARM).putExtra("at", at);
    return PendingIntent.getBroadcast(c, AdhanSchedule.requestCodeFor(at), i,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  // One wake a day, just after midnight, whatever the plan holds: the day that just came into the horizon is
  // armed then, and it is re-set on every fire so it never stops on its own.
  private static void armTopUp(Context c, AlarmManager am, long now) {
    Intent i = new Intent(c, AdhanAlarmReceiver.class).setAction(ACT_TOPUP);
    PendingIntent pi = PendingIntent.getBroadcast(c, 9930, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    long at = AdhanSchedule.nextTopUp(now);
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
      else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    } catch (Exception e) {
      try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); } catch (Exception ignored) {}
    }
  }

  // Called when Android grants or withdraws the exact-alarm exemption, including while the app is not running.
  // Re-arming is the whole handler: arm() reads the exemption itself, so the plan comes out right either way.
  static void replan(Context c) {
    arm(c);
  }

  static void cancelAll(Context c) {
    AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    cancelArmed(c, am);
    Intent i = new Intent(c, AdhanAlarmReceiver.class).setAction(ACT_TOPUP);
    PendingIntent pi = PendingIntent.getBroadcast(c, 9930, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    am.cancel(pi);
    prefs(c).edit().remove(KEY_PLAN).apply();
  }

  // What the plan says happens at this instant.
  static void fire(Context c, long at) {
    JSONObject ev = null;
    JSONArray rows = events(c);
    for (int i = 0; i < rows.length(); i++) {
      JSONObject row = rows.optJSONObject(i);
      if (row != null && row.optLong("at", 0L) == at) { ev = row; break; }
    }
    if (ev == null) return;
    long now = System.currentTimeMillis();
    if (!AdhanSchedule.stillWorthFiring(at, now, GRACE_MS)) return;
    // With the exemption an adhan plays its recording; without it, or after Android has taken the exemption back,
    // the same moment posts the ordinary alert. Either way the prayer arrives.
    if (AdhanSchedule.playsRecording(exactAllowed(c), ev.optString("kind"))) playAdhan(c, ev);
    else postAlert(c, ev);
  }

  // A recording of up to three minutes is played by the audio service, which owns a foreground notification
  // with a stop action and a lock-screen card. If the system refuses the background start (a build without the
  // exact-alarm exemption, or a battery setting that overrides it) the alert still has to arrive, so the
  // ordinary notification is posted instead of the phone staying silent.
  static void playAdhan(Context c, JSONObject ev) {
    Intent i = new Intent(c, RafeeqAudioService.class)
      .setAction(RafeeqAudioService.ACT_ADHAN)
      .putExtra("file", ev.optString("file"))
      .putExtra("sound", ev.optString("sound"))
      .putExtra("label", ev.optString("label"))
      .putExtra("title", ev.optString("title"))
      .putExtra("seconds", ev.optInt("seconds", 180));
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i);
      else c.startService(i);
    } catch (Exception e) {
      postAlert(c, ev);
    }
  }

  static void postAlert(Context c, JSONObject ev) {
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;
    String channelId = ev.optString("channelId", "rafeeq_adhan_silent_v3");
    String sound = ev.optString("channelSound", "");
    boolean vibrate = ev.optBoolean("vibrate", true);
    ensureChannel(c, nm, channelId, ev.optString("channelName", "تنبيه الصلاة"), sound, vibrate);
    Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("eg.rafeeq.app://open?tab=worship"))
      .setPackage(c.getPackageName())
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent openPi = PendingIntent.getActivity(c, AdhanSchedule.requestCodeFor(ev.optLong("at", 0L)), open,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
      ? new Notification.Builder(c, channelId) : new Notification.Builder(c);
    b.setSmallIcon(R.drawable.ic_stat_rafeeq)
      .setContentTitle(ev.optString("title", "رفيق"))
      .setContentText(ev.optString("body", ""))
      .setContentIntent(openPi)
      .setAutoCancel(true)
      .setColor(0xFF0F766E)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setCategory(Notification.CATEGORY_REMINDER);
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      if (!sound.isEmpty()) b.setSound(rawUri(c, sound));
      if (vibrate) b.setVibrate(new long[] {0, 250, 200, 250});
    }
    try { nm.notify(AdhanSchedule.requestCodeFor(ev.optLong("at", 0L)), b.build()); } catch (Exception ignored) {}
  }

  private static Uri rawUri(Context c, String name) {
    return Uri.parse("android.resource://" + c.getPackageName() + "/raw/" + name);
  }

  // A channel the app has never created is created here with the sound the plan names. An existing channel is
  // left exactly as the person set it: this must never undo a choice made in Android's own settings.
  static void ensureChannel(Context c, NotificationManager nm, String id, String name, String sound, boolean vibrate) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    try {
      if (nm.getNotificationChannel(id) != null) return;
      NotificationChannel ch = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
      ch.setShowBadge(true);
      if (!sound.isEmpty()) {
        ch.setSound(rawUri(c, sound), new AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      }
      if (vibrate) ch.enableVibration(true);
      nm.createNotificationChannel(ch);
    } catch (Exception ignored) {}
  }

  static Bundle planSummary(Context c) {
    Bundle out = new Bundle();
    JSONArray rows = events(c);
    long now = System.currentTimeMillis();
    long next = 0L;
    String nextLabel = "";
    for (int i = 0; i < rows.length(); i++) {
      JSONObject ev = rows.optJSONObject(i);
      if (ev == null) continue;
      long at = ev.optLong("at", 0L);
      if (at > now && (next == 0L || at < next)) { next = at; nextLabel = ev.optString("label", ""); }
    }
    out.putInt("events", rows.length());
    out.putLong("coveredUntil", coveredUntil(c));
    out.putLong("nextAt", next);
    out.putString("nextLabel", nextLabel);
    return out;
  }
}

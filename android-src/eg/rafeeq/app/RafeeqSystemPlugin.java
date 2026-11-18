package eg.rafeeq.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Device facts the web layer cannot see (exact alarms, battery restrictions, blocked channels)
 * and direct links to the right Android settings screens. Used by the notification health card.
 */
@CapacitorPlugin(name = "RafeeqSystem")
public class RafeeqSystemPlugin extends Plugin {

  @PluginMethod
  public void getInfo(PluginCall call) {
    Context ctx = getContext();
    JSObject r = new JSObject();
    r.put("sdk", Build.VERSION.SDK_INT);
    r.put("release", Build.VERSION.RELEASE);
    r.put("manufacturer", Build.MANUFACTURER);
    r.put("model", Build.MODEL);
    r.put("notificationsEnabled", NotificationManagerCompat.from(ctx).areNotificationsEnabled());
    boolean exact = true;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
      exact = am != null && am.canScheduleExactAlarms();
    }
    r.put("exactAlarms", exact);
    boolean unrestricted = true;
    PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
    if (pm != null) unrestricted = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
    r.put("batteryUnrestricted", unrestricted);
    JSArray blocked = new JSArray();
    int channels = 0;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null) {
        for (NotificationChannel ch : nm.getNotificationChannels()) {
          channels++;
          if (ch.getImportance() == NotificationManager.IMPORTANCE_NONE) blocked.put(ch.getId());
        }
      }
    }
    r.put("channelCount", channels);
    r.put("blockedChannels", blocked);
    call.resolve(r);
  }

  @PluginMethod
  public void openNotificationSettings(PluginCall call) {
    Context ctx = getContext();
    Intent i;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
      i.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
    } else {
      i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
    }
    start(call, i);
  }

  @PluginMethod
  public void openExactAlarmSettings(PluginCall call) {
    Context ctx = getContext();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      start(call, new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + ctx.getPackageName())));
    } else {
      call.resolve();
    }
  }

  @PluginMethod
  public void openAppSettings(PluginCall call) {
    start(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
  }

  /** Posts a notification right now, without AlarmManager, to separate "can show" from "can schedule". */
  @PluginMethod
  public void showNow(PluginCall call) {
    Context ctx = getContext();
    String channelId = "rafeeq_diagnostic_v1";
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null && nm.getNotificationChannel(channelId) == null) {
        NotificationChannel ch = new NotificationChannel(channelId, "اختبار الإشعارات", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("إشعارات اختبار من شاشة حسابي");
        nm.createNotificationChannel(ch);
      }
    }
    NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, channelId)
      .setSmallIcon(android.R.drawable.ic_popup_reminder)
      .setContentTitle(call.getString("title", "رفيق"))
      .setContentText(call.getString("body", "الإشعار الفوري وصل"))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true);
    try {
      NotificationManagerCompat.from(ctx).notify(9997, b.build());
      call.resolve();
    } catch (SecurityException e) {
      call.reject("permission_denied");
    }
  }

  private void start(PluginCall call, Intent i) {
    try {
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(i);
      call.resolve();
    } catch (Exception e) {
      try {
        Intent f = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        f.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(f);
        call.resolve();
      } catch (Exception e2) {
        call.reject(e2.getMessage());
      }
    }
  }
}

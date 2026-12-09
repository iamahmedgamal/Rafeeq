package eg.rafeeq.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// The only thing that wakes the phone for a prayer when the app is not running: one exact alarm per prayer,
// plus a daily top-up, plus the events Android sends when the alarms would otherwise be forgotten (a reboot,
// an update, a clock or timezone change).
public class AdhanAlarmReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    if (context == null || intent == null) return;
    String action = intent.getAction();
    if (action == null) return;
    if (AdhanScheduler.ACT_ALARM.equals(action)) {
      AdhanScheduler.fire(context, intent.getLongExtra("at", 0L));
      // Firing the last armed alarm leaves the window one short, so the next ones are armed from here.
      AdhanScheduler.arm(context);
      return;
    }
    if (AdhanScheduler.ACT_TOPUP.equals(action)
      || Intent.ACTION_BOOT_COMPLETED.equals(action)
      || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
      || Intent.ACTION_TIME_CHANGED.equals(action)
      || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
      AdhanScheduler.arm(context);
    }
  }
}

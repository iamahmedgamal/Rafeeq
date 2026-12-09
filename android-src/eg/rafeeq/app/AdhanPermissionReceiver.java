package eg.rafeeq.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Android tells the app when the exact-alarm exemption is granted or withdrawn, including while the app is not
 * running. Either way the plan is armed again: with the exemption an adhan plays its recording, without it the
 * same moments post the ordinary alerts. Without this receiver a withdrawn exemption would leave every prayer an
 * adhan covers silent until the app was next opened.
 */
public class AdhanPermissionReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    AdhanScheduler.replan(context);
  }
}

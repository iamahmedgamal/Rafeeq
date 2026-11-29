package eg.rafeeq.app;

import android.appwidget.AppWidgetManager;
import android.content.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
  public static final String PREFS = "rafeeq_widgets";

  @PluginMethod
  public void sync(PluginCall call) {
    SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    SharedPreferences.Editor ed = sp.edit();
    String[] keys = {
      "prayerTitle","prayerMain","prayerSub","prayerGov","prayerDate","prayerCalendar","prayerTimezone",
      "weatherLat","weatherLng","prayerFajr","prayerDhuhr","prayerAsr","prayerMaghrib","prayerIsha",
      "dhikrTitle","dhikrMain","dhikrSub",
      "medTitle","medMain","medSub",
      "quickTitle","quickMain","quickSub",
      "expTitle","expMain","expSub","expToday","expPeriodEnd","expStartDay",
      "radioTitle","radioUrl","radioAlts"
    };
    for (String k : keys) {
      String v = call.getString(k, null);
      if (v != null) ed.putString(k, v);
    }
    ed.apply();
    Context ctx = getContext();
    AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
    for (Class<?> cls : new Class<?>[]{PrayerWidgetProvider.class, DhikrWidgetProvider.class, MedWidgetProvider.class, QuickWidgetProvider.class, ExpensesWidgetProvider.class, RadioWidgetProvider.class}) {
      int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, cls));
      if (ids != null && ids.length > 0) {
        Intent i = new Intent(ctx, cls).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        ctx.sendBroadcast(i);
      }
    }
    call.resolve();
  }
}

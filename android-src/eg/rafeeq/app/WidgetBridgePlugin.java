package eg.rafeeq.app;

import android.appwidget.AppWidgetManager;
import android.content.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
  public static final String PREFS = "rafeeq_widgets";

  @PluginMethod
  public void sync(PluginCall call) {
    SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    SharedPreferences.Editor ed = sp.edit();
    String[] keys = {
      "prayerTitle","prayerMain","prayerSub","prayerGov","prayerDate","prayerCalendar","prayerTimezone","prayerLat","prayerLng","hijriMonths",
      "weatherLat","weatherLng","prayerFajr","prayerDhuhr","prayerAsr","prayerMaghrib","prayerIsha",
      "dhikrTitle","dhikrMain","dhikrSub",
      "medTitle","medMain","medSub",
      "expTitle","expMain","expSub","expToday","expPeriodEnd","expStartDay","expPeriodStart","expSpentNum","expTodayNum",
      "radioTitle","radioUrl","radioAlts",
      "hijriTitle","hijriMain","hijriSub","hijriDate",
      "tasbihTitle","tasbihLabel","tasbihTarget",
      "ramadanTitle","ramadanMain","ramadanSub","ramadanDate","ramadanStart"
    };
    for (String k : keys) {
      String v = call.getString(k, null);
      if (v != null) ed.putString(k, v);
    }
    ed.apply();
    Context ctx = getContext();
    AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
    for (Class<?> cls : new Class<?>[]{PrayerWidgetProvider.class, DhikrWidgetProvider.class, MedWidgetProvider.class, ExpensesWidgetProvider.class, RadioWidgetProvider.class, HijriWidgetProvider.class, TasbihWidgetProvider.class, RamadanWidgetProvider.class}) {
      int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, cls));
      if (ids != null && ids.length > 0) {
        Intent i = new Intent(ctx, cls).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        ctx.sendBroadcast(i);
      }
    }
    call.resolve();
  }

  // Entries added from the expenses widget while the app was closed. The app saves them, then acks the ids.
  @PluginMethod
  public void getPendingExpenses(PluginCall call) {
    SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    JSObject out = new JSObject();
    synchronized (ExpenseQuickAddActivity.LOCK) {
      try { out.put("items", new JSArray(sp.getString(ExpenseQuickAddActivity.PENDING_KEY, "[]"))); }
      catch (Exception e) { out.put("items", new JSArray()); }
    }
    call.resolve(out);
  }

  @PluginMethod
  public void ackPendingExpenses(PluginCall call) {
    SharedPreferences sp = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    java.util.HashSet<String> done = new java.util.HashSet<String>();
    try {
      JSONArray ids = call.getArray("ids");
      if (ids != null) for (int i = 0; i < ids.length(); i++) done.add(ids.getString(i));
    } catch (Exception ignored) {}
    synchronized (ExpenseQuickAddActivity.LOCK) {
      try {
        JSONArray cur = new JSONArray(sp.getString(ExpenseQuickAddActivity.PENDING_KEY, "[]"));
        JSONArray keep = new JSONArray();
        for (int i = 0; i < cur.length(); i++) {
          if (!done.contains(cur.getJSONObject(i).optString("id"))) keep.put(cur.getJSONObject(i));
        }
        sp.edit().putString(ExpenseQuickAddActivity.PENDING_KEY, keep.toString()).commit();
      } catch (Exception ignored) {}
    }
    call.resolve();
  }
}

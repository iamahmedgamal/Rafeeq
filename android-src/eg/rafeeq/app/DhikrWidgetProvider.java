package eg.rafeeq.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.Calendar;

public class DhikrWidgetProvider extends AppWidgetProvider {
  static final String ACTION_NEXT = "eg.rafeeq.app.DHIKR_NEXT";
  private static final String[] ADHKAR = {
    "سبحان الله وبحمده، سبحان الله العظيم",
    "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير",
    "أستغفر الله العظيم وأتوب إليه",
    "لا حول ولا قوة إلا بالله",
    "اللهم صلِّ وسلِّم على نبينا محمد",
    "سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر",
    "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم",
    "رضيت بالله ربًا وبالإسلام دينًا وبمحمد نبيًا",
    "يا حي يا قيوم برحمتك أستغيث",
    "اللهم إنك عفو تحب العفو فاعف عني"
  };

  /**
   * The phone's own day as one number. The card's slots run on the phone's hour, so the day they sit in has to be
   * the phone's day too. A UTC day under a device hour made the index jump a whole day's worth of dhikr at 03:00 in
   * Riyadh and reset the user's taps at the wrong midnight.
   */
  private static long localDay(Calendar c) {
    return c.get(Calendar.YEAR) * 1000L + c.get(Calendar.DAY_OF_YEAR);
  }

  // A new dhikr every 6 hours, plus the user's "التالي" taps, which reset when the phone's day changes.
  private static int currentIndex(SharedPreferences sp, boolean advance) {
    Calendar c = Calendar.getInstance();
    long day = localDay(c);
    long storedDay = sp.getLong("wgDhikrDay", -1);
    int off = storedDay == day ? sp.getInt("wgDhikrOff", 0) : 0;
    if (advance) off++;
    sp.edit().putLong("wgDhikrDay", day).putInt("wgDhikrOff", off).apply();
    long slot = day * 4 + c.get(Calendar.HOUR_OF_DAY) / 6;
    return (int) ((slot + off) % ADHKAR.length);
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    if (ACTION_NEXT.equals(intent.getAction())) {
      SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
      currentIndex(sp, true);
      AppWidgetManager mgr = AppWidgetManager.getInstance(context);
      render(context, mgr, mgr.getAppWidgetIds(new ComponentName(context, DhikrWidgetProvider.class)), false);
    } else super.onReceive(context, intent);
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids, false); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id }, false);
  }

  private static void render(Context context, AppWidgetManager mgr, int[] ids, boolean advance) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String text = ADHKAR[currentIndex(sp, advance)];
    Intent nextIntent = new Intent(context, DhikrWidgetProvider.class).setAction(ACTION_NEXT);
    PendingIntent next = PendingIntent.getBroadcast(context, 9920, nextIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    PendingIntent open = WidgetUi.open(context, 9921, "tab=worship&sub=adhkar");
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 100 || size[0] < 130;
      int layoutId = WidgetUi.layout(context, compact ? "wg_dhikr_compact" : "wg_dhikr_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wd_text"), text);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "wd_next"), next);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), open);
      mgr.updateAppWidget(id, rv);
    }
  }
}

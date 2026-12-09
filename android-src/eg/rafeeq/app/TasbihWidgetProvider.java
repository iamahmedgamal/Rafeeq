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

// A tasbih counter that works without opening anything: the tap is handled by the widget's own receiver, the
// number is kept in the widget's preferences and nothing has to refresh. The count is the person's, so it is only
// ever changed by a tap or by the reset button, never by a sync.
public class TasbihWidgetProvider extends AppWidgetProvider {
  static final String ACTION_TAP = "eg.rafeeq.app.TASBIH_TAP";
  static final String ACTION_RESET = "eg.rafeeq.app.TASBIH_RESET";
  static final String KEY_COUNT = "wgTasbihCount";
  // A round number people actually use; the target is shown next to the count, not enforced.
  private static final int DEFAULT_TARGET = 33;

  @Override
  public void onReceive(Context context, Intent intent) {
    String action = intent == null ? null : intent.getAction();
    if (ACTION_TAP.equals(action) || ACTION_RESET.equals(action)) {
      SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
      int count = sp.getInt(KEY_COUNT, 0);
      if (ACTION_RESET.equals(action)) count = 0;
      else count = count >= 999 ? 0 : count + 1;
      sp.edit().putInt(KEY_COUNT, count).apply();
      AppWidgetManager mgr = AppWidgetManager.getInstance(context);
      render(context, mgr, mgr.getAppWidgetIds(new ComponentName(context, TasbihWidgetProvider.class)));
      return;
    }
    super.onReceive(context, intent);
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    int count = sp.getInt(KEY_COUNT, 0);
    int target = sp.getInt("tasbihTarget", DEFAULT_TARGET);
    if (target <= 0) target = DEFAULT_TARGET;
    String label = sp.getString("tasbihLabel", "سبحان الله وبحمده");
    String title = sp.getString("tasbihTitle", "السبحة");
    Intent tapIntent = new Intent(context, TasbihWidgetProvider.class).setAction(ACTION_TAP);
    PendingIntent tap = PendingIntent.getBroadcast(context, 9960, tapIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent resetIntent = new Intent(context, TasbihWidgetProvider.class).setAction(ACTION_RESET);
    PendingIntent reset = PendingIntent.getBroadcast(context, 9961, resetIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    PendingIntent open = WidgetUi.open(context, 9962, "tab=worship&sub=adhkar");
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 90 || size[0] < 130;
      int layoutId = WidgetUi.layout(context, compact ? "wg_tasbih_compact" : "wg_tasbih_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wt_title"), title);
      rv.setTextViewText(WidgetUi.id(context, "wt_label"), label);
      rv.setTextViewText(WidgetUi.id(context, "wt_count"), String.valueOf(count));
      rv.setTextViewText(WidgetUi.id(context, "wt_target"), "من " + target);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "wt_tap"), tap);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "wt_reset"), reset);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), open);
      mgr.updateAppWidget(id, rv);
    }
  }
}

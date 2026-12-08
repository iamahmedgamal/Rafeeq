package eg.rafeeq.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.RemoteViews;

public class MedWidgetProvider extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  private static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String main = sp.getString("medMain", "لا توجد جرعات قادمة");
    String sub = sp.getString("medSub", "أضف دواءك من التطبيق");
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 100 || size[0] < 130;
      int layoutId = WidgetUi.layout(context, compact ? "wg_med_compact" : "wg_med_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wm_main"), main);
      if (!compact) rv.setTextViewText(WidgetUi.id(context, "wm_sub"), sub);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), WidgetUi.open(context, 9930, "tab=family"));
      mgr.updateAppWidget(id, rv);
    }
  }
}

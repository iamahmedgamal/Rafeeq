package eg.rafeeq.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;
import android.widget.RemoteViews;

public class QuickWidgetProvider extends AppWidgetProvider {
  private static final String[][] TILES = {
    { "wq_transit", "tab=transit" }, { "wq_services", "tab=services" },
    { "wq_bills", "tab=bills" }, { "wq_worship", "tab=worship" }
  };

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  private static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean row = size[1] < 120;
      int layoutId = WidgetUi.layout(context, row ? "wg_quick_compact" : "wg_quick_full");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      for (int k = 0; k < TILES.length; k++) {
        rv.setOnClickPendingIntent(WidgetUi.id(context, TILES[k][0]), WidgetUi.open(context, 9940 + k, TILES[k][1]));
      }
      mgr.updateAppWidget(id, rv);
    }
  }
}

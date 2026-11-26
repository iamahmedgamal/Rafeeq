package eg.rafeeq.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

// Month spending. Small (row) or large card depending on the placed size. The "+" opens the add form.
// Entries are only added inside the app, so after the period ends the widget shows an empty new period.
public class ExpensesWidgetProvider extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  private static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String main = sp.getString("expMain", "0.00 ج.م");
    String sub = sp.getString("expSub", "اضغط + وسجّل أول مصروف");
    String today = sp.getString("expToday", "");
    String end = sp.getString("expPeriodEnd", "");
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    f.setTimeZone(TimeZone.getTimeZone("Africa/Cairo"));
    if (end.length() == 10 && f.format(new Date()).compareTo(end) >= 0) {
      main = "0.00 ج.م";
      today = "";
      sub = "شهر جديد بدأ · لسه مفيش مصروفات";
    }
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 100;
      int layoutId = WidgetUi.layout(context, compact ? "wg_exp_compact" : "wg_exp_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "we_main"), main);
      if (!compact) {
        rv.setTextViewText(WidgetUi.id(context, "we_today"), today);
        rv.setTextViewText(WidgetUi.id(context, "we_sub"), sub);
      }
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), WidgetUi.open(context, 9950, "tab=bills&sub=expenses"));
      rv.setOnClickPendingIntent(WidgetUi.id(context, "we_add"), WidgetUi.open(context, 9951, "tab=bills&sub=expenses&add=1"));
      mgr.updateAppWidget(id, rv);
    }
  }
}

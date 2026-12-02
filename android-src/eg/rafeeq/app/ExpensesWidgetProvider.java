package eg.rafeeq.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.widget.RemoteViews;
import android.app.PendingIntent;
import android.content.Intent;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.SimpleDateFormat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

// Month spending. Small (row) or large card depending on the placed size. The "+" opens a small floating add form
// (ExpenseQuickAddActivity) without opening the app. Those entries wait in a pending queue; the totals here add them
// on top of the numbers the app last synced, so the widget is right before the app has moved them into its list.
public class ExpensesWidgetProvider extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  private static double parseNum(String s) {
    try { return s == null || s.length() == 0 ? Double.NaN : Double.parseDouble(s); } catch (Exception e) { return Double.NaN; }
  }

  private static PendingIntent quickAdd(Context context) {
    Intent i = new Intent(context, ExpenseQuickAddActivity.class);
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    return PendingIntent.getActivity(context, 9951, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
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
    boolean ended = end.length() == 10 && f.format(new Date()).compareTo(end) >= 0;
    String start = sp.getString("expPeriodStart", "");
    double spent = parseNum(sp.getString("expSpentNum", ""));
    double todaySpent = parseNum(sp.getString("expTodayNum", ""));
    boolean haveNums = !Double.isNaN(spent) && !Double.isNaN(todaySpent) && start.length() == 10;
    String todayKey = f.format(new Date());
    int pending = 0;
    double pendMonth = 0, pendToday = 0;
    try {
      JSONArray arr = new JSONArray(sp.getString(ExpenseQuickAddActivity.PENDING_KEY, "[]"));
      for (int i = 0; i < arr.length(); i++) {
        JSONObject o = arr.getJSONObject(i);
        String day = o.optString("date");
        double a = o.optDouble("amount", 0);
        if (a <= 0 || day.length() != 10) continue;
        pending++;
        // after the synced period ended, the new period starts at its end date
        if (ended ? day.compareTo(end) >= 0 : (day.compareTo(start) >= 0 && (end.length() != 10 || day.compareTo(end) < 0))) pendMonth += a;
        if (day.equals(todayKey)) pendToday += a;
      }
    } catch (Exception ignored) {}
    if (ended && pending == 0) {
      main = "0.00 ج.م";
      today = "";
      sub = "شهر جديد بدأ · لسه مفيش مصروفات";
    } else if (pending > 0 && haveNums) {
      DecimalFormat money = new DecimalFormat("#,##0.00", DecimalFormatSymbols.getInstance(Locale.US));
      main = money.format((ended ? 0 : spent) + pendMonth) + " ج.م";
      today = "النهارده " + money.format((ended ? 0 : todaySpent) + pendToday) + " ج.م";
      sub = pending + (pending == 1 ? " مصروف هيظهر في التطبيق أول ما تفتحه" : " مصروفات هتظهر في التطبيق أول ما تفتحه");
    }
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 100;
      int layoutId = WidgetUi.layout(context, compact ? "wg_exp_compact" : "wg_exp_card");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      android.text.SpannableString big = new android.text.SpannableString(main);
      int cur = main.lastIndexOf(" ج.م");
      if (cur > 0) {
        big.setSpan(new android.text.style.RelativeSizeSpan(0.45f), cur, main.length(), android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        big.setSpan(new android.text.style.ForegroundColorSpan(0xFF8FB8B0), cur, main.length(), android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      }
      rv.setTextViewText(WidgetUi.id(context, "we_main"), big);
      if (!compact) {
        rv.setTextViewText(WidgetUi.id(context, "we_today"), today);
        rv.setViewVisibility(WidgetUi.id(context, "we_today"), today.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE);
        rv.setTextViewText(WidgetUi.id(context, "we_sub"), sub);
      }
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), WidgetUi.open(context, 9950, "tab=bills&sub=expenses"));
      rv.setOnClickPendingIntent(WidgetUi.id(context, "we_add"), quickAdd(context));
      mgr.updateAppWidget(id, rv);
    }
  }
}

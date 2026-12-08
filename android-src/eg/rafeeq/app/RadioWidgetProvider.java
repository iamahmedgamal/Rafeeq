package eg.rafeeq.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.ArrayList;
import org.json.JSONArray;

// Quran radio widget: one tap plays or pauses the same stream the worship screen plays.
// Playback runs in RafeeqAudioService, so the app never has to open. The service broadcasts
// RADIO_STATE on every real state change, so the card follows what actually happened.
public class RadioWidgetProvider extends AppWidgetProvider {
  private static final String ACT_TOGGLE = "eg.rafeeq.app.RADIO_WIDGET_TOGGLE";
  private static final String FALLBACK_TITLE = "إذاعة القرآن الكريم";

  @Override
  public void onUpdate(Context context, AppWidgetManager mgr, int[] ids) { render(context, mgr, ids); }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager mgr, int id, Bundle newOptions) {
    render(context, mgr, new int[] { id });
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    super.onReceive(context, intent);
    String action = intent == null ? null : intent.getAction();
    if (ACT_TOGGLE.equals(action)) { toggle(context); return; }
    if (RafeeqAudioService.ACT_RADIO_STATE.equals(action)) refresh(context);
  }

  static void refresh(Context context) {
    AppWidgetManager mgr = AppWidgetManager.getInstance(context);
    int[] ids = mgr.getAppWidgetIds(new ComponentName(context, RadioWidgetProvider.class));
    if (ids != null && ids.length > 0) render(context, mgr, ids);
  }

  private static void toggle(Context context) {
    String state = RafeeqAudioService.radioStatus;
    if ("playing".equals(state) || "loading".equals(state)) {
      try {
        context.startService(new Intent(context, RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PAUSE_ONLY));
      } catch (Exception ignored) {}
      refresh(context);
      return;
    }
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String url = sp.getString("radioUrl", "");
    if (!url.startsWith("https://")) {
      // No stream synced yet: open the radio screen once so the app can hand the widget its stream.
      Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
      if (launch == null) launch = new Intent();
      launch.setAction(Intent.ACTION_VIEW).setData(android.net.Uri.parse("eg.rafeeq.app://open?tab=worship&sub=radio"));
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      try { context.startActivity(launch); } catch (Exception ignored) {}
      return;
    }
    Intent svc = new Intent(context, RafeeqAudioService.class);
    svc.setAction(RafeeqAudioService.ACT_PLAY);
    svc.putExtra("url", url);
    svc.putExtra("live", true);
    svc.putExtra("title", sp.getString("radioTitle", FALLBACK_TITLE));
    svc.putExtra("artist", "بث مباشر · تطبيق رفيق");
    ArrayList<String> alternatives = new ArrayList<>();
    try {
      JSONArray a = new JSONArray(sp.getString("radioAlts", "[]"));
      for (int i = 0; i < Math.min(8, a.length()); i++) {
        String alt = a.optString(i);
        if (alt.startsWith("https://") && !alt.equals(url)) alternatives.add(alt);
      }
    } catch (Exception ignored) {}
    svc.putStringArrayListExtra("alternatives", alternatives);
    // Same synchronous reset the app does, so the card shows "جاري التشغيل" instead of the last attempt.
    RafeeqAudioService.radioDetail = "";
    RafeeqAudioService.radioStatus = "loading";
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(svc);
      else context.startService(svc);
    } catch (Exception ignored) {}
    refresh(context);
  }

  private static void render(Context context, AppWidgetManager mgr, int[] ids) {
    if (ids == null) return;
    SharedPreferences sp = context.getSharedPreferences(WidgetBridgePlugin.PREFS, Context.MODE_PRIVATE);
    String title = sp.getString("radioTitle", FALLBACK_TITLE);
    boolean hasStream = sp.getString("radioUrl", "").startsWith("https://");
    String state = RafeeqAudioService.radioStatus;
    String main, sub, btn;
    if ("playing".equals(state)) { main = "شغّالة دلوقتي"; sub = "اضغط توقف البث"; btn = "وقّف"; }
    else if ("loading".equals(state)) { main = "جاري التشغيل…"; sub = "اضغط تلغي المحاولة"; btn = "إلغاء"; }
    else if ("paused".equals(state)) { main = "متوقفة مؤقتاً"; sub = "اضغط تكمّل البث"; btn = "كمّل"; }
    else if ("failed".equals(state)) { main = "تعذر التشغيل"; sub = "اضغط تحاول تاني"; btn = "جرّب"; }
    else if (hasStream) { main = "اضغط تشغّل الإذاعة"; sub = "بث مباشر · إذاعة القرآن الكريم"; btn = "شغّل"; }
    else { main = "افتح رفيق مرة واحدة"; sub = "عشان الويدجت يجيب رابط البث"; btn = "افتح"; }
    for (int id : ids) {
      int[] size = WidgetUi.sizeDp(mgr, id);
      boolean compact = size[1] < 110;
      int layoutId = WidgetUi.layout(context, compact ? "wg_radio_compact" : "wg_radio_full");
      if (layoutId == 0) continue;
      RemoteViews rv = new RemoteViews(context.getPackageName(), layoutId);
      rv.setTextViewText(WidgetUi.id(context, "wr_title"), title);
      rv.setTextViewText(WidgetUi.id(context, "wr_main"), main);
      // The live dot, "live" label and equalizer are shown only while the stream is really playing (not when stopped, failed or loading).
      boolean livePlaying = "playing".equals(state);
      if (!compact) {
        rv.setViewVisibility(WidgetUi.id(context, "wr_dot"), livePlaying ? android.view.View.VISIBLE : android.view.View.GONE);
        rv.setViewVisibility(WidgetUi.id(context, "wr_eq"), livePlaying ? android.view.View.VISIBLE : android.view.View.INVISIBLE);
        rv.setTextViewText(WidgetUi.id(context, "wr_sub"), livePlaying ? "بث مباشر" : "إذاعة القرآن الكريم");
      }
      String glyph = "▶";
      if ("وقّف".equals(btn)) glyph = "■"; else if ("إلغاء".equals(btn)) glyph = "✕"; else if ("جرّب".equals(btn)) glyph = "↻"; else if ("افتح".equals(btn)) glyph = "↗";
      rv.setTextViewText(WidgetUi.id(context, "wr_btn"), glyph);
      rv.setContentDescription(WidgetUi.id(context, "wr_btn"), btn);
      PendingIntent togglePi = PendingIntent.getBroadcast(context, 9952,
        new Intent(context, RadioWidgetProvider.class).setAction(ACT_TOGGLE),
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "wr_btn"), togglePi);
      rv.setOnClickPendingIntent(WidgetUi.id(context, "widget_root"), WidgetUi.open(context, 9953, "tab=worship&sub=radio"));
      mgr.updateAppWidget(id, rv);
    }
  }
}

package eg.rafeeq.app;

import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

// The bridge between the page and RafeeqAudioService.
//
// The service owns the sound, the media session and the notification; this plugin only hands it work and
// forwards what it reports back to the page. It deliberately creates no media session and no notification of
// its own: a second session is what made the lock screen flip between two players, and a second notification
// is what made the shade show the same playback twice. The one exception is the web-audio fallback below,
// used only when the service could not start at all: that notification carries a different id and no session,
// so it can never be mistaken for the service's.
@CapacitorPlugin(name = "MediaNotif")
public class MediaNotifPlugin extends Plugin {
  private static final String CH_ID = "rafeeq_media_playback_v2";
  // The service's notification is 9901 and lives in its own channel; this fallback uses 9903 so the two can
  // never overwrite each other in the notification manager.
  private static final int NOTIF_ID = 9903;
  private static final String ACT_STOP = "eg.rafeeq.app.MEDIA_STOP";
  private static final String ACT_TOGGLE = "eg.rafeeq.app.MEDIA_TOGGLE";
  // A recitation needs a hard stop in the shade; the radio's own stop keeps its pause semantics.
  private static final String ACT_STOP_QURAN = "eg.rafeeq.app.MEDIA_STOP_QURAN";
  private BroadcastReceiver receiver;

  private void emitAction(String act) {
    JSObject d = new JSObject();
    d.put("action", act);
    notifyListeners("mediaAction", d);
  }

  @Override
  public void load() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel ch = new NotificationChannel(CH_ID, "تشغيل الصوت والقرآن", NotificationManager.IMPORTANCE_LOW);
      ch.setSound(null, null);
      ch.enableVibration(false);
      ch.setShowBadge(false);
      NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null) nm.createNotificationChannel(ch);
    }
    receiver = new BroadcastReceiver() {
      @Override
      public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (RafeeqAudioService.ACT_RADIO_STATE.equals(a)) {
          JSObject state = new JSObject();
          state.put("state", RafeeqAudioService.radioStatus);
          state.put("detail", RafeeqAudioService.radioDetail);
          state.put("trace", RafeeqAudioService.radioTrace);
          notifyListeners("radioState", state);
        } else if (ACT_STOP.equals(a)) {
          emitAction("pause");
        } else if (ACT_TOGGLE.equals(a)) {
          emitAction("toggle");
        } else if (ACT_STOP_QURAN.equals(a)) {
          emitAction("stopQuran");
        } else if (RafeeqAudioService.ACT_PLAYBACK_STATE.equals(a)) {
          // The page mirrors the service: what is playing, which queue entry, and the title to show. This is
          // how an ayah the service advanced on its own while the screen was off lands on the right row.
          String pb = i.getStringExtra("state");
          JSObject ev = new JSObject();
          ev.put("action", pb != null ? pb : "stopped");
          ev.put("title", i.getStringExtra("title"));
          ev.put("url", i.getStringExtra("url"));
          ev.put("index", i.getIntExtra("index", -1));
          notifyListeners("mediaAction", ev);
        } else if (RafeeqAudioService.ACT_TRACK_ENDED.equals(a)) {
          emitAction("ended");
        }
      }
    };
    IntentFilter f = new IntentFilter();
    f.addAction(ACT_STOP);
    f.addAction(ACT_TOGGLE);
    f.addAction(RafeeqAudioService.ACT_TRACK_ENDED);
    f.addAction(ACT_STOP_QURAN);
    f.addAction(RafeeqAudioService.ACT_PLAYBACK_STATE);
    f.addAction(RafeeqAudioService.ACT_RADIO_STATE);
    ContextCompat.registerReceiver(getContext(), receiver, f, ContextCompat.RECEIVER_NOT_EXPORTED);
  }

  @PluginMethod
  public void getRadioState(PluginCall call) {
    JSObject state = new JSObject();
    state.put("state", RafeeqAudioService.radioStatus);
    state.put("detail", RafeeqAudioService.radioDetail);
    state.put("trace", RafeeqAudioService.radioTrace);
    call.resolve(state);
  }

  // What the service is playing right now, even if this page was closed and reopened while it played. The page
  // reads this on mount so it shows the recitation as playing instead of handing over a new queue over it.
  @PluginMethod
  public void getPlaybackState(PluginCall call) {
    JSObject out = new JSObject();
    RafeeqAudioService svc = RafeeqAudioService.instance();
    if (svc != null) {
      svc.fillPlaybackSnapshot(out);
    } else {
      out.put("state", "idle");
      out.put("title", "");
      out.put("url", "");
      out.put("index", -1);
      out.put("queueLength", 0);
      out.put("source", "");
    }
    call.resolve(out);
  }

  @Override
  protected void handleOnDestroy() {
    if (receiver != null) getContext().unregisterReceiver(receiver);
    super.handleOnDestroy();
  }

  @PluginMethod
  public void playUrl(PluginCall call) {
    String url = call.getString("url", "");
    String title = call.getString("title", "إذاعة القرآن الكريم — القاهرة");
    String artist = call.getString("artist", "بث مباشر · تطبيق رفيق");
    if (!url.startsWith("https://")) { call.reject("invalid_url"); return; }
    Context ctx = getContext();
    Intent svc = new Intent(ctx, RafeeqAudioService.class);
    svc.setAction(RafeeqAudioService.ACT_PLAY);
    svc.putExtra("url", url);
    svc.putExtra("live", Boolean.TRUE.equals(call.getBoolean("live", false)));
    // Reset synchronously so the page never reads the previous attempt's "failed" while the service is still starting.
    RafeeqAudioService.radioDetail = "";
    if (Boolean.TRUE.equals(call.getBoolean("live", false))) RafeeqAudioService.radioStatus = "loading";
    com.getcapacitor.JSArray urls = call.getArray("alternatives");
    if (urls != null) {
      java.util.ArrayList<String> alternatives = new java.util.ArrayList<>();
      for (int i = 0; i < Math.min(8, urls.length()); i++) {
        String alternative = urls.optString(i);
        if (alternative.startsWith("https://") && !alternative.equals(url)) alternatives.add(alternative);
      }
      svc.putStringArrayListExtra("alternatives", alternatives);
    }
    // The recitation queue: previous and next move through this list inside the service, with no page running.
    java.util.ArrayList<RafeeqAudioService.QueueItem> queue = readQueueItems(call.getArray("queue"));
    if (!queue.isEmpty()) svc.putExtra("queue", queue);
    svc.putExtra("title", title);
    svc.putExtra("artist", artist);
    svc.putExtra("source", call.getString("source", ""));
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(svc);
      else ctx.startService(svc);
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  @PluginMethod
  public void pauseNative(PluginCall call) {
    Context ctx = getContext();
    try {
      ctx.startService(new Intent(ctx, RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PAUSE_ONLY));
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  @PluginMethod
  public void resumeNative(PluginCall call) {
    Context ctx = getContext();
    try {
      ctx.startService(new Intent(ctx, RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_RESUME));
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  private java.util.ArrayList<RafeeqAudioService.QueueItem> readQueueItems(com.getcapacitor.JSArray queueArray) {
    java.util.ArrayList<RafeeqAudioService.QueueItem> queue = new java.util.ArrayList<>();
    if (queueArray == null) return queue;
    for (int i = 0; i < Math.min(300, queueArray.length()); i++) {
      org.json.JSONObject item = queueArray.optJSONObject(i);
      if (item == null) continue;
      String itemUrl = item.optString("url", "");
      if (!itemUrl.startsWith("https://")) continue;
      java.util.ArrayList<String> alts = new java.util.ArrayList<>();
      org.json.JSONArray itemAlts = item.optJSONArray("alternatives");
      if (itemAlts != null) {
        for (int j = 0; j < Math.min(6, itemAlts.length()); j++) {
          String alt = itemAlts.optString(j);
          if (alt != null && alt.startsWith("https://") && !alt.equals(itemUrl)) alts.add(alt);
        }
      }
      // A meta that is not a string is refused rather than stringified: an object would reach the page as
      // "{page=1, idx=2}", fail to parse there, and the reader would quietly stay on the wrong ayah.
      Object rawMeta = item.opt("meta");
      String meta = rawMeta instanceof String ? (String) rawMeta : "";
      queue.add(new RafeeqAudioService.QueueItem(itemUrl, item.optString("title", ""), alts, meta));
    }
    return queue;
  }

  // Extends a recitation that is already playing. The page calls this while it is still in the foreground, so
  // the queue reaches past the end of the page it started on and a locked screen keeps going.
  @PluginMethod
  public void appendQueue(PluginCall call) {
    java.util.ArrayList<RafeeqAudioService.QueueItem> queue = readQueueItems(call.getArray("queue"));
    if (queue.isEmpty()) { call.resolve(); return; }
    Context ctx = getContext();
    try {
      Intent svc = new Intent(ctx, RafeeqAudioService.class);
      svc.setAction(RafeeqAudioService.ACT_QUEUE_APPEND);
      svc.putExtra("queue", queue);
      ctx.startService(svc);
    } catch (Exception ignored) {}
    call.resolve();
  }

  @PluginMethod
  public void next(PluginCall call) {
    Context ctx = getContext();
    try {
      ctx.startService(new Intent(ctx, RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_NEXT));
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  @PluginMethod
  public void prev(PluginCall call) {
    Context ctx = getContext();
    try {
      ctx.startService(new Intent(ctx, RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_PREV));
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  // Stopping goes through the service's own stop, which takes the notification down with it. Calling
  // stopService() here instead used to kill the service mid-flight and leave the shade to clean up after it.
  @PluginMethod
  public void stopNative(PluginCall call) {
    Context ctx = getContext();
    try {
      ctx.startService(new Intent(ctx, RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_STOP));
    } catch (Exception ignored) {}
    NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.cancel(NOTIF_ID);
    call.resolve();
  }

  // Only for the web-audio fallback: the sound is coming from the WebView because the service could not
  // start, so this notification is the only control there is. It carries no media session on purpose.
  @PluginMethod
  public void show(PluginCall call) {
    String title = call.getString("title", "إذاعة القرآن الكريم — القاهرة");
    String artist = call.getString("artist", "بث مباشر · تطبيق رفيق");
    final boolean paused = Boolean.TRUE.equals(call.getBoolean("paused", false));
    Context ctx = getContext();
    Bitmap art = null;
    try {
      int appIcon = ctx.getApplicationInfo().icon;
      if (appIcon != 0) art = BitmapFactory.decodeResource(ctx.getResources(), appIcon);
    } catch (Exception ignored) {}

    Intent openIntent = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
    PendingIntent openPi = PendingIntent.getActivity(ctx, 0, openIntent != null ? openIntent : new Intent(), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent toggleIntent = new Intent(ACT_TOGGLE).setPackage(ctx.getPackageName());
    PendingIntent togglePi = PendingIntent.getBroadcast(ctx, 2, toggleIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent hardStopIntent = new Intent(ACT_STOP_QURAN).setPackage(ctx.getPackageName());
    PendingIntent hardStopPi = PendingIntent.getBroadcast(ctx, 4, hardStopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
      ? new Notification.Builder(ctx, CH_ID)
      : new Notification.Builder(ctx);
    b.setSmallIcon(R.drawable.ic_stat_rafeeq)
      .setContentTitle(title)
      .setContentText(artist)
      .setSubText("رفيق · صوتيات")
      .setContentIntent(openPi)
      .setOngoing(!paused)
      .setOnlyAlertOnce(true)
      .setColor(0xFF0F766E)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .addAction(new Notification.Action.Builder(paused ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause, paused ? "تشغيل" : "إيقاف مؤقت", togglePi).build());
    b.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إيقاف", hardStopPi).build());
    if (art != null) b.setLargeIcon(art);
    NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.notify(NOTIF_ID, b.build());
    call.resolve();
  }

  @PluginMethod
  public void hide(PluginCall call) {
    Context ctx = getContext();
    NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.cancel(NOTIF_ID);
    call.resolve();
  }
}

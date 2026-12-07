package eg.rafeeq.app;

import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MediaNotif")
public class MediaNotifPlugin extends Plugin {
  private static final String CH_ID = "rafeeq_media_playback_v2";
  private static final int NOTIF_ID = 9902;
  private static final String ACT_STOP = "eg.rafeeq.app.MEDIA_STOP";
  private static final String ACT_TOGGLE = "eg.rafeeq.app.MEDIA_TOGGLE";
  // A recitation needs a hard stop in the shade; the radio's own stop keeps its pause semantics.
  private static final String ACT_STOP_QURAN = "eg.rafeeq.app.MEDIA_STOP_QURAN";
  private BroadcastReceiver receiver;
  private MediaSession mediaSession;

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
    mediaSession = new MediaSession(getContext(), "RafeeqWebMediaSession");
    mediaSession.setCallback(new MediaSession.Callback() {
      @Override public void onPlay() { emitAction("toggle"); }
      @Override public void onPause() { emitAction("toggle"); }
      @Override public void onStop() { emitAction("pause"); }
    });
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
          String pb = i.getStringExtra("state");
          emitAction(pb != null ? pb : "stopped");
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

  @Override
  protected void handleOnDestroy() {
    if (receiver != null) getContext().unregisterReceiver(receiver);
    if (mediaSession != null) mediaSession.release();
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
    svc.putExtra("title", title);
    svc.putExtra("artist", artist);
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
  public void stopNative(PluginCall call) {
    Context ctx = getContext();
    try {
      ctx.stopService(new Intent(ctx, RafeeqAudioService.class));
    } catch (Exception ignored) {}
    call.resolve();
  }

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

    if (mediaSession != null) {
      MediaMetadata.Builder mb = new MediaMetadata.Builder()
        .putString(MediaMetadata.METADATA_KEY_TITLE, title)
        .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
        .putString(MediaMetadata.METADATA_KEY_ALBUM, "تطبيق رفيق");
      if (art != null) mb.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
      mediaSession.setMetadata(mb.build());
      mediaSession.setPlaybackState(new PlaybackState.Builder()
        .setActions(PlaybackState.ACTION_STOP | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PLAY_PAUSE)
        .setState(paused ? PlaybackState.STATE_PAUSED : PlaybackState.STATE_PLAYING, PlaybackState.PLAYBACK_POSITION_UNKNOWN, paused ? 0.0f : 1.0f)
        .build());
      mediaSession.setActive(true);
    }

    Intent openIntent = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
    PendingIntent openPi = PendingIntent.getActivity(ctx, 0, openIntent != null ? openIntent : new Intent(), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent toggleIntent = new Intent(ACT_TOGGLE).setPackage(ctx.getPackageName());
    PendingIntent togglePi = PendingIntent.getBroadcast(ctx, 2, toggleIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent stopIntent = new Intent(ACT_STOP).setPackage(ctx.getPackageName());
    PendingIntent stopPi = PendingIntent.getBroadcast(ctx, 1, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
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
    if (mediaSession != null) {
      b.setStyle(new Notification.MediaStyle().setMediaSession(mediaSession.getSessionToken()).setShowActionsInCompactView(0, 1));
    }
    NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.notify(NOTIF_ID, b.build());
    call.resolve();
  }

  @PluginMethod
  public void hide(PluginCall call) {
    Context ctx = getContext();
    if (mediaSession != null) mediaSession.setActive(false);
    NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.cancel(NOTIF_ID);
    call.resolve();
  }
}

package eg.rafeeq.app;

import android.app.*;
import android.content.*;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

public class RafeeqAudioService extends Service {
  public static final String CH_ID = "rafeeq_media_playback";
  public static final int NOTIF_ID = 9901;
  public static final String ACT_PLAY = "eg.rafeeq.app.AUDIO_PLAY";
  public static final String ACT_PAUSE = "eg.rafeeq.app.AUDIO_PAUSE";
  public static final String ACT_STOP = "eg.rafeeq.app.AUDIO_STOP";

  private MediaPlayer player;
  private String curTitle = "إذاعة القرآن الكريم — رفيق";
  private String curArtist = "بث مباشر";
  private String curUrl = "";
  private boolean isPlaying = false;

  @Override
  public void onCreate() {
    super.onCreate();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel ch = new NotificationChannel(CH_ID, "تشغيل الصوت والراديو", NotificationManager.IMPORTANCE_LOW);
      ch.setShowBadge(false);
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      if (nm != null) nm.createNotificationChannel(ch);
    }
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    if (intent == null) return START_NOT_STICKY;
    String action = intent.getAction();
    if (ACT_STOP.equals(action)) {
      stopPlayer();
      stopForeground(true);
      stopSelf();
      return START_NOT_STICKY;
    }
    if (ACT_PAUSE.equals(action)) {
      if (player != null && player.isPlaying()) {
        player.pause();
        isPlaying = false;
        showNotification();
      } else if (player != null) {
        player.start();
        isPlaying = true;
        showNotification();
      }
      return START_STICKY;
    }
    if (ACT_PLAY.equals(action)) {
      String t = intent.getStringExtra("title");
      String a = intent.getStringExtra("artist");
      String u = intent.getStringExtra("url");
      if (t != null && !t.isEmpty()) curTitle = t;
      if (a != null && !a.isEmpty()) curArtist = a;
      if (u != null && !u.isEmpty() && !u.equals(curUrl)) {
        curUrl = u;
        startUrl(curUrl);
      } else {
        isPlaying = true;
      }
      showNotification();
      return START_STICKY;
    }
    return START_NOT_STICKY;
  }

  private void startUrl(String url) {
    stopPlayer();
    try {
      player = new MediaPlayer();
      player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
      player.setAudioAttributes(new AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .build());
      player.setDataSource(url);
      player.setOnPreparedListener(mp -> {
        mp.start();
        isPlaying = true;
        showNotification();
      });
      player.setOnErrorListener((mp, w, e) -> {
        isPlaying = false;
        showNotification();
        return true;
      });
      player.prepareAsync();
    } catch (Exception ignored) {}
  }

  private void stopPlayer() {
    isPlaying = false;
    if (player != null) {
      try { if (player.isPlaying()) player.stop(); } catch (Exception ignored) {}
      try { player.release(); } catch (Exception ignored) {}
      player = null;
    }
  }

  private void showNotification() {
    Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
    PendingIntent openPi = PendingIntent.getActivity(this, 0, openIntent != null ? openIntent : new Intent(), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent pauseIntent = new Intent(this, RafeeqAudioService.class).setAction(ACT_PAUSE);
    PendingIntent pausePi = PendingIntent.getService(this, 1, pauseIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent stopIntent = new Intent(this, RafeeqAudioService.class).setAction(ACT_STOP);
    PendingIntent stopPi = PendingIntent.getService(this, 2, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
      ? new Notification.Builder(this, CH_ID)
      : new Notification.Builder(this);
    b.setSmallIcon(getApplicationInfo().icon)
      .setContentTitle(curTitle)
      .setContentText(curArtist)
      .setContentIntent(openPi)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .addAction(new Notification.Action.Builder(isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, isPlaying ? "إيقاف مؤقت" : "تشغيل", pausePi).build())
      .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إغلاق", stopPi).build());
    Notification n = b.build();
    try {
      startForeground(NOTIF_ID, n);
    } catch (Exception e) {
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      if (nm != null) nm.notify(NOTIF_ID, n);
    }
  }

  @Override
  public void onDestroy() {
    stopPlayer();
    super.onDestroy();
  }

  @Override
  public IBinder onBind(Intent intent) { return null; }
}

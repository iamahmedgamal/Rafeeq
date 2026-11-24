package eg.rafeeq.app;

import android.app.*;
import android.content.*;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.net.Uri;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

public class RafeeqAudioService extends Service {
  public static final String CH_ID = "rafeeq_media_playback";
  public static final int NOTIF_ID = 9901;
  public static final String ACT_PLAY = "eg.rafeeq.app.AUDIO_PLAY";
  public static final String ACT_PAUSE = "eg.rafeeq.app.AUDIO_PAUSE";
  public static final String ACT_PAUSE_ONLY = "eg.rafeeq.app.AUDIO_PAUSE_ONLY";
  static final String ACT_RADIO_STATE = "eg.rafeeq.app.RADIO_STATE";
  static volatile String radioStatus = "idle";
  static volatile String radioPhase = "idle";
  static volatile String radioError = "";
  static void diagnoseRadio(String phase, String code) { radioPhase = phase; radioError = code; }
  public static final String ACT_STOP = "eg.rafeeq.app.AUDIO_STOP";

  private MediaPlayer player;
  private MediaSession mediaSession;
  private AudioManager audioManager;
  private AudioFocusRequest focusRequest;
  private BroadcastReceiver noisyReceiver;
  private final Handler handler = new Handler(Looper.getMainLooper());
  private String curTitle = "إذاعة القرآن الكريم — رفيق";
  private String curArtist = "بث مباشر";
  private String curUrl = "";
  private boolean liveStream = false;
  private boolean isPlaying = false;
  private boolean preparing = false;
  private boolean pausedByFocusLoss = false;
  private ArrayList<String> alternatives = new ArrayList<>();
  private int retryCount = 0;
  private long playbackGeneration = 0;
  private final Runnable prepareTimeout = () -> { diagnoseRadio("timeout", "prepare_timeout"); handleStreamFailure(); };

  private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
    if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
      pausedByFocusLoss = false;
      pausePlayback();
    } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
      pausedByFocusLoss = isPlaying || preparing;
      pausePlayback();
    } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK && player != null) {
      try { player.setVolume(0.25f, 0.25f); } catch (Exception ignored) {}
    } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
      try { if (player != null) player.setVolume(1.0f, 1.0f); } catch (Exception ignored) {}
      if (pausedByFocusLoss) { pausedByFocusLoss = false; resumePlayback(); }
    }
  };

  @Override
  public void onCreate() {
    super.onCreate();
    diagnoseRadio("service_created", "");
    audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel ch = new NotificationChannel(CH_ID, "تشغيل الصوت والراديو", NotificationManager.IMPORTANCE_LOW);
      ch.setShowBadge(false);
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      if (nm != null) nm.createNotificationChannel(ch);
    }
    mediaSession = new MediaSession(this, "RafeeqMediaSession");
    mediaSession.setCallback(new MediaSession.Callback() {
      @Override public void onPlay() { resumePlayback(); }
      @Override public void onPause() { pausedByFocusLoss = false; pausePlayback(); }
      @Override public void onStop() { shutdownService(); }
    });
    mediaSession.setActive(true);

    noisyReceiver = new BroadcastReceiver() {
      @Override
      public void onReceive(Context context, Intent intent) {
        if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction())) {
          pausedByFocusLoss = false;
          pausePlayback();
        }
      }
    };
    registerReceiver(noisyReceiver, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    if (intent == null) return START_NOT_STICKY;
    String action = intent.getAction();
    if (ACT_STOP.equals(action)) {
      shutdownService();
      return START_NOT_STICKY;
    }
    if (ACT_PAUSE_ONLY.equals(action)) {
      pausedByFocusLoss = false;
      pausePlayback();
      return START_STICKY;
    }
    if (ACT_PAUSE.equals(action)) {
      pausedByFocusLoss = false;
      if (isPlaying || preparing) pausePlayback();
      else resumePlayback();
      return START_STICKY;
    }
    if (ACT_PLAY.equals(action)) {
      diagnoseRadio("service_command", "");
      String t = intent.getStringExtra("title");
      String a = intent.getStringExtra("artist");
      String u = intent.getStringExtra("url");
      if (t != null && !t.isEmpty()) curTitle = t;
      if (a != null && !a.isEmpty()) curArtist = a;
      retryCount = 0;
      pausedByFocusLoss = false;
      liveStream = intent.getBooleanExtra("live", false);
      if (u != null && !u.isEmpty() && (!u.equals(curUrl) || player == null)) {
        curUrl = u;
        ArrayList<String> nextSources = intent.getStringArrayListExtra("alternatives");
        alternatives = nextSources == null ? new ArrayList<>() : nextSources;
        publishRadio(liveStream ? "loading" : "idle");
        showNotification();
        startUrl(curUrl);
      } else {
        resumePlayback();
      }
      updateSessionState();
      showNotification();
      return START_STICKY;
    }
    return START_NOT_STICKY;
  }

  private boolean requestFocus() {
    if (audioManager == null) return true;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      AudioAttributes attrs = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build();
      focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
        .setAudioAttributes(attrs)
        .setOnAudioFocusChangeListener(focusListener)
        .build();
      return audioManager.requestAudioFocus(focusRequest) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    }
    return audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
  }

  private void abandonFocus() {
    if (audioManager == null) return;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
      audioManager.abandonAudioFocusRequest(focusRequest);
    } else {
      audioManager.abandonAudioFocus(focusListener);
    }
  }

  private void startUrl(String url) {
    stopPlayer();
    final long generation = playbackGeneration;
    if (!requestFocus()) {
      diagnoseRadio("focus", "focus_denied");
      publishRadio(liveStream ? "failed" : "idle");
      shutdownService();
      return;
    }
    diagnoseRadio("redirect", "");
    // Redirect resolution is part of preparation, not a paused player.
    preparing = true;
    updateSessionState();
    showNotification();
    handler.postDelayed(prepareTimeout, 12000);
    try {
      final String targetUrl = url;
      new Thread(() -> {
        String resolved = targetUrl;
        try {
          String current = targetUrl;
          for (int hop = 0; hop < 4; hop++) {
            HttpURLConnection conn = (HttpURLConnection) new URL(current).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(4500);
            conn.setReadTimeout(4500);
            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) Rafeeq/2.8");
            int code = conn.getResponseCode();
            String loc = conn.getHeaderField("Location");
            conn.disconnect();
            if (code >= 300 && code < 400 && loc != null && !loc.isEmpty()) {
              current = secureRadioRedirect(loc.startsWith("http") ? loc : new URL(new URL(current), loc).toString());
            } else {
              break;
            }
          }
          resolved = current;
        } catch (Exception error) { android.util.Log.w("RafeeqRadio", "redirect-open: " + error.getClass().getSimpleName());
          handler.post(() -> { if (generation == playbackGeneration) diagnoseRadio("redirect", "redirect_open_failed"); }); }
        final String finalUrl = resolved;
        handler.post(() -> {
          if (generation != playbackGeneration) return;
          startResolvedUrl(finalUrl);
        });
      }).start();
      return;
    } catch (Exception ignored) {
      handleStreamFailure();
    }
  }

  // MediaPlayer.setDataSource can block while opening a network connection. Never run
  // it on the service/main looper, which owns pause, notification actions and timeout.
  private void startResolvedUrl(String url) {
    diagnoseRadio("data_source", "");
    final long generation = playbackGeneration;
    new Thread(() -> {
      MediaPlayer candidate = null;
      try {
        candidate = new MediaPlayer();
        candidate.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
        candidate.setAudioAttributes(new AudioAttributes.Builder()
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .setUsage(AudioAttributes.USAGE_MEDIA).build());
        configurePlayerDataSource(candidate, url);
        final MediaPlayer ready = candidate;
        handler.post(() -> {
          if (generation != playbackGeneration) { releaseCandidate(ready); return; }
          attachPreparedPlayer(ready);
        });
      } catch (Exception ignored) {
        releaseCandidate(candidate);
        handler.post(() -> { if (generation == playbackGeneration) { diagnoseRadio("data_source", "data_source_failed"); handleStreamFailure(); } });
      }
    }, "RafeeqAudioOpen").start();
  }

  // Radiojar returns tokenized HTTP redirects even though its stream nodes support
  // HTTPS for the exact token/path. Keep transport secure without a cleartext opt-in.
  static String secureRadioRedirect(String target) throws Exception {
    URL parsed = new URL(target);
    String host = parsed.getHost().toLowerCase(java.util.Locale.ROOT);
    if ("http".equals(parsed.getProtocol()) && host.matches("n[0-9a-f]{2}\\.radiojar\\.com")
        && (parsed.getPort() == -1 || parsed.getPort() == 80) && parsed.getUserInfo() == null) {
      return new URL("https", host, parsed.getFile()).toString();
    }
    return target;
  }

  protected void configurePlayerDataSource(MediaPlayer candidate, String url) throws Exception {
    Map<String, String> headers = new HashMap<>();
    headers.put("User-Agent", "Mozilla/5.0 (Linux; Android 14) Rafeeq/2.8");
    android.util.Log.i("RafeeqRadio", "open-host=" + Uri.parse(url).getHost() + " scheme=" + Uri.parse(url).getScheme());
    candidate.setDataSource(getApplicationContext(), Uri.parse(url), headers);
  }

  private static void releaseCandidate(MediaPlayer candidate) {
    if (candidate != null) try { candidate.release(); } catch (Exception ignored) {}
  }

  private void attachPreparedPlayer(MediaPlayer ready) {
    try {
      player = ready;
      diagnoseRadio("prepare", "");
      preparing = true;
      updateSessionState();
      showNotification();
      player.setOnPreparedListener(mp -> {
        if (mp != player) return;
        handler.removeCallbacks(prepareTimeout);
        preparing = false;
        try { mp.start(); } catch (IllegalStateException error) { diagnoseRadio("playing", "play_start_failed"); handleStreamFailure(); return; }
        isPlaying = true;
        diagnoseRadio("playing", "");
        updateSessionState();
        showNotification();
      });
      player.setOnErrorListener((mp, what, extra) -> {
        android.util.Log.w("RafeeqRadio", "platform-error=" + what + "/" + extra);
        if (mp == player) { diagnoseRadio("decoder", "media_" + what + "_" + extra); handleStreamFailure(); }
        return true;
      });
      player.setOnCompletionListener(mp -> {
        if (mp != player) return;
        if (liveStream) handleStreamFailure();
        else shutdownService();
      });
      player.prepareAsync();
    } catch (Exception ignored) {
      diagnoseRadio("prepare", "prepare_start_failed");
      handleStreamFailure();
    }
  }

  private void handleStreamFailure() {
    stopPlayer();
    if (!alternatives.isEmpty()) {
      curUrl = alternatives.remove(0);
    } else if (retryCount++ >= 2) {
      if (liveStream) publishRadio("failed");
      shutdownService();
      return;
    }
    preparing = true;
    updateSessionState();
    showNotification();
    handler.postDelayed(() -> startUrl(curUrl), 2000);
  }

  private void pausePlayback() {
    diagnoseRadio("paused", "");
    playbackGeneration++;
    handler.removeCallbacksAndMessages(null);
    if (preparing) {
      releasePlayer();
      if (!pausedByFocusLoss) abandonFocus();
    } else if (player != null) {
      try { player.pause(); } catch (Exception ignored) {}
    }
    isPlaying = false;
    updateSessionState();
    showNotification();
  }

  private void resumePlayback() {
    if (preparing) return;
    if (player != null) {
      if (requestFocus()) {
        try { player.start(); isPlaying = true; diagnoseRadio("playing", ""); } catch (Exception ignored) {}
      }
    } else if (curUrl != null && !curUrl.isEmpty()) {
      startUrl(curUrl);
    }
    updateSessionState();
    showNotification();
  }

  private void stopPlayer() {
    releasePlayer();
    abandonFocus();
  }

  private void releasePlayer() {
    playbackGeneration++;
    preparing = false;
    isPlaying = false;
    handler.removeCallbacksAndMessages(null);
    if (player != null) {
      try { if (player.isPlaying()) player.stop(); } catch (Exception ignored) {}
      try { player.release(); } catch (Exception ignored) {}
      player = null;
    }
  }

  private void shutdownService() {
    stopPlayer();
    if (!"failed".equals(radioStatus)) publishRadio("idle");
    if (mediaSession != null) {
      try { mediaSession.setActive(false); } catch (Exception ignored) {}
    }
    stopForeground(true);
    stopSelf();
  }

  private void publishRadio(String status) {
    if (status.equals(radioStatus)) return;
    radioStatus = status;
    sendBroadcast(new Intent(ACT_RADIO_STATE).setPackage(getPackageName()).putExtra("state", status));
  }

  private void updateSessionState() {
    if (liveStream && !"failed".equals(radioStatus)) {
      publishRadio(isPlaying ? "playing" : preparing ? "loading" : "paused");
    }

    if (mediaSession == null) return;
    mediaSession.setMetadata(new MediaMetadata.Builder()
      .putString(MediaMetadata.METADATA_KEY_TITLE, curTitle)
      .putString(MediaMetadata.METADATA_KEY_ARTIST, curArtist)
      .build());
    long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP;
    int state = isPlaying ? PlaybackState.STATE_PLAYING : preparing ? PlaybackState.STATE_BUFFERING : PlaybackState.STATE_PAUSED;
    mediaSession.setPlaybackState(new PlaybackState.Builder().setActions(actions).setState(state, PlaybackState.PLAYBACK_POSITION_UNKNOWN, isPlaying ? 1.0f : 0.0f).build());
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
    android.graphics.Bitmap art = null;
    try {
      int appIcon = getApplicationInfo().icon;
      if (appIcon != 0) art = android.graphics.BitmapFactory.decodeResource(getResources(), appIcon);
    } catch (Exception ignored) {}
    b.setSmallIcon(R.drawable.ic_stat_rafeeq)
      .setContentTitle(curTitle)
      .setContentText(curArtist)
      .setSubText("رفيق · صوتيات")
      .setContentIntent(openPi)
      .setOngoing(isPlaying || preparing)
      .setOnlyAlertOnce(true)
      .setColor(0xFF0F766E)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .addAction(new Notification.Action.Builder(isPlaying || preparing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, isPlaying || preparing ? "إيقاف مؤقت" : "تشغيل", pausePi).build())
      .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إغلاق", stopPi).build());
    if (art != null) b.setLargeIcon(art);
    if (mediaSession != null) {
      b.setStyle(new Notification.MediaStyle().setMediaSession(mediaSession.getSessionToken()).setShowActionsInCompactView(0, 1));
    }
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
    if (!"failed".equals(radioStatus)) publishRadio("idle");
    if (noisyReceiver != null) {
      try { unregisterReceiver(noisyReceiver); } catch (Exception ignored) {}
    }
    if (mediaSession != null) {
      try { mediaSession.release(); } catch (Exception ignored) {}
    }
    super.onDestroy();
  }

  @Override
  public IBinder onBind(Intent intent) { return null; }
}

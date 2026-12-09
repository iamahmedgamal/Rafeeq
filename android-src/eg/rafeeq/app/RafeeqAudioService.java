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
  // The adhan's own channel: silent, because the sound is the recording the service plays, and a channel that
  // rang as well would put a notification tone under the adhan.
  public static final String CH_ADHAN = "rafeeq_adhan_playback";
  public static final int NOTIF_ID = 9901;
  // An adhan is not a recitation: it has no queue, it never resumes, and it is over when the recording ends.
  public static final String ACT_ADHAN = "eg.rafeeq.app.ADHAN_PLAY";
  static final String ACT_ADHAN_STATE = "eg.rafeeq.app.ADHAN_STATE";
  private boolean adhanMode = false;
  private String adhanSound = "";
  // A recording that never reports its end (a damaged file, a device that stalls at the last frame) must not
  // leave a foreground service and a lock-screen card behind it.
  private final Runnable adhanCap = new Runnable() { @Override public void run() { if (adhanMode) shutdownService(); } };

  /** Whether an adhan is playing right now, for the page and for the plan's own health check. */
  public static boolean adhanPlaying() {
    RafeeqAudioService s = instance;
    return s != null && s.adhanMode && (s.isPlaying || s.preparing);
  }
  // Where the recitation written down for a restart is kept.
  private static final String RESUME_KEY = "state";
  public static final String ACT_PLAY = "eg.rafeeq.app.AUDIO_PLAY";
  public static final String ACT_PAUSE = "eg.rafeeq.app.AUDIO_PAUSE";
  static final String ACT_RADIO_STATE = "eg.rafeeq.app.RADIO_STATE";
  static volatile String radioStatus = "idle";
  // Short machine-readable reason for the last radio failure (resolve / mp_error / prepare_timeout / stall), shown in the app so a device failure can be diagnosed.
  static volatile String radioDetail = "";
  // The last failure while building the page's playback snapshot, empty when the last one succeeded.
  static volatile String snapshotError = "";
  // Stage timings of the last radio start (ms since the play request), read by the app to show where the time went.
  static volatile String radioTrace = "";
  private static volatile long traceT0 = 0;
  private static synchronized void trace(String ev) {
    if (traceT0 == 0) traceT0 = System.currentTimeMillis();
    String t = ev + "@" + (System.currentTimeMillis() - traceT0);
    radioTrace = radioTrace.isEmpty() ? t : (radioTrace.length() > 300 ? radioTrace : radioTrace + "," + t);
  }
  private static synchronized void traceReset() { traceT0 = System.currentTimeMillis(); radioTrace = ""; }
  public static final String ACT_STOP = "eg.rafeeq.app.AUDIO_STOP";
  public static final String ACT_PAUSE_ONLY = "eg.rafeeq.app.AUDIO_PAUSE_ONLY";
  public static final String ACT_RESUME = "eg.rafeeq.app.AUDIO_RESUME";
  // Shade and lock-screen transport for a recitation. The queue lives in this service, so previous and next
  // move the recitation with the screen off, where the page's JavaScript is not running.
  public static final String ACT_NEXT = "eg.rafeeq.app.AUDIO_NEXT";
  public static final String ACT_PREV = "eg.rafeeq.app.AUDIO_PREV";
  // The page tops the queue up while it is still in the foreground, so a locked screen keeps reciting past the
  // end of the page it started on instead of stopping there.
  public static final String ACT_QUEUE_APPEND = "eg.rafeeq.app.AUDIO_QUEUE_APPEND";
  // A non-live track reached its end: the web layer advances to the next surah and reposts the notification.
  public static final String ACT_TRACK_ENDED = "eg.rafeeq.app.TRACK_ENDED";
  // Recitation state, so the page knows the service is playing even when the page did not start it.
  public static final String ACT_PLAYBACK_STATE = "eg.rafeeq.app.PLAYBACK_STATE";

  // The running service, for the plugin's getPlaybackState: the page has to read what is playing before it decides
  // to start anything, and this service outlives the WebView that started it.
  private static volatile RafeeqAudioService instance;
  public static RafeeqAudioService instance() { return instance; }

  private MediaPlayer player;
  // Experimental live-radio path: Media3 ExoPlayer with a small start buffer. Any failure before audio starts falls back to the MediaPlayer path below.
  private androidx.media3.exoplayer.ExoPlayer exo;
  private boolean exoDisabled = false;
  private boolean exoStarted = false;
  private String exoUrl = "";
  private final Runnable exoStartTimeout = () -> { if (exo != null && !exoStarted) { radioDetail = "exo_start_timeout"; trace("exo_timeout"); exoFallback(exoUrl); } };
  private MediaSession mediaSession;
  // Focus is taken once per listening session, not once per ayah: dropping and re-asking for it between tracks made
  // other apps flap and could lose the recitation if another app grabbed focus in the gap.
  private final AudioFocusSession focusSession = new AudioFocusSession();
  private AudioManager audioManager;
  private AudioFocusRequest focusRequest;
  private BroadcastReceiver noisyReceiver;
  private final Handler handler = new Handler(Looper.getMainLooper());
  private String curTitle = "إذاعة القرآن الكريم — رفيق";
  private String curArtist = "بث مباشر";
  private String curUrl = "";
  // Which screen handed the recitation over ("reader" or "listen"), so a page that reopens shows it as playing on
  // the right screen instead of starting a second queue over the one that never stopped.
  private String curSource = "";
  private boolean liveStream = false;
  private boolean isPlaying = false;
  private boolean preparing = false;
  private boolean pausedByFocusLoss = false;
  private ArrayList<String> alternatives = new ArrayList<>();
  // One recitation is a queue of ayahs or surahs, handed over by the page when the play starts. Advancing it
  // here, instead of in the page, is what keeps the recitation going and the notification truthful while the
  // WebView is paused with the screen off.
  public static class QueueItem implements java.io.Serializable {
    public final String url;
    public final String title;
    public final ArrayList<String> alts;
    // What this entry is on the page that queued it, such as {"page":12,"idx":3} for an ayah. The service only
    // carries it and hands it back, so a page that reopens can put the reader back on the ayah being recited.
    public final String meta;
    QueueItem(String url, String title, ArrayList<String> alts, String meta) {
      this.url = url;
      this.title = title == null ? "" : title;
      this.alts = alts == null ? new ArrayList<>() : alts;
      this.meta = meta == null ? "" : meta;
    }
  }
  private ArrayList<QueueItem> queue = new ArrayList<>();
  private int queueIndex = 0;
  // The recitation written down while it plays, so a service the system killed comes back on the same ayah at the
  // same second instead of leaving the phone silent. PlaybackResume owns the format and the rules for resuming.
  private android.content.SharedPreferences resumePrefs;
  private int pendingSeekMs = 0;
  // The next track, prepared while this one plays and handed to the platform as its successor, so the recitation
  // runs on without the gap a fresh prepare leaves. Every failure falls back to the plain per-track start.
  private MediaPlayer armedNext;
  private int armedIndex = -1;
  // The player a hand-over replaced, released a moment later or on the next teardown, whichever comes first. It used
  // to be a bare postDelayed, and a pause inside those 600 ms cleared the callback and leaked the player.
  private final PlayerRetirement<MediaPlayer> retiring = new PlayerRetirement<>(
    new PlayerRetirement.Scheduler() {
      @Override public void after(long delayMillis, Runnable action) { handler.postDelayed(action, delayMillis); }
    },
    new PlayerRetirement.Releaser<MediaPlayer>() {
      @Override public void release(MediaPlayer player) { try { player.release(); } catch (Exception ignored) {} }
    });
  // Some devices hand over to the armed successor without calling the completion listener; this notices that the
  // successor is the audible one and takes the state over, so the title and the notification never go stale.
  private final Runnable armedWatchdog = new Runnable() {
    @Override public void run() {
      if (liveStream || armedNext == null || player == null) return;
      try {
        if (!player.isPlaying() && armedNext.isPlaying()) { rotateToArmed(); return; }
      } catch (Exception ignored) {}
      handler.postDelayed(this, 2000);
    }
  };
  private int retryCount = 0;
  // Bumped on every release/start so a slow redirect lookup from an older start can never create a second player.
  private int startGen = 0;
  private final Runnable prepareTimeout = () -> { radioDetail = "prepare_timeout"; handleStreamFailure(); };
  // Live streams: a buffering stall longer than 10 s, or playback position frozen for 3 checks (12 s), restarts the stream.
  private final Runnable stallTimeout = () -> { radioDetail = "stall"; handleStreamFailure(); };
  private int lastPos = -1, frozenChecks = 0;
  private android.net.wifi.WifiManager.WifiLock wifiLock;
  private final Runnable progressWatchdog = new Runnable() {
    @Override public void run() {
      if (player == null || !isPlaying || !liveStream) return;
      try {
        int pos = player.getCurrentPosition();
        if (pos == lastPos) frozenChecks++; else { frozenChecks = 0; lastPos = pos; }
      } catch (Exception ignored) {}
      if (frozenChecks >= 3) { frozenChecks = 0; lastPos = -1; handleStreamFailure(); return; }
      handler.postDelayed(this, 4000);
    }
  };

  private void holdWifi() {
    try {
      if (wifiLock == null) {
        android.net.wifi.WifiManager wm = (android.net.wifi.WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        if (wm != null) wifiLock = wm.createWifiLock(android.net.wifi.WifiManager.WIFI_MODE_FULL_HIGH_PERF, "rafeeq:radio");
      }
      if (wifiLock != null && !wifiLock.isHeld()) wifiLock.acquire();
    } catch (Exception ignored) {}
  }

  private void dropWifi() {
    try { if (wifiLock != null && wifiLock.isHeld()) wifiLock.release(); } catch (Exception ignored) {}
  }

  private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
    if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
      pausedByFocusLoss = false;
      shutdownService();
    } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
      pausedByFocusLoss = isPlaying || preparing;
      pausePlayback();
    } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK && (player != null || exo != null)) {
      try { if (exo != null) exo.setVolume(0.25f); else player.setVolume(0.25f, 0.25f); } catch (Exception ignored) {}
    } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
      try { if (exo != null) exo.setVolume(1.0f); else if (player != null) player.setVolume(1.0f, 1.0f); } catch (Exception ignored) {}
      if (pausedByFocusLoss) {
        pausedByFocusLoss = false;
        // Only a call that ended hands the recitation back. A pause the person pressed, a locked screen and a screen
        // they left all clear this flag where they happen, so they are never a focus loss by the time we get here.
        if (PlaybackStart.mayComeBackAfterFocus(PlaybackStart.StreamKind.RECORDED, PlaybackStart.PauseCause.FOCUS_LOSS)) {
          resumePlayback(PlaybackStart.Origin.AUDIO_FOCUS);
        }
      }
    }
  };

  @Override
  public void onCreate() {
    super.onCreate();
    instance = this;
    resumePrefs = getSharedPreferences("rafeeq_playback_resume", MODE_PRIVATE);
    audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel ch = new NotificationChannel(CH_ID, "تشغيل الصوت والراديو", NotificationManager.IMPORTANCE_LOW);
      ch.setShowBadge(false);
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      if (nm != null) nm.createNotificationChannel(ch);
      NotificationChannel adhan = new NotificationChannel(CH_ADHAN, "الأذان", NotificationManager.IMPORTANCE_LOW);
      adhan.setShowBadge(false);
      adhan.setSound(null, null);
      if (nm != null) nm.createNotificationChannel(adhan);
    }
    mediaSession = new MediaSession(this, "RafeeqMediaSession");
    mediaSession.setCallback(new MediaSession.Callback() {
      @Override public void onPlay() { resumePlayback(PlaybackStart.Origin.MEDIA_SESSION); }
      @Override public void onPause() { pausedByFocusLoss = false; pausePlayback(); }
      @Override public void onStop() { handler.post(() -> { pausedByFocusLoss = false; if (isPlaying || preparing) pausePlayback(); }); }
      @Override public void onSkipToNext() { handler.post(() -> skipTo(1)); }
      @Override public void onSkipToPrevious() { handler.post(() -> skipTo(-1)); }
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
    if (intent == null) {
      // The system killed the app while it was playing and restarted the service with nothing attached. A recitation
      // that dies with the screen off is the case a listener in a car hits, so it is picked up where it stopped
      // instead of leaving the phone silent.
      return restoreResume() ? START_STICKY : START_NOT_STICKY;
    }
    String action = intent.getAction();
    if (ACT_ADHAN.equals(action)) {
      startAdhan(intent);
      return START_NOT_STICKY;
    }
    if (ACT_STOP.equals(action)) {
      shutdownService();
      return START_NOT_STICKY;
    }
    if (ACT_PAUSE_ONLY.equals(action)) {
      pausedByFocusLoss = false;
      if (isPlaying || preparing) pausePlayback();
      return START_STICKY;
    }
    if (ACT_PAUSE.equals(action)) {
      pausedByFocusLoss = false;
      if (isPlaying || preparing) pausePlayback();
      else resumePlayback(PlaybackStart.Origin.NOTIFICATION);
      return START_STICKY;
    }
    if (ACT_RESUME.equals(action)) {
      pausedByFocusLoss = false;
      resumePlayback(PlaybackStart.Origin.NOTIFICATION);
      return START_STICKY;
    }
    int skip = PlaybackSkip.deltaForAction(action, ACT_NEXT, ACT_PREV);
    if (skip != 0) { skipTo(skip); return START_STICKY; }
    if (ACT_QUEUE_APPEND.equals(action)) { appendQueue(intent); return START_STICKY; }
    if (ACT_PLAY.equals(action)) {
      String t = intent.getStringExtra("title");
      String a = intent.getStringExtra("artist");
      String u = intent.getStringExtra("url");
      if (t != null && !t.isEmpty()) curTitle = t;
      if (a != null && !a.isEmpty()) curArtist = a;
      retryCount = 0;
      radioDetail = "";
      pausedByFocusLoss = false;
      traceReset();
      trace("play");
      liveStream = intent.getBooleanExtra("live", false);
      String src = intent.getStringExtra("source");
      curSource = src == null ? "" : src;
      boolean hadRecitation = !queue.isEmpty();
      readQueue(intent);
      if (liveStream && hadRecitation) {
        // The radio takes the service over: the page must stop showing the recitation as playing, and the
        // recitation's queue goes with it. One service, one thing playing, and the page is told which.
        publishPlayback("stopped");
      }
      if (!queue.isEmpty()) {
        // A new recitation replaces whatever was playing inside the same service: the one notification is
        // updated in place instead of being removed and posted again, which is what used to make it blink
        // and leave a gap between one ayah and the next.
        queueIndex = Math.max(0, Math.min(queue.size() - 1, intent.getIntExtra("queueIndex", 0)));
        QueueItem item = queue.get(queueIndex);
        curUrl = item.url;
        if (!item.title.isEmpty()) curTitle = item.title;
        alternatives = new ArrayList<>(item.alts);
        publishRadio(liveStream ? "loading" : "idle");
        updateSessionState();
        showNotification();
        startUrl(curUrl);
      } else if (u != null && !u.isEmpty() && (!u.equals(curUrl) || player == null)) {
        curUrl = u;
        ArrayList<String> nextSources = intent.getStringArrayListExtra("alternatives");
        alternatives = nextSources == null ? new ArrayList<>() : nextSources;
        publishRadio(liveStream ? "loading" : "idle");
        showNotification();
        startUrl(curUrl);
      } else {
        resumePlayback(PlaybackStart.Origin.APP);
      }
      if (!liveStream) publishPlayback("playing");
      updateSessionState();
      showNotification();
      return START_STICKY;
    }
    return START_NOT_STICKY;
  }

  // A prayer's adhan: one recording, played through this service so it outlives the screen going off, with a
  // notification that carries a stop action and a lock-screen card. It is not a recitation: no queue, no resume,
  // and it is over when the recording ends.
  private void startAdhan(Intent intent) {
    String file = intent.getStringExtra("file");
    if (file == null || file.isEmpty()) { shutdownService(); return; }
    String label = intent.getStringExtra("label");
    String title = intent.getStringExtra("title");
    int seconds = intent.getIntExtra("seconds", 180);
    if (seconds <= 0 || seconds > 900) seconds = 180;
    // One adhan at a time: a second prayer arriving while the first still plays replaces it instead of
    // stacking two recordings over each other.
    stopPlayerKeepingFocus();
    queue.clear();
    queueIndex = 0;
    liveStream = false;
    alternatives = new ArrayList<>();
    adhanMode = true;
    adhanSound = intent.getStringExtra("sound") == null ? "" : intent.getStringExtra("sound");
    curUrl = file;
    curTitle = title != null && !title.isEmpty() ? title : (label != null && !label.isEmpty() ? "أذان " + label : "الأذان");
    curArtist = label != null && !label.isEmpty() ? "رفيق · أذان " + label : "رفيق · أذان";
    curSource = "adhan";
    retryCount = 0;
    pausedByFocusLoss = false;
    publishAdhan("playing");
    updateSessionState();
    showNotification();
    startUrl(file);
    handler.removeCallbacks(adhanCap);
    handler.postDelayed(adhanCap, (Math.min(seconds, 900) + 20L) * 1000L);
  }

  private void publishAdhan(String state) {
    try {
      sendBroadcast(new Intent(ACT_ADHAN_STATE).setPackage(getPackageName())
        .putExtra("state", state)
        .putExtra("sound", adhanSound == null ? "" : adhanSound));
    } catch (Exception ignored) {}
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
      boolean granted = audioManager.requestAudioFocus(focusRequest) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
      if (granted) focusSession.granted();
      return granted;
    }
    boolean granted = audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
    if (granted) focusSession.granted();
    return granted;
  }

  private void abandonFocus() {
    focusSession.released();
    if (audioManager == null) return;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
      audioManager.abandonAudioFocusRequest(focusRequest);
    } else {
      audioManager.abandonAudioFocus(focusListener);
    }
  }

  private void startUrl(String url) {
    // The player is torn down without giving the focus up: whether focus is needed is the session's call, so a track
    // change, a retry, a resume and a play request all take the same path and none of them can pass the wrong flag.
    stopPlayerKeepingFocus();
    if (focusSession.begin() == AudioFocusSession.Plan.REQUEST && !requestFocus()) {
      // Focus was not held, so nothing of ours was audible: this is a start that cannot play.
      publishRadio(liveStream ? "failed" : "idle");
      shutdownService();
      return;
    }
    try {
      final String targetUrl = url;
      final int gen = ++startGen;
      // A recitation is a plain mp3 that MediaPlayer follows redirects for on its own, so it starts straight away:
      // the extra round trip here would only add a gap between one ayah and the next.
      if (!liveStream) {
        handler.post(() -> { if (gen == startGen) startResolvedUrl(targetUrl); });
        return;
      }
      new Thread(() -> {
        String resolved = targetUrl;
        try {
          String current = targetUrl;
          for (int hop = 0; hop < 4; hop++) {
            HttpURLConnection conn = (HttpURLConnection) new URL(current).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(3000);
            conn.setReadTimeout(3000);
            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) Rafeeq/2.8");
            int code = conn.getResponseCode();
            String loc = conn.getHeaderField("Location");
            conn.disconnect();
            if (code >= 300 && code < 400 && loc != null && !loc.isEmpty()) {
              current = loc.startsWith("http") ? loc : new URL(new URL(current), loc).toString();
              // The station redirects to a plain http address that the same host also serves over https. Use https and stop here (a further request would only open the stream and throw the connection away). The web player plays this https address, while the cleartext one failed on the device.
              URL next = new URL(current);
              if (next.getHost().toLowerCase().endsWith("radiojar.com")) {
                if ("http".equals(next.getProtocol())) current = "https" + current.substring(4);
                break;
              }
            } else {
              break;
            }
          }
          resolved = current;
          trace("resolved:" + (resolved.startsWith("https") ? "https" : "http"));
        } catch (Exception e) { radioDetail = "resolve:" + e.getClass().getSimpleName(); }
        final String finalUrl = resolved;
        handler.post(() -> {
          if (gen != startGen) return;
          if (liveStream && !exoDisabled && startExo(finalUrl)) return;
          startResolvedUrl(finalUrl);
        });
      }).start();
      return;
    } catch (Exception ignored) {
      handleStreamFailure();
    }
  }

  private void startResolvedUrl(String url) {
    try {
      if (player != null) {
        try { player.release(); } catch (Exception ignored) {}
        player = null;
      }
      player = new MediaPlayer();
      player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
      player.setAudioAttributes(new AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .build());
      Map<String, String> headers = new HashMap<>();
      headers.put("User-Agent", "Mozilla/5.0 (Linux; Android 14) Rafeeq/2.8");
      if (adhanMode) {
        // A recording on this device: raw:<name> is a resource bundled in the app, anything else is an absolute
        // path in the app's private storage. Neither is an HTTP request, so the header path does not apply.
        String src = url != null && url.startsWith("raw:")
          ? "android.resource://" + getPackageName() + "/raw/" + url.substring(4)
          : (url != null && url.contains("://") ? url : "file://" + url);
        player.setDataSource(getApplicationContext(), Uri.parse(src));
      } else {
        player.setDataSource(getApplicationContext(), Uri.parse(url), headers);
      }
      preparing = true;
      updateSessionState();
      showNotification();
      player.setOnPreparedListener(mp -> {
        if (mp != player) return;
        trace("mp_prepared");
        handler.removeCallbacks(prepareTimeout);
        preparing = false;
        retryCount = 0; // a stream that played counts as healthy: later drops get a fresh set of retries
        // A recitation the system interrupted resumes at the second it stopped, not at the start of the ayah.
        if (pendingSeekMs > 0) {
          try { mp.seekTo(pendingSeekMs); } catch (Exception e) { trace("seek:" + e.getClass().getSimpleName()); }
          pendingSeekMs = 0;
        }
        try { mp.start(); } catch (IllegalStateException error) { handleStreamFailure(); return; }
        isPlaying = true;
        if (liveStream) { holdWifi(); lastPos = -1; frozenChecks = 0; handler.removeCallbacks(progressWatchdog); handler.postDelayed(progressWatchdog, 4000); }
        updateSessionState();
        showNotification();
        if (adhanMode) {
          publishAdhan("playing");
        } else {
          persistResume();
          handler.removeCallbacks(resumeTick);
          handler.postDelayed(resumeTick, 10000);
          if (!liveStream) {
            publishPlayback("playing");
            armNext();
            handler.removeCallbacks(armedWatchdog);
            handler.postDelayed(armedWatchdog, 2500);
          }
        }
      });
      player.setOnErrorListener((mp, what, extra) -> {
        if (mp == player) { radioDetail = "mp_error:" + what + "/" + extra; trace("mp_err:" + what + "/" + extra); handleStreamFailure(); }
        return true;
      });
      player.setOnInfoListener((mp, what, extra) -> {
        if (mp != player) return false;
        if (what == MediaPlayer.MEDIA_INFO_BUFFERING_START && liveStream) handler.postDelayed(stallTimeout, 10000);
        else if (what == MediaPlayer.MEDIA_INFO_BUFFERING_END) handler.removeCallbacks(stallTimeout);
        return false;
      });
      player.setOnCompletionListener(mp -> {
        if (mp != player) return;
        if (liveStream) { handleStreamFailure(); return; }
        // The prepared successor is what the platform started: take it over instead of starting a new player.
        if (rotateToArmed()) return;
        // No successor was ready: start the next track the plain way. The queue advances here, in the service, so
        // the next ayah or surah starts with the screen off and no page running.
        if (queueIndex + 1 < queue.size()) { playQueueItem(queueIndex + 1); return; }
        // Nothing left: tell the page, then take the notification down with the service.
        if (!adhanMode) {
          try { sendBroadcast(new Intent(ACT_TRACK_ENDED).setPackage(getPackageName())); } catch (Exception ignored) {}
        }
        shutdownService();
      });
      trace("mp_start");
      player.prepareAsync();
      handler.postDelayed(prepareTimeout, 12000);
    } catch (Exception ignored) {
      handleStreamFailure();
    }
  }

  @android.annotation.SuppressLint("UnsafeOptInUsageError")
  private boolean startExo(String url) {
    try {
      if (player != null) {
        try { player.release(); } catch (Exception ignored) {}
        player = null;
      }
      releaseExoOnly();
      androidx.media3.exoplayer.DefaultLoadControl lc = new androidx.media3.exoplayer.DefaultLoadControl.Builder()
        .setBufferDurationsMs(2500, 20000, 800, 2500).build();
      androidx.media3.datasource.DefaultHttpDataSource.Factory ds = new androidx.media3.datasource.DefaultHttpDataSource.Factory()
        .setUserAgent("Mozilla/5.0 (Linux; Android 14) Rafeeq/2.8")
        .setAllowCrossProtocolRedirects(true)
        .setConnectTimeoutMs(5000)
        .setReadTimeoutMs(8000);
      final androidx.media3.exoplayer.ExoPlayer p = new androidx.media3.exoplayer.ExoPlayer.Builder(getApplicationContext())
        .setLoadControl(lc).build();
      p.setAudioAttributes(new androidx.media3.common.AudioAttributes.Builder()
        .setContentType(androidx.media3.common.C.AUDIO_CONTENT_TYPE_MUSIC)
        .setUsage(androidx.media3.common.C.USAGE_MEDIA).build(), false);
      p.setWakeMode(androidx.media3.common.C.WAKE_MODE_NETWORK);
      p.setMediaSource(new androidx.media3.exoplayer.source.ProgressiveMediaSource.Factory(ds)
        .createMediaSource(androidx.media3.common.MediaItem.fromUri(url)));
      p.addListener(new androidx.media3.common.Player.Listener() {
        @Override public void onPlaybackStateChanged(int state) {
          if (p != exo) return;
          if (state == androidx.media3.common.Player.STATE_READY) {
            handler.removeCallbacks(stallTimeout);
            if (!exoStarted) {
              trace("exo_ready");
              exoStarted = true;
              handler.removeCallbacks(exoStartTimeout);
              preparing = false;
              retryCount = 0;
              isPlaying = true;
              holdWifi();
              updateSessionState();
              showNotification();
            }
          } else if (state == androidx.media3.common.Player.STATE_BUFFERING && exoStarted) {
            handler.postDelayed(stallTimeout, 10000);
          } else if (state == androidx.media3.common.Player.STATE_ENDED) {
            handleStreamFailure();
          }
        }
        @Override public void onPlayerError(androidx.media3.common.PlaybackException error) {
          if (p != exo) return;
          radioDetail = "exo:" + error.getErrorCodeName();
          Throwable cz = error.getCause();
          trace("exo_err:" + error.getErrorCodeName() + (cz != null ? ":" + cz.getClass().getSimpleName() + ":" + String.valueOf(cz.getMessage()).replaceAll("[^A-Za-z0-9 ._/:-]", "").trim() : ""));
          if (!exoStarted) exoFallback(exoUrl); else handleStreamFailure();
        }
      });
      exo = p;
      exoUrl = url;
      exoStarted = false;
      preparing = true;
      updateSessionState();
      showNotification();
      trace("exo_start");
      p.setPlayWhenReady(true);
      p.prepare();
      handler.postDelayed(exoStartTimeout, 7000);
      return true;
    } catch (Throwable t) {
      radioDetail = "exo_init:" + t.getClass().getSimpleName();
      releaseExoOnly();
      exoDisabled = true;
      return false;
    }
  }

  private void exoFallback(String url) {
    exoDisabled = true;
    handler.removeCallbacks(exoStartTimeout);
    releaseExoOnly();
    startUrl(url);
  }

  private void releaseExoOnly() {
    final androidx.media3.exoplayer.ExoPlayer old = exo;
    exo = null;
    exoStarted = false;
    if (old != null) { try { old.release(); } catch (Throwable ignored) {} }
  }

  private void handleStreamFailure() {
    // A queue entry that cannot be played is not the end of the recitation: the next entry takes over. Retrying
    // the same URL is for the live stream only, where there is no next entry to move to.
    boolean fromQueue = !liveStream && !queue.isEmpty();
    stopPlayer();
    if (!alternatives.isEmpty()) {
      curUrl = alternatives.remove(0);
    } else if (fromQueue) {
      if (queueIndex + 1 < queue.size()) { playQueueItem(queueIndex + 1); return; }
      // Nothing left after this entry: end it the way the end of the queue ends, so no notification is left
      // behind an idle service.
      try { sendBroadcast(new Intent(ACT_TRACK_ENDED).setPackage(getPackageName())); } catch (Exception ignored) {}
      shutdownService();
      return;
    } else if (retryCount++ >= (liveStream ? 8 : 2)) {
      if (liveStream) publishRadio("failed");
      shutdownService();
      return;
    }
    preparing = true;
    updateSessionState();
    showNotification();
    handler.postDelayed(() -> startUrl(curUrl), liveStream ? 2000L * Math.min(Math.max(retryCount, 1), 5) : 2000L);
  }

  private ArrayList<QueueItem> readQueueItems(Intent intent) {
    ArrayList<QueueItem> items = new ArrayList<>();
    try {
      java.io.Serializable raw = intent.getSerializableExtra("queue");
      if (raw instanceof ArrayList) {
        for (Object entry : (ArrayList<?>) raw) if (entry instanceof QueueItem) items.add((QueueItem) entry);
      }
    } catch (Exception ignored) {}
    return items;
  }

  private void readQueue(Intent intent) {
    queue = readQueueItems(intent);
    queueIndex = 0;
  }

  private void appendQueue(Intent intent) {
    // Nothing to extend while the radio is on: a live stream has no queue.
    if (queue.isEmpty()) return;
    ArrayList<QueueItem> incoming = readQueueItems(intent);
    java.util.List<String> have = new java.util.ArrayList<>();
    for (QueueItem item : queue) have.add(item.url);
    java.util.List<String> urls = new java.util.ArrayList<>();
    for (QueueItem item : incoming) urls.add(item.url);
    // A page the queue already holds is not added again: two overlapping top-ups, or a page re-sent after the app
    // was reopened, used to append the same ayahs twice and the recitation repeated them.
    for (int at : PlaybackQueue.indexesToAppend(have, urls)) queue.add(incoming.get(at));
    // An entry that arrives after the queue looked finished is what the armed successor should now be.
    armNext();
  }

  private void playQueueItem(int index) {
    if (index < 0 || index >= queue.size()) return;
    queueIndex = index;
    QueueItem item = queue.get(index);
    curUrl = item.url;
    if (!item.title.isEmpty()) curTitle = item.title;
    alternatives = new ArrayList<>(item.alts);
    retryCount = 0;
    pausedByFocusLoss = false;
    preparing = true;
    updateSessionState();
    showNotification();
    startUrl(curUrl);
  }

  private void armNext() {
    if (liveStream || player == null || armedNext != null) return;
    final int nextIndex = queueIndex + 1;
    if (nextIndex >= queue.size()) return;
    final MediaPlayer current = player;
    final int gen = startGen;
    MediaPlayer next = null;
    try {
      next = new MediaPlayer();
      next.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
      next.setAudioAttributes(new AudioAttributes.Builder()
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .build());
      Map<String, String> headers = new HashMap<>();
      headers.put("User-Agent", "Mozilla/5.0 (Linux; Android 14) Rafeeq/2.8");
      next.setDataSource(getApplicationContext(), Uri.parse(queue.get(nextIndex).url), headers);
      final MediaPlayer armed = next;
      armedNext = armed;
      armedIndex = nextIndex;
      armed.setOnPreparedListener(mp -> {
        if (mp != armedNext || player != current || gen != startGen) return;
        try {
          current.setNextMediaPlayer(mp);
        } catch (Exception e) {
          // The platform refused the hand-over. Drop it; the completion path starts the track instead.
          if (armedNext == mp) { armedNext = null; armedIndex = -1; }
          try { mp.release(); } catch (Exception ignored) {}
        }
      });
      armed.setOnErrorListener((mp, what, extra) -> {
        if (mp == armedNext) { armedNext = null; armedIndex = -1; }
        try { mp.release(); } catch (Exception ignored) {}
        return true;
      });
      armed.prepareAsync();
    } catch (Exception e) {
      if (next != null) { try { next.release(); } catch (Exception ignored) {} }
      armedNext = null;
      armedIndex = -1;
    }
  }

  private boolean rotateToArmed() {
    if (armedNext == null || armedIndex != queueIndex + 1 || armedIndex >= queue.size()) return false;
    final MediaPlayer old = player;
    final MediaPlayer next = armedNext;
    armedNext = null;
    armedIndex = -1;
    player = next;
    queueIndex++;
    QueueItem item = queue.get(queueIndex);
    curUrl = item.url;
    if (!item.title.isEmpty()) curTitle = item.title;
    alternatives = new ArrayList<>(item.alts);
    preparing = false;
    isPlaying = true;
    updateSessionState();
    showNotification();
    publishPlayback("playing");
    persistResume();
    // Released just after the hand-over, or on the next teardown if that comes first: releasing the outgoing player
    // inside the completion callback can cut the first moment of the incoming one on some devices.
    retiring.retire(old, 600);
    // The platform starts the successor at the end of the current track. If it did not, start it here so the
    // recitation never falls silent waiting for a hand-over that failed.
    handler.postDelayed(() -> {
      try { if (player == next && !next.isPlaying()) next.start(); } catch (Exception ignored) {}
    }, 250);
    armNext();
    return true;
  }

  private void releaseArmedNext() {
    final MediaPlayer armed = armedNext;
    armedNext = null;
    armedIndex = -1;
    if (armed != null) { try { armed.release(); } catch (Exception ignored) {} }
  }

  private void skipTo(int delta) {
    // Where a skip lands is decided in PlaybackSkip, which has no Android types so a test can run it: the ends of
    // the queue and the live stream are behaviour, not a source line to match.
    int next = PlaybackSkip.resolve(delta, queueIndex, queue.size(), liveStream);
    if (next < 0) return;
    playQueueItem(next);
  }

  private void pausePlayback() {
    handler.removeCallbacksAndMessages(null);
    // A paused live stream keeps a dead socket and comes back stalled, so live radio is released and restarted fresh on resume.
    if (preparing || liveStream) {
      releasePlayer();
      if (!pausedByFocusLoss) abandonFocus();
    } else if (player != null) {
      try { player.pause(); } catch (Exception ignored) {}
    }
    dropWifi();
    isPlaying = false;
    if (!liveStream) publishPlayback("paused");
    updateSessionState();
    showNotification();
    // Nothing is audible now, so nothing should come back if the system takes the process.
    persistResume();
  }

  // origin says who asked for sound to start. The rule itself lives in PlaybackStart, which carries no Android types
  // so the build can compile and run it: only a press in the app or on its notification starts anything. A car, a
  // headset, the media card, audio focus coming back and a service the system restarted are all the phone asking, and
  // each of them has played the Quran with nobody in the room asking for it.
  private void resumePlayback(PlaybackStart.Origin origin) {
    if (preparing || exo != null) return;
    // Nothing is loaded, so nothing may be resumed. A play request that does not come from the app — a media button,
    // a headset, a car, the system's media card, audio focus coming back — must never invent a recitation out of the
    // URL this service still remembers from earlier in the session. Only a queue the page handed over, or a
    // recitation the system restored after killing the app, can be picked up here.
    boolean somethingLoaded = !queue.isEmpty() || (curUrl != null && !curUrl.isEmpty());
    // Named states rather than two booleans: two same-typed arguments side by side compile when they are swapped, and
    // a swapped pair here means a live stream starting by itself and a recitation refusing to come back.
    PlaybackStart.StreamKind kind = liveStream ? PlaybackStart.StreamKind.LIVE : PlaybackStart.StreamKind.RECORDED;
    PlaybackStart.LoadedState loaded = somethingLoaded ? PlaybackStart.LoadedState.LOADED : PlaybackStart.LoadedState.NOTHING_LOADED;
    if (!PlaybackStart.mayResume(kind, loaded, origin)) return;
    if (player != null) {
      if (requestFocus()) {
        try { player.start(); isPlaying = true; if (liveStream) { holdWifi(); lastPos = -1; frozenChecks = 0; handler.postDelayed(progressWatchdog, 4000); } } catch (Exception ignored) {}
      }
    } else if (curUrl != null && !curUrl.isEmpty()) {
      startUrl(curUrl);
    }
    if (!liveStream && isPlaying) {
      publishPlayback("playing");
      if (armedNext != null) { handler.removeCallbacks(armedWatchdog); handler.postDelayed(armedWatchdog, 2500); }
    }
    updateSessionState();
    showNotification();
    persistResume();
    handler.removeCallbacks(resumeTick);
    if (isPlaying) handler.postDelayed(resumeTick, 10000);
  }

  private void stopPlayer() {
    releasePlayer();
    abandonFocus();
  }

  // Tearing a track down inside one listening session: the focus stays ours, so the next track starts without a
  // window in which another app can take it.
  private void stopPlayerKeepingFocus() {
    releasePlayer();
  }

  private void releasePlayer() {
    startGen++;
    preparing = false;
    isPlaying = false;
    handler.removeCallbacksAndMessages(null);
    dropWifi();
    releaseExoOnly();
    releaseArmedNext();
    // Whatever the hand-over left waiting for its 600 ms is released here, so a pause or a stop inside that window
    // cannot leave a player behind.
    retiring.flush();
    if (player != null) {
      try { if (player.isPlaying()) player.stop(); } catch (Exception ignored) {}
      try { player.release(); } catch (Exception ignored) {}
      player = null;
    }
  }

  // The recitation is written down while it plays and cleared the moment it stops being audible, so what comes back
  // after the system kills the app is a recitation that was actually playing, never a stale one.
  private void persistResume() {
    if (resumePrefs == null) return;
    try {
      if (liveStream || queue.isEmpty() || !isPlaying || player == null) { clearResume(); return; }
      PlaybackResume.State state = new PlaybackResume.State();
      state.index = queueIndex;
      state.positionMs = player.getCurrentPosition();
      state.title = curTitle;
      state.artist = curArtist;
      state.source = curSource;
      for (QueueItem item : queue) state.queue.add(new PlaybackResume.Entry(item.url, item.title, item.meta, item.alts));
      resumePrefs.edit().putString(RESUME_KEY, PlaybackResume.encode(state)).apply();
    } catch (Exception e) {
      trace("resume_write:" + e.getClass().getSimpleName());
    }
  }

  private void clearResume() {
    if (resumePrefs == null) return;
    try { resumePrefs.edit().remove(RESUME_KEY).apply(); } catch (Exception e) { trace("resume_clear:" + e.getClass().getSimpleName()); }
  }

  // Position moves while it plays and nothing else writes it down, so it is saved on a slow tick as well as on every
  // state change: a recitation killed mid-ayah comes back inside ten seconds of where it was.
  private final Runnable resumeTick = new Runnable() {
    @Override public void run() {
      if (!isPlaying) return;
      persistResume();
      handler.postDelayed(this, 10000);
    }
  };

  // Picks the recitation back up after the system killed the app. False when there was nothing worth resuming, and
  // then the service is not sticky and simply goes away.
  private boolean restoreResume() {
    if (resumePrefs == null) return false;
    PlaybackResume.State state;
    try { state = PlaybackResume.decode(resumePrefs.getString(RESUME_KEY, "")); }
    catch (Exception e) { trace("resume_read:" + e.getClass().getSimpleName()); return false; }
    if (!PlaybackResume.shouldResume(state)) return false;
    ArrayList<QueueItem> restored = new ArrayList<>();
    for (PlaybackResume.Entry entry : state.queue) restored.add(new QueueItem(entry.url, entry.title, entry.alts, entry.meta));
    queue = restored;
    queueIndex = state.index;
    QueueItem item = queue.get(queueIndex);
    curUrl = item.url;
    curTitle = state.title.isEmpty() ? item.title : state.title;
    if (!state.artist.isEmpty()) curArtist = state.artist;
    curSource = state.source;
    alternatives = new ArrayList<>(item.alts);
    liveStream = false;
    pausedByFocusLoss = false;
    retryCount = 0;
    // Nothing starts here. The system restarting the service is the phone asking, not a person: a recitation that
    // comes back by itself is the same complaint as a radio that does, and the person who left the room is not there
    // to stop it. The queue is restored so the notification and the page say what was playing, and one press picks it
    // up where it stopped.
    pendingSeekMs = state.positionMs;
    trace("resume_restore:" + queueIndex + "/" + queue.size());
    publishRadio("idle");
    publishPlayback("paused");
    updateSessionState();
    showNotification();
    return true;
  }

  private void shutdownService() {
    clearResume();
    boolean wasAdhan = adhanMode;
    adhanMode = false;
    handler.removeCallbacks(adhanCap);
    stopPlayer();
    // The page stops showing the recitation as playing, whatever stopped it.
    if (wasAdhan) publishAdhan("stopped"); else publishPlayback("stopped");
    if (!"failed".equals(radioStatus)) publishRadio("idle");
    if (mediaSession != null) {
      try { mediaSession.setActive(false); } catch (Exception ignored) {}
    }
    stopForeground(true);
    stopSelf();
  }

  private String currentMeta() {
    if (queue.isEmpty() || queueIndex < 0 || queueIndex >= queue.size()) return "";
    QueueItem item = queue.get(queueIndex);
    return item == null || item.meta == null ? "" : item.meta;
  }

  private void publishPlayback(String state) {
    try {
      // The page mirrors this: the title it shows, the ayah it highlights and which queue entry is playing.
      sendBroadcast(new Intent(ACT_PLAYBACK_STATE).setPackage(getPackageName())
        .putExtra("state", state)
        .putExtra("title", curTitle)
        .putExtra("url", curUrl)
        .putExtra("index", queue.isEmpty() ? -1 : queueIndex)
        .putExtra("source", curSource == null ? "" : curSource)
        .putExtra("meta", currentMeta()));
    } catch (Exception ignored) {}
  }

  // What the page reads when it comes back: whether this service is playing, what, which queue entry, and how long
  // the queue is. Only the service knows, because it is what keeps playing while the page is not running.
  public void fillPlaybackSnapshot(org.json.JSONObject out) {
    if (out == null) return;
    // The shape is built in PlaybackSnapshot, which has no Android types and is therefore run by a test. This method
    // only copies it into the bridge object.
    try {
      java.util.List<PlaybackSnapshot.Entry> items = new java.util.ArrayList<>();
      for (QueueItem item : queue) items.add(new PlaybackSnapshot.Entry(item.url, item.title, item.meta));
      String state = PlaybackSnapshot.state(isPlaying && !adhanMode, preparing, player != null, curUrl);
      java.util.Map<String, Object> snapshot = PlaybackSnapshot.build(state, curTitle, curUrl, queueIndex, items, curSource);
      for (java.util.Map.Entry<String, Object> field : snapshot.entrySet()) {
        Object value = field.getValue();
        if (value instanceof java.util.List) {
          org.json.JSONArray rows = new org.json.JSONArray();
          for (Object row : (java.util.List<?>) value) {
            if (!(row instanceof java.util.Map)) continue;
            org.json.JSONObject entry = new org.json.JSONObject();
            for (java.util.Map.Entry<?, ?> pair : ((java.util.Map<?, ?>) row).entrySet()) {
              entry.put(String.valueOf(pair.getKey()), pair.getValue());
            }
            rows.put(entry);
          }
          out.put(field.getKey(), rows);
        } else {
          out.put(field.getKey(), value);
        }
      }
      snapshotError = "";
    } catch (Exception e) {
      // A snapshot that fails half way used to come back partial and silent, and the page simply sat there. Name it,
      // in the log and in the snapshot, so a device report can point at the cause.
      snapshotError = e.getClass().getSimpleName() + ":" + e.getMessage();
      android.util.Log.e("RafeeqAudio", "playback snapshot failed: " + snapshotError, e);
      try { out.put("snapshotError", snapshotError); } catch (Exception ignored) {}
    }
  }

  private void publishRadio(String status) {
    if (status.equals(radioStatus)) return;
    radioStatus = status;
    sendBroadcast(new Intent(ACT_RADIO_STATE).setPackage(getPackageName()).putExtra("state", status));
    // Manifest receivers no longer get implicit broadcasts, so the home-screen radio widget is addressed directly.
    try { sendBroadcast(new Intent(ACT_RADIO_STATE).setComponent(new android.content.ComponentName(getPackageName(), RadioWidgetProvider.class.getName())).putExtra("state", status)); } catch (Exception ignored) {}
  }

  private void updateSessionState() {
    if (adhanMode) {
      // The lock screen offers one thing during an adhan: stop. There is nothing to pause, resume or skip to.
      if (mediaSession != null) {
        mediaSession.setMetadata(new MediaMetadata.Builder()
          .putString(MediaMetadata.METADATA_KEY_TITLE, curTitle)
          .putString(MediaMetadata.METADATA_KEY_ARTIST, curArtist)
          .build());
        int adhanState = isPlaying ? PlaybackState.STATE_PLAYING : preparing ? PlaybackState.STATE_BUFFERING : PlaybackState.STATE_STOPPED;
        mediaSession.setPlaybackState(new PlaybackState.Builder()
          .setActions(PlaybackState.ACTION_STOP)
          .setState(adhanState, PlaybackState.PLAYBACK_POSITION_UNKNOWN, isPlaying ? 1.0f : 0.0f)
          .build());
      }
      return;
    }
    if (liveStream && !"failed".equals(radioStatus)) {
      publishRadio(isPlaying ? "playing" : preparing ? "loading" : "paused");
    }

    if (mediaSession == null) return;
    mediaSession.setMetadata(new MediaMetadata.Builder()
      .putString(MediaMetadata.METADATA_KEY_TITLE, curTitle)
      .putString(MediaMetadata.METADATA_KEY_ARTIST, curArtist)
      .build());
    // A recitation now really pauses and resumes (the player is kept) and moves through its queue, so the
    // lock screen offers the same four controls as the app: previous, play/pause, next, stop.
    long actions = liveStream
      ? (PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP)
      : (PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
        | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP);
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
    Intent nextIntent = new Intent(this, RafeeqAudioService.class).setAction(ACT_NEXT);
    PendingIntent nextPi = PendingIntent.getService(this, 3, nextIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    Intent prevIntent = new Intent(this, RafeeqAudioService.class).setAction(ACT_PREV);
    PendingIntent prevPi = PendingIntent.getService(this, 4, prevIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);


    Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
      ? new Notification.Builder(this, adhanMode ? CH_ADHAN : CH_ID)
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
      .setVisibility(Notification.VISIBILITY_PUBLIC);
    // The same controls the lock screen offers, so the shade never gives less than the app: a recitation gets
    // previous / play-pause / next plus a stop that ends it, live radio keeps pause-play and stop. There is one
    // notification, owned by this service, and every state change updates it in place.
    boolean running = isPlaying || preparing;
    if (adhanMode) {
      // The adhan's card says what it is and offers the one control that matters.
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إيقاف الأذان", stopPi).build());
    } else if (liveStream) {
      b.addAction(new Notification.Action.Builder(running ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, running ? "إيقاف مؤقت" : "تشغيل", pausePi).build());
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إيقاف", stopPi).build());
    } else {
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, "السابق", prevPi).build());
      b.addAction(new Notification.Action.Builder(running ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, running ? "إيقاف مؤقت" : "تشغيل", pausePi).build());
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, "التالي", nextPi).build());
      b.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إيقاف", stopPi).build());
    }
    // Dismissing a paused notification stops the sound too, so no notification is ever left behind an idle service.
    b.setDeleteIntent(stopPi);
    if (art != null) b.setLargeIcon(art);
    if (mediaSession != null) {
      try { mediaSession.setSessionActivity(openPi); } catch (Exception ignored) {}
      if (adhanMode) {
        // One control fits in the collapsed card, and it is the one that matters: stop.
        b.setStyle(new Notification.MediaStyle().setMediaSession(mediaSession.getSessionToken())
          .setShowActionsInCompactView(new int[]{0}));
      } else {
        b.setStyle(new Notification.MediaStyle().setMediaSession(mediaSession.getSessionToken())
          .setShowActionsInCompactView(liveStream ? new int[]{0, 1} : new int[]{0, 1, 2}));
      }
    }
    Notification n = b.build();
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        // Android 14 requires a foreground service to run as a declared type, and this is where the service says
        // which of its manifest types it is running as. mediaPlayback has no runtime prerequisite of its own; the
        // permission it needs is FOREGROUND_SERVICE_MEDIA_PLAYBACK, which the generated manifest declares.
        startForeground(NOTIF_ID, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
      } else {
        startForeground(NOTIF_ID, n);
      }
    } catch (Exception e) {
      NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
      if (nm != null) nm.notify(NOTIF_ID, n);
    }
  }

  @Override
  public void onDestroy() {
    instance = null;
    // Written before the player goes, so a service the system tears down while it plays still comes back.
    persistResume();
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
  public void onTaskRemoved(Intent rootIntent) {
    // Swiping the app out of recents must not silence what is playing: from here the notification is the control,
    // and the service stops when it is told to (or when the queue runs out).
    super.onTaskRemoved(rootIntent);
  }

  @Override
  public IBinder onBind(Intent intent) { return null; }
}

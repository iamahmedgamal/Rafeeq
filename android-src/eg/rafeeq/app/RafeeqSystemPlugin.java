package eg.rafeeq.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.ContentValues;
import android.provider.MediaStore;
import java.io.OutputStream;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.Environment;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import android.Manifest;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Device facts the web layer cannot see (exact alarms, battery restrictions, blocked channels)
 * and direct links to the right Android settings screens. Used by the notification health card.
 */
@CapacitorPlugin(
  name = "RafeeqSystem",
  permissions = {
    @Permission(strings = { Manifest.permission.CAMERA }, alias = "camera")
  }
)
public class RafeeqSystemPlugin extends Plugin {

  /** Subscribes this install to the "updates" FCM topic (new-version notices). The web layer calls this only after push registration succeeded, so it always follows a granted notification permission. */
  @PluginMethod
  public void subscribeUpdatesTopic(final PluginCall call) {
    final JSObject r = new JSObject();
    try {
      com.google.firebase.messaging.FirebaseMessaging.getInstance().subscribeToTopic("updates")
        .addOnCompleteListener(task -> { try { r.put("ok", task.isSuccessful()); } catch (Exception e) { r.put("ok", false); } call.resolve(r); });
    } catch (Exception e) { r.put("ok", false); call.resolve(r); }
  }

  /** Play install referrer string (e.g. "ref=AB12CD") or "" when absent. Read once by the web layer, nothing else is read. */
  @PluginMethod
  public void getInstallReferrer(final PluginCall call) {
    final JSObject r = new JSObject();
    try {
      final InstallReferrerClient client = InstallReferrerClient.newBuilder(getContext()).build();
      client.startConnection(new InstallReferrerStateListener() {
        @Override public void onInstallReferrerSetupFinished(int code) {
          String v = "";
          try { if (code == InstallReferrerClient.InstallReferrerResponse.OK) v = client.getInstallReferrer().getInstallReferrer(); } catch (Exception e) { v = ""; }
          try { client.endConnection(); } catch (Exception e) { }
          r.put("referrer", v == null ? "" : v);
          call.resolve(r);
        }
        @Override public void onInstallReferrerServiceDisconnected() { }
      });
    } catch (Exception e) {
      r.put("referrer", "");
      call.resolve(r);
    }
  }

  @PluginMethod
  public void getInfo(PluginCall call) {
    Context ctx = getContext();
    JSObject r = new JSObject();
    r.put("sdk", Build.VERSION.SDK_INT);
    r.put("release", Build.VERSION.RELEASE);
    r.put("manufacturer", Build.MANUFACTURER);
    r.put("model", Build.MODEL);
    r.put("notificationsEnabled", NotificationManagerCompat.from(ctx).areNotificationsEnabled());
    boolean exact = true;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
      exact = am != null && am.canScheduleExactAlarms();
    }
    r.put("exactAlarms", exact);
    boolean unrestricted = true;
    PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
    if (pm != null) unrestricted = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
    r.put("batteryUnrestricted", unrestricted);
    JSArray blocked = new JSArray();
    int channels = 0;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null) {
        for (NotificationChannel ch : nm.getNotificationChannels()) {
          channels++;
          if (ch.getImportance() == NotificationManager.IMPORTANCE_NONE) blocked.put(ch.getId());
        }
      }
    }
    r.put("channelCount", channels);
    r.put("blockedChannels", blocked);
    call.resolve(r);
  }

  @PluginMethod
  public void openNotificationSettings(PluginCall call) {
    Context ctx = getContext();
    Intent i;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
      i.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
    } else {
      i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
    }
    start(call, i);
  }

  @PluginMethod
  public void openExactAlarmSettings(PluginCall call) {
    Context ctx = getContext();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      start(call, new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + ctx.getPackageName())));
    } else {
      call.resolve();
    }
  }

  @PluginMethod
  public void openAppSettings(PluginCall call) {
    start(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
  }

  /** Posts a notification right now, without AlarmManager, to separate "can show" from "can schedule". */
  @PluginMethod
  public void showNow(PluginCall call) {
    Context ctx = getContext();
    String channelId = "rafeeq_diagnostic_v1";
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
      if (nm != null && nm.getNotificationChannel(channelId) == null) {
        NotificationChannel ch = new NotificationChannel(channelId, "اختبار الإشعارات", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("إشعارات اختبار من شاشة حسابي");
        nm.createNotificationChannel(ch);
      }
    }
    NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, channelId)
      .setSmallIcon(R.drawable.ic_stat_rafeeq)
      .setColor(ContextCompat.getColor(ctx, R.color.rafeeq_notification))
      .setLargeIcon(android.graphics.BitmapFactory.decodeResource(ctx.getResources(), R.mipmap.ic_launcher))
      .setContentTitle(call.getString("title", "رفيق"))
      .setContentText(call.getString("body", "الإشعار الفوري وصل"))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true);
    try {
      NotificationManagerCompat.from(ctx).notify(9997, b.build());
      call.resolve();
    } catch (SecurityException e) {
      call.reject("permission_denied");
    }
  }


  @PluginMethod
  public void saveFile(PluginCall call) {
    try {
      String filename = call.getString("filename", "rafeeq-file.png").replaceAll("[^a-zA-Z0-9._-]", "_");
      String b64 = call.getString("base64", "");
      if (b64.isEmpty()) { call.reject("missing_data"); return; }
      byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
      String mime = call.getString("mimeType", "application/octet-stream");
      JSObject r = new JSObject();
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        ContentValues values = new ContentValues();
        values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
        values.put(MediaStore.Downloads.MIME_TYPE, mime);
        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Rafeeq");
        values.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri uri = getContext().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
        if (uri == null) throw new java.io.IOException("Cannot create download");
        try {
          try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
            if (out == null) throw new java.io.IOException("Cannot open download");
            out.write(bytes);
          }
          values.clear();
          values.put(MediaStore.Downloads.IS_PENDING, 0);
          getContext().getContentResolver().update(uri, values, null, null);
        } catch (Exception error) {
          getContext().getContentResolver().delete(uri, null, null);
          throw error;
        }
        r.put("path", uri.toString());
        r.put("location", "downloads");
      } else {
        // App-specific storage needs no broad legacy storage permission.
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS);
        if (dir == null) dir = getContext().getFilesDir();
        File out = new File(dir, filename);
        try (FileOutputStream fos = new FileOutputStream(out)) { fos.write(bytes); }
        r.put("path", out.getAbsolutePath());
        r.put("location", "app");
      }
      r.put("ok", true);
      call.resolve(r);
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }

  @PluginMethod
  public void shareFile(PluginCall call) {
    try {
      String filename = call.getString("filename", "rafeeq-file.png").replaceAll("[^a-zA-Z0-9._-]", "_");
      String b64 = call.getString("base64", "");
      String mime = call.getString("mimeType", "application/octet-stream");
      String title = call.getString("title", "مشاركة من تطبيق رفيق");
      if (b64.isEmpty()) { call.reject("missing_data"); return; }
      byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
      File cacheDir = new File(getContext().getCacheDir(), "share");
      if (!cacheDir.exists()) cacheDir.mkdirs();
      File out = new File(cacheDir, filename);
      try (FileOutputStream fos = new FileOutputStream(out)) { fos.write(bytes); }
      Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", out);
      Intent share = new Intent(Intent.ACTION_SEND);
      share.setType(mime);
      share.putExtra(Intent.EXTRA_STREAM, uri);
      share.putExtra(Intent.EXTRA_SUBJECT, title);
      share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
      Intent chooser = Intent.createChooser(share, title);
      chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(chooser);
      call.resolve();
    } catch (Exception e) {
      call.reject(e.getMessage());
    }
  }


  @PluginMethod
  public void ensureCameraPermission(PluginCall call) {
    if (getPermissionState("camera") == PermissionState.GRANTED) {
      JSObject r = new JSObject();
      r.put("granted", true);
      call.resolve(r);
      return;
    }
    requestPermissionForAlias("camera", call, "cameraPermissionCallback");
  }

  @PermissionCallback
  private void cameraPermissionCallback(PluginCall call) {
    JSObject r = new JSObject();
    r.put("granted", getPermissionState("camera") == PermissionState.GRANTED);
    call.resolve(r);
  }

  /**
   * Voice dictation for the expense box. Android's System WebView does not expose the web
   * SpeechRecognition API, so the APK asks the system recogniser instead and gets text back.
   * Only the transcript leaves this method: no audio is written to disk, kept in memory or sent
   * anywhere by the app. The Play flavour ships without RECORD_AUDIO and never shows the button,
   * so a call there resolves permission_denied.
   */
  @PluginMethod
  public void startVoiceRecognition(final PluginCall call) {
    final JSObject r = new JSObject();
    r.put("ok", false);
    r.put("text", "");
    if (getActivity() == null) { r.put("reason", "no_activity"); call.resolve(r); return; }
    if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      r.put("reason", "permission_denied"); call.resolve(r); return;
    }
    if (!android.speech.SpeechRecognizer.isRecognitionAvailable(getContext())) {
      r.put("reason", "unavailable"); call.resolve(r); return;
    }
    final String lang = call.getString("lang", "ar-EG");
    final boolean[] done = { false };
    final android.speech.SpeechRecognizer[] holder = new android.speech.SpeechRecognizer[1];
    getActivity().runOnUiThread(() -> {
      try {
        android.speech.SpeechRecognizer recognizer = android.speech.SpeechRecognizer.createSpeechRecognizer(getContext());
        holder[0] = recognizer;
        recognizer.setRecognitionListener(new android.speech.RecognitionListener() {
          @Override public void onResults(android.os.Bundle results) {
            java.util.ArrayList<String> list = results == null ? null : results.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);
            String text = (list != null && !list.isEmpty()) ? list.get(0) : "";
            settleVoice(call, r, holder, done, text != null && !text.isEmpty(), text, text != null && !text.isEmpty() ? null : "no_speech");
          }
          @Override public void onError(int error) { settleVoice(call, r, holder, done, false, "", "error_" + error); }
          @Override public void onReadyForSpeech(android.os.Bundle params) { }
          @Override public void onBeginningOfSpeech() { }
          @Override public void onRmsChanged(float rmsdB) { }
          @Override public void onBufferReceived(byte[] buffer) { }
          @Override public void onEndOfSpeech() { }
          @Override public void onPartialResults(android.os.Bundle partialResults) { }
          @Override public void onEvent(int eventType, android.os.Bundle params) { }
        });
        Intent intent = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        intent.putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        recognizer.startListening(intent);
      } catch (Exception e) {
        settleVoice(call, r, holder, done, false, "", "start_failed");
      }
    });
  }

  /** Resolves the voice call exactly once and releases the recogniser. */
  private void settleVoice(PluginCall call, JSObject r, android.speech.SpeechRecognizer[] holder, boolean[] done, boolean ok, String text, String reason) {
    if (done[0]) return;
    done[0] = true;
    try { if (holder[0] != null) holder[0].destroy(); } catch (Exception ignored) { }
    r.put("ok", ok);
    r.put("text", text == null ? "" : text);
    if (!ok && reason != null) r.put("reason", reason);
    call.resolve(r);
  }

  private void start(PluginCall call, Intent i) {
    try {
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(i);
      call.resolve();
    } catch (Exception e) {
      try {
        Intent f = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        f.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(f);
        call.resolve();
      } catch (Exception e2) {
        call.reject(e2.getMessage());
      }
    }
  }
}

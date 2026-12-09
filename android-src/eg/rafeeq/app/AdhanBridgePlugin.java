package eg.rafeeq.app;

import android.content.Context;
import android.content.Intent;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * The bridge the adhan picker and the prayer plan use: hand the plan to the alarm scheduler, play or stop a
 * recording now, and fetch a recording the first time it is chosen.
 *
 * The web layer never touches an alarm, a service or the filesystem itself; it says what should happen at
 * which time and this class is what makes it happen with the app closed.
 */
@CapacitorPlugin(name = "AdhanBridge")
public class AdhanBridgePlugin extends Plugin {

  /** The plan the app built (a JSON string), stored as-is and armed. Resolves with what was armed. */
  @PluginMethod
  public void setPlan(PluginCall call) {
    String plan = call.getString("plan", "");
    if (plan == null || plan.isEmpty()) {
      call.reject("plan is required");
      return;
    }
    AdhanScheduler.savePlan(getContext(), plan);
    int armed = AdhanScheduler.arm(getContext());
    JSObject out = new JSObject();
    out.put("armed", armed);
    putSummary(out, AdhanScheduler.planSummary(getContext()));
    call.resolve(out);
  }

  /** Re-arm from the stored plan. Called on app open and after the settings changed. */
  @PluginMethod
  public void arm(PluginCall call) {
    JSObject out = new JSObject();
    out.put("armed", AdhanScheduler.arm(getContext()));
    putSummary(out, AdhanScheduler.planSummary(getContext()));
    call.resolve(out);
  }

  /** Forget the plan and every alarm it armed. */
  @PluginMethod
  public void clear(PluginCall call) {
    AdhanScheduler.cancelAll(getContext());
    JSObject out = new JSObject();
    out.put("cleared", true);
    call.resolve(out);
  }

  /** What the native side currently holds, for the notification-health card and for a test. */
  @PluginMethod
  public void state(PluginCall call) {
    JSObject out = new JSObject();
    putSummary(out, AdhanScheduler.planSummary(getContext()));
    out.put("adhanPlaying", RafeeqAudioService.adhanPlaying());
    // What the web layer needs to decide whether an adhan may replace the ordinary notification.
    out.put("exact", AdhanScheduler.exactAllowed(getContext()));
    call.resolve(out);
  }

  /**
   * Play a recording now, through the same foreground service a scheduled adhan uses. The picker previews a
   * downloaded recording this way: a file in the app's private storage is not something the web layer can read.
   */
  @PluginMethod
  public void playAdhan(PluginCall call) {
    String file = call.getString("file", "");
    if (file == null || file.isEmpty()) {
      call.reject("file is required");
      return;
    }
    Intent i = new Intent(getContext(), RafeeqAudioService.class)
      .setAction(RafeeqAudioService.ACT_ADHAN)
      .putExtra("file", file)
      .putExtra("sound", call.getString("sound", ""))
      .putExtra("label", call.getString("label", ""))
      .putExtra("title", call.getString("title", "رفيق"))
      .putExtra("seconds", call.getInt("seconds", 180));
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
      else getContext().startService(i);
    } catch (Exception e) {
      call.reject("could not start the adhan: " + e.getMessage());
      return;
    }
    JSObject out = new JSObject();
    out.put("ok", true);
    call.resolve(out);
  }

  @PluginMethod
  public void stopAdhan(PluginCall call) {
    try {
      getContext().startService(new Intent(getContext(), RafeeqAudioService.class).setAction(RafeeqAudioService.ACT_STOP));
    } catch (Exception ignored) {}
    JSObject out = new JSObject();
    out.put("ok", true);
    call.resolve(out);
  }

  /** Whether a downloaded recording is already on the device. */
  @PluginMethod
  public void hasAdhan(PluginCall call) {
    String id = call.getString("id", "");
    File f = adhanFile(getContext(), id);
    JSObject out = new JSObject();
    out.put("present", f != null && f.isFile() && f.length() > 0);
    out.put("path", f != null && f.isFile() ? f.getAbsolutePath() : "");
    call.resolve(out);
  }

  /**
   * Fetch a recording the first time it is chosen. The bytes are written to a temporary file while the digest
   * is computed, and the file only becomes the recording when the digest matches what the catalogue says: a
   * truncated download or a page served in place of the audio never reaches the speaker.
   */
  @PluginMethod
  public void downloadAdhan(final PluginCall call) {
    final String id = call.getString("id", "");
    final String url = call.getString("url", "");
    final String sha256 = call.getString("sha256", "");
    if (id == null || id.isEmpty() || url == null || url.isEmpty()) {
      call.reject("id and url are required");
      return;
    }
    final Context ctx = getContext();
    new Thread(new Runnable() {
      @Override public void run() {
        JSObject out = new JSObject();
        File dir = new File(ctx.getFilesDir(), "adhan");
        if (!dir.isDirectory() && !dir.mkdirs()) { call.reject("could not create the adhan directory"); return; }
        File target = new File(dir, id + ".ogg");
        File temp = new File(dir, id + ".part");
        HttpURLConnection c = null;
        InputStream in = null;
        FileOutputStream fos = null;
        try {
          c = (HttpURLConnection) new URL(url).openConnection();
          c.setConnectTimeout(15000);
          c.setReadTimeout(30000);
          c.setInstanceFollowRedirects(true);
          if (c.getResponseCode() != 200) { call.reject("download failed: HTTP " + c.getResponseCode()); return; }
          MessageDigest digest = MessageDigest.getInstance("SHA-256");
          in = c.getInputStream();
          fos = new FileOutputStream(temp);
          byte[] buf = new byte[16384];
          int read;
          long total = 0;
          while ((read = in.read(buf)) > 0) {
            fos.write(buf, 0, read);
            digest.update(buf, 0, read);
            total += read;
          }
          fos.flush();
          fos.close();
          fos = null;
          StringBuilder hex = new StringBuilder();
          for (byte b : digest.digest()) hex.append(String.format("%02x", b));
          String got = hex.toString();
          if (sha256 != null && !sha256.isEmpty() && !sha256.equalsIgnoreCase(got)) {
            temp.delete();
            out.put("ok", false);
            out.put("error", "sha256_mismatch");
            out.put("expected", sha256);
            out.put("got", got);
            call.resolve(out);
            return;
          }
          if (!temp.renameTo(target)) { temp.delete(); call.reject("could not save the recording"); return; }
          out.put("ok", true);
          out.put("path", target.getAbsolutePath());
          out.put("bytes", total);
          out.put("sha256", got);
          call.resolve(out);
        } catch (Exception e) {
          temp.delete();
          call.reject("download failed: " + e.getMessage());
        } finally {
          try { if (fos != null) fos.close(); } catch (Exception ignored) {}
          try { if (in != null) in.close(); } catch (Exception ignored) {}
          if (c != null) c.disconnect();
        }
      }
    }, "rafeeq-adhan-download").start();
  }

  // The plan's own numbers, as plain values: what the page can act on without parsing a nested object.
  private static void putSummary(JSObject out, android.os.Bundle summary) {
    out.put("events", summary.getInt("events", 0));
    out.put("coveredUntil", summary.getLong("coveredUntil", 0L));
    out.put("nextAt", summary.getLong("nextAt", 0L));
    out.put("nextLabel", summary.getString("nextLabel", ""));
  }

  static File adhanFile(Context c, String id) {
    if (id == null || id.isEmpty()) return null;
    return new File(new File(c.getFilesDir(), "adhan"), id + ".ogg");
  }
}

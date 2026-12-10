package eg.rafeeq.app;

import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Byte ranges from the mushaf page archive, for the reader.
 *
 * The archive host sends no CORS header, so a WebView fetch of it is refused; this reads the same range on the
 * native side instead of turning CapacitorHttp on for every request in the app. It is deliberately not a general
 * HTTP client: one host, one path prefix, ranged GET only, a hard cap on how many bytes one call may return, no
 * redirects, no other verbs.
 */
@CapacitorPlugin(name = "PageRange")
public class PageRangePlugin extends Plugin {
  private static final String HOST = "files.quran.app";
  private static final String PATH_PREFIX = "/hafs/";
  private static final long MAX_SPAN = 2L * 1024L * 1024L;
  private final ExecutorService worker = Executors.newSingleThreadExecutor();

  /**
   * Reads a numeric option as a real number. The bridge hands numbers over as Integer, Long or
   * Double, and PluginCall.getLong only returns a value that is already a Long, so this reads the
   * raw value and takes it as a number whatever its concrete type. Anything that is not a number,
   * or that is fractional, stays null and is refused by the same BAD_RANGE check as before.
   */
  private static Long number(PluginCall call, String name) {
    Object value = call.getData().opt(name);
    if (!(value instanceof Number)) {
      return null;
    }
    Number n = (Number) value;
    if (n instanceof Double || n instanceof Float) {
      double d = n.doubleValue();
      if (Double.isNaN(d) || Double.isInfinite(d) || d != Math.rint(d)) {
        return null;
      }
    }
    return n.longValue();
  }

  @PluginMethod
  public void getRange(PluginCall call) {
    String raw = call.getString("url", "");
    Long start = number(call, "start");
    Long end = number(call, "end");
    Long suffix = number(call, "suffix");
    if (raw == null || raw.isEmpty()) { call.reject("BAD_URL"); return; }
    URL url;
    try {
      url = new URL(raw);
    } catch (Exception bad) {
      call.reject("BAD_URL");
      return;
    }
    if (!"https".equals(url.getProtocol()) || !HOST.equals(url.getHost())) { call.reject("HOST_NOT_ALLOWED"); return; }
    if (!url.getPath().startsWith(PATH_PREFIX)) { call.reject("PATH_NOT_ALLOWED"); return; }
    // Two shapes only: a suffix ("the last N bytes", how the archive's directory is read) or start..end.
    final boolean tail = suffix != null;
    if (tail) {
      if (suffix <= 0 || suffix > MAX_SPAN) { call.reject("BAD_RANGE"); return; }
    } else if (start == null || end == null || start < 0 || end < start || (end - start + 1) > MAX_SPAN) {
      call.reject("BAD_RANGE");
      return;
    }
    final URL target = url;
    final long from = tail ? 0 : start;
    final long to = tail ? 0 : end;
    try {
      worker.execute(() -> {
        HttpURLConnection conn = null;
        try {
          conn = (HttpURLConnection) target.openConnection();
          conn.setRequestMethod("GET");
          conn.setInstanceFollowRedirects(false);
          conn.setConnectTimeout(15000);
          conn.setReadTimeout(30000);
          conn.setRequestProperty("Range", tail ? ("bytes=-" + suffix) : ("bytes=" + from + "-" + to));
          conn.setRequestProperty("Accept-Encoding", "identity");
          int code = conn.getResponseCode();
          if (code != 206) {
            call.reject("HTTP_" + code);
            return;
          }
          String contentRange = conn.getHeaderField("Content-Range");
          if (contentRange == null || contentRange.isEmpty()) {
            call.reject("NO_CONTENT_RANGE");
            return;
          }
          ByteArrayOutputStream out = new ByteArrayOutputStream();
          try (InputStream in = conn.getInputStream()) {
            byte[] buffer = new byte[16384];
            long total = 0;
            int read;
            while ((read = in.read(buffer)) > 0) {
              total += read;
              if (total > MAX_SPAN) {
                call.reject("RANGE_TOO_LARGE");
                return;
              }
              out.write(buffer, 0, read);
            }
          }
          if (out.size() == 0) {
            call.reject("EMPTY");
            return;
          }
          JSObject result = new JSObject();
          result.put("base64", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
          result.put("contentRange", contentRange);
          result.put("status", code);
          result.put("bytes", out.size());
          call.resolve(result);
        } catch (Exception failure) {
          call.reject("NETWORK", String.valueOf(failure.getMessage()));
        } finally {
          if (conn != null) conn.disconnect();
        }
      });
    } catch (java.util.concurrent.RejectedExecutionException gone) {
      // The bridge tore the plugin down while this call was being dispatched; say so instead of
      // throwing on the bridge thread, which would take the whole app down.
      call.reject("PLUGIN_SHUTDOWN");
    }
  }

  @Override
  protected void handleOnDestroy() {
    worker.shutdownNow();
    super.handleOnDestroy();
  }
}

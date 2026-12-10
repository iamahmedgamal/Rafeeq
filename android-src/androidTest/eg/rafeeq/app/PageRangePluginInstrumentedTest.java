package eg.rafeeq.app;

import android.util.Log;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

/**
 * Drives the PageRange plugin through the real Capacitor bridge in a real app process:
 * window.Capacitor.Plugins.PageRange.getRange(...) from the app's own WebView.
 * Proves registration, a real ranged read from the archive host, and both refusals.
 */
@RunWith(AndroidJUnit4.class)
public class PageRangePluginInstrumentedTest {
  private static final String TAG = "QFA";
  private static final String DIR = "https://files.quran.app/hafs/madani/zips/images_1280.zip";

  private String eval(ActivityScenario<MainActivity> sc, String expr, long waitMs) throws Exception {
    final CountDownLatch latch = new CountDownLatch(1);
    final AtomicReference<String> out = new AtomicReference<>();
    final AtomicReference<WebView> wv = new AtomicReference<>();
    sc.onActivity(a -> wv.set(a.getBridge().getWebView()));
    assertNotNull("bridge has no WebView", wv.get());
    wv.get().post(() -> wv.get().evaluateJavascript(expr, v -> { out.set(v); latch.countDown(); }));
    assertTrue("evaluateJavascript timed out", latch.await(waitMs, TimeUnit.MILLISECONDS));
    return new JSONArray("[" + out.get() + "]").getString(0);
  }

  private JSONObject callOnce(ActivityScenario<MainActivity> sc, String args) throws Exception {
    // evaluateJavascript does not await a promise: start the call, park the outcome on window.__qfa,
    // then poll that global. Polling is what makes this the same call the reader makes.
    String kick = "(function(){window.__qfa={state:'pending'};"
      + "window.Capacitor.Plugins.PageRange.getRange(" + args + ")"
      + ".then(r=>{window.__qfa={state:'ok',bytes:r.bytes,status:r.status,cr:r.contentRange,b64:(r.base64||'').length}})"
      + ".catch(e=>{window.__qfa={state:'err',err:(e&&(e.message||e.code))||String(e)}});return 'started'})()";
    long t0 = System.currentTimeMillis();
    eval(sc, kick, 20000);
    String raw = null;
    for (int i = 0; i < 120; i++) {
      raw = eval(sc, "JSON.stringify(window.__qfa)", 20000);
      if (raw != null && !raw.contains("pending")) break;
      Thread.sleep(500);
    }
    long ms = System.currentTimeMillis() - t0;
    Log.i(TAG, "args=" + args + " ms=" + ms + " result=" + raw);
    JSONObject o = raw == null ? new JSONObject() : new JSONObject(raw);
    if (raw == null) o.put("state", "lost");
    o.put("ms", ms);
    return o;
  }

  /**
   * A call can land while the bridge is being torn down (the page reloads, the plugin's executor is
   * shut down). That is not an answer, so it is retried once the plugin is visible again, and the
   * test then fails on the last state instead of taking the app process down.
   */
  private JSONObject call(ActivityScenario<MainActivity> sc, String args) throws Exception {
    JSONObject last = null;
    for (int attempt = 1; attempt <= 3; attempt++) {
      last = callOnce(sc, args);
      String state = last.optString("state");
      String err = last.optString("err");
      boolean retryable = "lost".equals(state) || "pending".equals(state) || err.contains("PLUGIN_SHUTDOWN");
      Log.i(TAG, "attempt=" + attempt + " state=" + state + " err=" + err + " retryable=" + retryable);
      if (!retryable) {
        last.put("attempts", attempt);
        return last;
      }
      if (attempt < 3) {
        awaitPlugin(sc);
        Thread.sleep(1000);
      }
    }
    last.put("attempts", 3);
    fail("range call never reached a live plugin in 3 attempts: " + last);
    return last;
  }

  private void awaitPlugin(ActivityScenario<MainActivity> sc) throws Exception {
    // The plugin object exists as soon as the bridge registers it, which can be before the page is
    // done loading. Two agreeing polls on a loaded page mean the bridge is up and staying up.
    int streak = 0;
    for (int i = 0; i < 40; i++) {
      String ready = eval(sc, "(function(){try{var c=window.Capacitor;var p=c&&c.Plugins&&c.Plugins.PageRange;"
        + "return (p&&document.readyState==='complete')?'yes':'no'}catch(e){return 'err'}})()", 10000);
      if ("yes".equals(ready)) {
        streak++;
        if (streak >= 2) { Log.i(TAG, "plugin visible on a loaded page after " + i + " polls"); return; }
      } else {
        streak = 0;
      }
      Thread.sleep(500);
    }
    fail("window.Capacitor.Plugins.PageRange never appeared on a loaded page");
  }

  @Test
  public void directoryTailAndPageHeaderAreRealRanges() throws Exception {
    try (ActivityScenario<MainActivity> sc = ActivityScenario.launch(MainActivity.class)) {
      awaitPlugin(sc);
      JSONObject tail = call(sc, "{url:'" + DIR + "',suffix:65536}");
      Log.i(TAG, "QFA_DIRECTORY " + tail);
      assertEquals("suffix read rejected: " + tail, "ok", tail.getString("state"));
      assertEquals(206, tail.getInt("status"));
      assertEquals(65536, tail.getInt("bytes"));
      assertTrue("no Content-Range: " + tail, tail.getString("cr").startsWith("bytes "));

      JSONObject head = call(sc, "{url:'" + DIR + "',start:0,end:1023}");
      Log.i(TAG, "QFA_PAGE_HEADER " + head);
      assertEquals("range read rejected: " + head, "ok", head.getString("state"));
      assertEquals(206, head.getInt("status"));
      assertEquals(1024, head.getInt("bytes"));
    }
  }

  @Test
  public void foreignHostIsRefused() throws Exception {
    try (ActivityScenario<MainActivity> sc = ActivityScenario.launch(MainActivity.class)) {
      awaitPlugin(sc);
      JSONObject o = call(sc, "{url:'https://example.com/hafs/x.zip',start:0,end:10}");
      Log.i(TAG, "QFA_FOREIGN " + o);
      assertEquals("expected a refusal, got " + o, "err", o.getString("state"));
      assertTrue("expected HOST_NOT_ALLOWED, got " + o, o.getString("err").contains("HOST_NOT_ALLOWED"));
    }
  }

  @Test
  public void non206IsRefused() throws Exception {
    try (ActivityScenario<MainActivity> sc = ActivityScenario.launch(MainActivity.class)) {
      awaitPlugin(sc);
      JSONObject o = call(sc, "{url:'https://files.quran.app/hafs/madani/zips/does-not-exist.zip',start:0,end:10}");
      Log.i(TAG, "QFA_NON206 " + o);
      assertEquals("expected a refusal, got " + o, "err", o.getString("state"));
      assertTrue("expected HTTP_<code>, got " + o, o.getString("err").startsWith("HTTP_"));
    }
  }
}

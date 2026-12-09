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

  /** The page can finish loading after the plugin is already visible; a load wipes window globals. */
  private void awaitLoaded(ActivityScenario<MainActivity> sc) throws Exception {
    for (int i = 0; i < 30; i++) {
      String state = eval(sc, "(function(){try{return document.readyState}catch(e){return 'err'}})()", 10000);
      if ("complete".equals(state)) { Log.i(TAG, "document complete after " + i + " polls"); return; }
      Thread.sleep(500);
    }
    fail("document.readyState never reached complete");
  }

  private JSONObject call(ActivityScenario<MainActivity> sc, String args) throws Exception {
    // evaluateJavascript does not await a promise: start the call, park the outcome on window.__qfa,
    // then poll that global. Polling is what makes this the same call the reader makes.
    // Record the callable's type and any synchronous throw: a kick that throws before the promise
    // attaches leaves __qfa 'pending' forever, which looks exactly like a plugin that never answered.
    String kick = "(function(){window.__qfa={state:'pending'};"
      + "var t=typeof (window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.PageRange&&window.Capacitor.Plugins.PageRange.getRange);"
      + "window.__qfa.getRangeType=t;"
      + "try{window.Capacitor.Plugins.PageRange.getRange(" + args + ")"
      + ".then(r=>{window.__qfa={state:'ok',getRangeType:t,bytes:r.bytes,status:r.status,cr:r.contentRange,b64:(r.base64||'').length}})"
      + ".catch(e=>{window.__qfa={state:'err',getRangeType:t,err:(e&&(e.message||e.code))||String(e)}});}"
      + "catch(th){window.__qfa={state:'throw',getRangeType:t,err:String((th&&(th.message||th))||th)};}"
      + "return 'started'})()";
    long t0 = System.currentTimeMillis();
    awaitLoaded(sc);
    eval(sc, kick, 20000);
    String raw = null;
    boolean rekicked = false;
    for (int i = 0; i < 120; i++) {
      raw = eval(sc, "JSON.stringify(window.__qfa)", 20000);
      // "null" (the global not set yet) must not end the wait: only a settled state does.
      if (raw != null && (raw.contains("\"state\":\"ok\"") || raw.contains("\"state\":\"err\"")
        || raw.contains("\"state\":\"throw\""))) break;
      // The global never appeared (or a load wiped it): kick once more and say so in the log.
      if (!rekicked && (raw == null || "null".equals(raw)) && i >= 2) {
        Log.i(TAG, "REKICK __qfa missing after " + (i + 1) + " polls raw=" + raw + " args=" + args);
        eval(sc, kick, 20000);
        rekicked = true;
      }
      Thread.sleep(500);
    }
    long ms = System.currentTimeMillis() - t0;
    Log.i(TAG, "args=" + args + " ms=" + ms + " result=" + raw);
    JSONObject o = new JSONObject(raw);
    o.put("ms", ms);
    return o;
  }

  private void awaitPlugin(ActivityScenario<MainActivity> sc) throws Exception {
    for (int i = 0; i < 30; i++) {
      String ready = eval(sc, "(function(){try{return (window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.PageRange)?'yes':'no'}catch(e){return 'err'}})()", 10000);
      if ("yes".equals(ready)) { Log.i(TAG, "plugin visible in WebView after " + i + " polls"); return; }
      Thread.sleep(1000);
    }
    fail("window.Capacitor.Plugins.PageRange never appeared in the WebView");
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

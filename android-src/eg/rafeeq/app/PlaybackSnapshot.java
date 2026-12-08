package eg.rafeeq.app;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// What the page reads when it comes back: whether the service is playing, what, which queue entry, and the whole
// queue with each entry's page identity.
//
// It is built here, with no Android types, so a test can run it: the service copies this map into a JSONObject and
// the page turns the queue back into the reader's map. When this shape breaks, the failure belongs in a test that
// calls it, not in a test that reads the source line that builds it.
public final class PlaybackSnapshot {
  private PlaybackSnapshot() {}

  // One queue entry, as the page queued it.
  public static final class Entry {
    public final String url;
    public final String title;
    public final String meta;
    public Entry(String url, String title, String meta) {
      this.url = url == null ? "" : url;
      this.title = title == null ? "" : title;
      this.meta = meta == null ? "" : meta;
    }
  }

  public static String state(boolean isPlaying, boolean preparing, boolean hasPlayer, String url) {
    if (isPlaying) return "playing";
    if (preparing) return "loading";
    if (hasPlayer && url != null && !url.isEmpty()) return "paused";
    return "idle";
  }

  // Keys: state, title, url, index, queueLength, source, queue, meta.
  public static Map<String, Object> build(String state, String title, String url, int index, List<Entry> queue, String source) {
    List<Entry> items = queue == null ? new ArrayList<Entry>() : queue;
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("state", state == null ? "idle" : state);
    out.put("title", title == null ? "" : title);
    out.put("url", url == null ? "" : url);
    out.put("index", items.isEmpty() || index < 0 || index >= items.size() ? -1 : index);
    out.put("queueLength", items.size());
    out.put("source", source == null ? "" : source);
    List<Map<String, Object>> entries = new ArrayList<>();
    for (Entry item : items) {
      if (item == null) continue;
      Map<String, Object> entry = new LinkedHashMap<>();
      entry.put("url", item.url);
      entry.put("title", item.title);
      entry.put("meta", item.meta);
      entries.add(entry);
    }
    out.put("queue", entries);
    out.put("meta", currentMeta(items, index));
    return out;
  }

  // The page identity of the entry being played, or nothing when there is no queue (radio, or a surah).
  public static String currentMeta(List<Entry> queue, int index) {
    if (queue == null || queue.isEmpty() || index < 0 || index >= queue.size()) return "";
    Entry item = queue.get(index);
    return item == null || item.meta == null ? "" : item.meta;
  }
}

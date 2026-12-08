import eg.rafeeq.app.PlaybackSnapshot;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// Runs the playback snapshot the page reads and prints what came out, so the node test asserts on the values the
// app would actually send instead of on the source line that builds them.
//
// Compiled and run by tests/playbackRestoreBehaviour.test.mjs with a plain javac: PlaybackSnapshot has no Android
// types on purpose, so this is the shipped code, not a copy of it.
public class PlaybackSnapshotCheck {
  public static void main(String[] args) {
    List<PlaybackSnapshot.Entry> queue = new ArrayList<>();
    queue.add(new PlaybackSnapshot.Entry("https://cdn/001002.mp3", "ayah 2", "{\"page\":1,\"idx\":1}"));
    queue.add(new PlaybackSnapshot.Entry("https://cdn/001003.mp3", "ayah 3", "{\"page\":1,\"idx\":2}"));

    Map<String, Object> playing = PlaybackSnapshot.build("playing", "ayah 3", "https://cdn/001003.mp3", 1, queue, "reader");
    print("state", playing.get("state"));
    print("index", playing.get("index"));
    print("queueLength", playing.get("queueLength"));
    print("source", playing.get("source"));
    print("meta", playing.get("meta"));
    print("title", playing.get("title"));
    print("url", playing.get("url"));
    List<?> entries = (List<?>) playing.get("queue");
    print("queueSize", entries.size());
    for (int i = 0; i < entries.size(); i++) {
      Map<?, ?> row = (Map<?, ?>) entries.get(i);
      print("entry" + i, row.get("url") + "|" + row.get("meta"));
    }

    Map<String, Object> empty = PlaybackSnapshot.build("idle", "", "", 0, new ArrayList<PlaybackSnapshot.Entry>(), "");
    print("emptyIndex", empty.get("index"));
    print("emptyMeta", empty.get("meta"));
    print("emptyQueueSize", ((List<?>) empty.get("queue")).size());

    Map<String, Object> past = PlaybackSnapshot.build("playing", "x", "https://cdn/x.mp3", 9, queue, "reader");
    print("pastIndex", past.get("index"));
    print("pastMeta", past.get("meta"));
  }

  private static void print(String key, Object value) {
    System.out.println(key + "=" + value);
  }
}

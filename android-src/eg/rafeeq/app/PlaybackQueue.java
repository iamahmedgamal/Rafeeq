package eg.rafeeq.app;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

// Appending to the recitation queue without playing the same ayah twice.
//
// The reader tops the queue up while the app is in the foreground, and two top-ups can overlap on a slow page
// fetch, or a page can be sent again after the app was reopened. Appending blindly made the recitation repeat a
// whole page, with nothing in the notification to say why. An entry is the same entry when it is the same url:
// the same ayah or surah is the same file.
//
// No Android types here on purpose, so a test can run it.
public final class PlaybackQueue {
  private PlaybackQueue() {}

  // Indexes of `incoming` that are not already in `existing`, and not repeated inside `incoming` itself.
  public static List<Integer> indexesToAppend(List<String> existing, List<String> incoming) {
    List<Integer> add = new ArrayList<>();
    if (incoming == null || incoming.isEmpty()) return add;
    Set<String> seen = new LinkedHashSet<>();
    if (existing != null) {
      for (String url : existing) if (url != null && !url.isEmpty()) seen.add(url);
    }
    for (int i = 0; i < incoming.size(); i++) {
      String url = incoming.get(i);
      if (url == null || url.isEmpty()) continue;
      if (!seen.add(url)) continue;
      add.add(i);
    }
    return add;
  }
}

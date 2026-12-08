import eg.rafeeq.app.PlaybackQueue;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

// Runs the queue append rule the service uses and prints which incoming entries it would add, so the node test
// asserts on the decision instead of on the source line that makes it.
public class PlaybackQueueCheck {
  public static void main(String[] args) {
    print("mixed", PlaybackQueue.indexesToAppend(urls("a", "b"), urls("b", "c", "c", "d")));
    print("allKnown", PlaybackQueue.indexesToAppend(urls("a", "b"), urls("a", "b")));
    print("emptyExisting", PlaybackQueue.indexesToAppend(urls(), urls("a", "a")));
    print("emptyIncoming", PlaybackQueue.indexesToAppend(urls("a"), urls()));
    print("blanks", PlaybackQueue.indexesToAppend(urls("a"), urls("", null, "b")));
  }

  private static List<String> urls(String... values) {
    return new ArrayList<>(Arrays.asList(values));
  }

  private static void print(String key, List<Integer> indexes) {
    StringBuilder out = new StringBuilder();
    for (Integer index : indexes) {
      if (out.length() > 0) out.append(",");
      out.append(index);
    }
    System.out.println(key + "=" + out);
  }
}

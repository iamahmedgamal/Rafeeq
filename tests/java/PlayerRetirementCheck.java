import eg.rafeeq.app.PlayerRetirement;

import java.util.ArrayList;
import java.util.List;

// Drives the retirement rule the service uses: a replaced player is released exactly once, either when the timer
// fires or when the service tears down first, and never inside the hand-over itself.
public class PlayerRetirementCheck {
  private static final List<String> released = new ArrayList<>();
  private static final List<Runnable> scheduled = new ArrayList<>();

  public static void main(String[] args) {
    PlayerRetirement<String> retirement = new PlayerRetirement<>(
      new PlayerRetirement.Scheduler() {
        @Override public void after(long delayMillis, Runnable action) { scheduled.add(action); }
      },
      new PlayerRetirement.Releaser<String>() {
        @Override public void release(String player) { released.add(player); }
      });

    retirement.retire("a", 600);
    print("afterRetire", released, retirement.waiting());
    runScheduled();
    print("afterTimer", released, retirement.waiting());
    runScheduled();
    print("afterTimerAgain", released, retirement.waiting());

    retirement.retire("b", 600);
    retirement.flush();
    print("afterTeardown", released, retirement.waiting());
    runScheduled();
    print("afterLateTimer", released, retirement.waiting());

    retirement.retire("c", 600);
    retirement.retire("d", 600);
    retirement.flush();
    print("afterTwoPending", released, retirement.waiting());

    int before = scheduled.size();
    retirement.retire(null, 600);
    print("afterNull", released, retirement.waiting());
    System.out.println("nullScheduled=" + (scheduled.size() - before));
  }

  private static void runScheduled() {
    List<Runnable> now = new ArrayList<>(scheduled);
    scheduled.clear();
    for (Runnable action : now) action.run();
  }

  private static void print(String key, List<String> players, int waiting) {
    StringBuilder joined = new StringBuilder();
    for (String player : players) {
      if (joined.length() > 0) joined.append(",");
      joined.append(player);
    }
    System.out.println(key + "=" + joined + ";waiting=" + waiting);
  }
}

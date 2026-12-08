package eg.rafeeq.app;

import java.util.ArrayList;
import java.util.List;

// A player that a hand-over has replaced, and that must be released a moment later rather than inside the callback
// that replaced it: releasing it there cuts the first moment of the incoming one on some devices.
//
// The release is scheduled on a Handler, and a pause or a stop inside that window clears every Handler callback,
// which used to lose the player completely and leak it. This holds the player instead, so whichever comes first,
// the timer or a teardown, releases it exactly once.
//
// No Android types here on purpose, so a test can drive it with a fake scheduler and a fake releaser.
public final class PlayerRetirement<T> {
  public interface Scheduler { void after(long delayMillis, Runnable action); }
  public interface Releaser<T> { void release(T player); }

  private final Scheduler scheduler;
  private final Releaser<T> releaser;
  private final List<T> pending = new ArrayList<>();

  public PlayerRetirement(Scheduler scheduler, Releaser<T> releaser) {
    this.scheduler = scheduler;
    this.releaser = releaser;
  }

  // Takes ownership of a replaced player and asks for the release to happen after the delay.
  public void retire(final T player, long delayMillis) {
    if (player == null) return;
    synchronized (pending) { pending.add(player); }
    scheduler.after(delayMillis, new Runnable() {
      @Override public void run() { flush(); }
    });
  }

  // Releases everything still waiting. The timer calls this, and so does a teardown, so a cleared callback cannot
  // lose a player: whichever runs first empties the list, and the other releases nothing.
  public void flush() {
    List<T> now;
    synchronized (pending) {
      now = new ArrayList<>(pending);
      pending.clear();
    }
    for (T player : now) {
      if (player == null) continue;
      try { releaser.release(player); } catch (Exception ignored) {}
    }
  }

  public int waiting() {
    synchronized (pending) { return pending.size(); }
  }
}

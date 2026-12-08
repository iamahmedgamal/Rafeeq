package eg.rafeeq.app;

// Where the next/previous buttons land, decided here with no Android types so a test can run it.
//
// The buttons were pinned by tests that matched the source line of skipTo, and a review emptied that method with
// every one of them still green. The decision now lives in this class, and the service does nothing but play the
// entry it names.
//
// Two rules the buttons have always had, and that a rewrite is easy to get wrong:
//   * previous on the first entry restarts the first entry instead of stopping the recitation;
//   * next on the last entry does nothing, because the recitation ends when the queue runs out, and wrapping
//     round to the first ayah would restart a surah the listener just finished.
public final class PlaybackSkip {
  private PlaybackSkip() {}

  // Nothing should move: the end of the queue, the radio, or no queue at all.
  public static final int NONE = -1;

  // The queue index a skip lands on, or NONE. delta is +1 for next and -1 for previous; anything else is used as
  // given, so a caller that wants to jump two entries gets that.
  public static int resolve(int delta, int currentIndex, int queueSize, boolean liveStream) {
    // The live stream has no queue to move inside: its next/previous do nothing, and it keeps playing.
    if (liveStream || queueSize <= 0) return NONE;
    int next = currentIndex + delta;
    if (next < 0) next = 0;
    if (next >= queueSize) return NONE;
    return next;
  }

  // The delta a notification or lock-screen action asks for: 1 for next, -1 for previous, 0 for anything else.
  public static int deltaForAction(String action, String nextAction, String prevAction) {
    if (action == null) return 0;
    if (action.equals(nextAction)) return 1;
    if (action.equals(prevAction)) return -1;
    return 0;
  }
}

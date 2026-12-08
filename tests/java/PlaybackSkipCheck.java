import eg.rafeeq.app.PlaybackSkip;

// Runs the skip decision the next/previous buttons use and prints where it lands, so the node test asserts on the
// index the service would actually play instead of on the source line that computes it.
//
// Compiled and run by tests/playbackSkipBehaviour.test.mjs with a plain javac: PlaybackSkip has no Android types on
// purpose, so this is the shipped code, not a copy of it.
public class PlaybackSkipCheck {
  static final String NEXT = "eg.rafeeq.app.AUDIO_NEXT";
  static final String PREV = "eg.rafeeq.app.AUDIO_PREV";
  static final String STOP = "eg.rafeeq.app.AUDIO_STOP";
  static final String PLAY = "eg.rafeeq.app.AUDIO_PLAY";

  public static void main(String[] args) {
    // next and previous inside a three-entry queue
    print("nextFromFirst", PlaybackSkip.resolve(1, 0, 3, false));
    print("nextFromMiddle", PlaybackSkip.resolve(1, 1, 3, false));
    print("nextFromLast", PlaybackSkip.resolve(1, 2, 3, false));
    print("prevFromLast", PlaybackSkip.resolve(-1, 2, 3, false));
    print("prevFromMiddle", PlaybackSkip.resolve(-1, 1, 3, false));
    print("prevFromFirst", PlaybackSkip.resolve(-1, 0, 3, false));

    // one entry, and no queue at all
    print("nextSingle", PlaybackSkip.resolve(1, 0, 1, false));
    print("prevSingle", PlaybackSkip.resolve(-1, 0, 1, false));
    print("nextEmpty", PlaybackSkip.resolve(1, 0, 0, false));
    print("prevEmpty", PlaybackSkip.resolve(-1, 0, 0, false));

    // the radio keeps playing: it has no queue to move inside
    print("liveNext", PlaybackSkip.resolve(1, 0, 3, true));
    print("livePrev", PlaybackSkip.resolve(-1, 1, 3, true));

    // a caller asking to stay where it is, and a two-entry jump
    print("stay", PlaybackSkip.resolve(0, 1, 3, false));
    print("jumpTwo", PlaybackSkip.resolve(2, 0, 3, false));
    print("jumpTwoPastEnd", PlaybackSkip.resolve(2, 1, 3, false));

    // what the notification and the lock screen ask for
    print("actionNext", PlaybackSkip.deltaForAction(NEXT, NEXT, PREV));
    print("actionPrev", PlaybackSkip.deltaForAction(PREV, NEXT, PREV));
    print("actionStop", PlaybackSkip.deltaForAction(STOP, NEXT, PREV));
    print("actionPlay", PlaybackSkip.deltaForAction(PLAY, NEXT, PREV));
    print("actionNull", PlaybackSkip.deltaForAction(null, NEXT, PREV));
  }

  static void print(String key, int value) {
    System.out.println(key + "=" + value);
  }
}

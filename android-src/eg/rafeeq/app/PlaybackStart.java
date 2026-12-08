package eg.rafeeq.app;

// Who asked for sound to start, what kind of stream it is, and whether there is anything to play.
//
// «لوحده على فكرة بيسمع القرآن... ما أعرفش بيسمع لوحده إزاي». Two different things can start sound in the service: a
// recitation, which is something a listener wants back after a phone call interrupted it, and a live radio stream,
// which has nothing to resume - the stream has moved on - so starting one again is a fresh start, and a fresh start
// that nobody asked for is a phone playing the Quran in someone's pocket. The service needs one rule, and it needs to
// be provable, so the rule lives here with no Android types: the build compiles this class and runs it, and the
// service only asks it.
//
// Every argument is its own type, and none of them is a boolean. Three booleans-in-a-row cannot be told apart at a
// call site: mayResume(loaded, live, origin) with two of them swapped compiles without a word and silently inverts the
// rule - a live stream starting from a system restart, a recitation refusing to come back. The enums make the swap a
// compile error, which is the only kind of protection a refactor cannot quietly undo.
public final class PlaybackStart {
  private PlaybackStart() {}

  // What is being played. A live stream has nothing to resume; a recorded recitation does.
  public enum StreamKind { LIVE, RECORDED }

  // Whether the service actually holds something to play: a queue the page handed over, or a URL it remembers.
  public enum LoadedState { LOADED, NOTHING_LOADED }

  // Who asked for sound to start.
  public enum Origin {
    // The page's own play command, or a button the app drew.
    APP,
    // The notification's play button.
    NOTIFICATION,
    // A car, a headset, bluetooth, the system media card: a play request that arrived through the media session.
    MEDIA_SESSION,
    // Audio focus coming back after a call or another app.
    AUDIO_FOCUS,
    // The system restarting the service with nothing attached.
    SYSTEM_RESTART
  }

  // A person pressed something in this app. Anything else, including a null origin, is not a person.
  public static boolean isUserInitiated(Origin origin) {
    return origin == Origin.APP || origin == Origin.NOTIFICATION;
  }

  // Whether a stream of this kind may be started by a request from this origin. A recitation may come back from
  // anything, because a call that ended should give the recitation back. A live stream may only be started by a
  // person pressing play.
  public static boolean mayStart(StreamKind kind, Origin origin) {
    if (kind == null) return false;
    if (kind != StreamKind.LIVE) return true;
    return isUserInitiated(origin);
  }

  // The whole decision the service makes before it touches a player: there has to be something to play at all, and
  // then the origin has to be allowed to start it.
  public static boolean mayResume(StreamKind kind, LoadedState loaded, Origin origin) {
    if (loaded != LoadedState.LOADED) return false;
    return mayStart(kind, origin);
  }
}

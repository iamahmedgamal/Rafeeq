package eg.rafeeq.app;

// Who asked for sound to start, what kind of stream it is, and whether there is anything to play.
//
// «لوحده على فكرة بيسمع القرآن... ما أعرفش بيسمع لوحده إزاي». Sound started in this app with nobody pressing play.
// The service is asked to start by five different callers, and only two of them are a person: the page's own play
// command and the notification's play button. A car, a headset, the system's media card and audio focus coming back
// are requests the phone makes on its own, and each of them has played the Quran in someone's pocket or on a desk in
// a quiet room. So the rule is one line: nothing starts unless a person pressed play. What was interrupted comes back
// with a press too, which is the only way a person can tell the difference between a call that ended and a service
// the system restarted an hour later.
//
// The rule needs to be provable, so it lives here with no Android types: the build compiles this class and runs it,
// and the service only asks it.
//
// Every argument is its own type, and none of them is a boolean. Three booleans-in-a-row cannot be told apart at a
// call site: mayResume(loaded, live, origin) with two of them swapped compiles without a word and silently inverts the
// rule. The enums make the swap a compile error, which is the only kind of protection a refactor cannot quietly undo.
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

  // Whether a stream of this kind may be started by a request from this origin. A person pressing play is always
  // enough. Audio focus coming back is the one other case, and only for a recitation: a call ended and the listener
  // was in the middle of the Quran, which is not the phone inventing sound, it is the phone handing back what it took.
  // A live stream is never given back - the stream has moved on and nobody asked for the new one - and the media card
  // and a service the system restarted are the phone asking, which is what played the Quran in a quiet room.
  public static boolean mayStart(StreamKind kind, Origin origin) {
    if (kind == null) return false;
    if (isUserInitiated(origin)) return true;
    return origin == Origin.AUDIO_FOCUS && kind == StreamKind.RECORDED;
  }

  // Why the sound stopped. Only one of these is the phone interrupting the listener; the rest are the listener, or the
  // screen, and a recitation that comes back after those is sound nobody asked for.
  public enum PauseCause {
    // A call, or another app taking the audio focus, and the focus came back.
    FOCUS_LOSS,
    // The person pressed pause in the app or on the notification.
    USER,
    // The screen locked.
    SCREEN_LOCK,
    // The person left the reader or the listening screen.
    LEFT_SCREEN
  }

  // Whether a stream that stopped may start itself again because the audio focus came back. A recitation may, because
  // the listener was playing it and a call took it away. A live stream may not. Nothing else counts as the phone
  // interrupting: a pause the person pressed, a locked screen and a screen they left are all decisions to stop.
  public static boolean mayComeBackAfterFocus(StreamKind kind, PauseCause cause) {
    if (kind == null || cause == null) return false;
    return kind == StreamKind.RECORDED && cause == PauseCause.FOCUS_LOSS;
  }

  // The whole decision the service makes before it touches a player: there has to be something to play at all, and
  // then the origin has to be a person. Both halves are needed - a press with nothing loaded must not make the service
  // invent a track out of a URL it remembers, and a loaded queue must not start because a headset asked.
  public static boolean mayResume(StreamKind kind, LoadedState loaded, Origin origin) {
    if (loaded != LoadedState.LOADED) return false;
    return mayStart(kind, origin);
  }
}

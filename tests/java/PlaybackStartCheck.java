import eg.rafeeq.app.PlaybackStart;
import eg.rafeeq.app.PlaybackStart.LoadedState;
import eg.rafeeq.app.PlaybackStart.Origin;
import eg.rafeeq.app.PlaybackStart.StreamKind;

import java.util.Locale;

// Runs the rule the audio service asks before it starts anything, so the node test asserts on the decision a real
// play request would get instead of on the line of source that asks for it.
//
// PlaybackStart has no Android types on purpose, so this is the shipped class, compiled and run by javac. Every call
// below passes its arguments as the named enums: if a refactor ever puts two same-typed parameters next to each other
// again - mayResume(StreamKind, StreamKind, ...) or a pair of booleans - this file stops compiling and the node test
// fails instead of the rule quietly inverting.
public class PlaybackStartCheck {
  public static void main(String[] args) {
    Origin[] origins = { Origin.APP, Origin.NOTIFICATION, Origin.MEDIA_SESSION, Origin.AUDIO_FOCUS, Origin.SYSTEM_RESTART };
    for (Origin origin : origins) {
      String key = origin.name().toLowerCase(Locale.ROOT);
      print("recitation_" + key, PlaybackStart.mayStart(StreamKind.RECORDED, origin));
      print("live_" + key, PlaybackStart.mayStart(StreamKind.LIVE, origin));
      print("user_" + key, PlaybackStart.isUserInitiated(origin));
      print("nothing_loaded_live_" + key, PlaybackStart.mayResume(StreamKind.LIVE, LoadedState.NOTHING_LOADED, origin));
      print("nothing_loaded_recitation_" + key, PlaybackStart.mayResume(StreamKind.RECORDED, LoadedState.NOTHING_LOADED, origin));
      print("loaded_live_" + key, PlaybackStart.mayResume(StreamKind.LIVE, LoadedState.LOADED, origin));
      print("loaded_recitation_" + key, PlaybackStart.mayResume(StreamKind.RECORDED, LoadedState.LOADED, origin));
    }
    for (PlaybackStart.PauseCause cause : PlaybackStart.PauseCause.values()) {
      String key = cause.name().toLowerCase(Locale.ROOT);
      print("comeback_recitation_" + key, PlaybackStart.mayComeBackAfterFocus(StreamKind.RECORDED, cause));
      print("comeback_live_" + key, PlaybackStart.mayComeBackAfterFocus(StreamKind.LIVE, cause));
    }
    print("comeback_null_cause", PlaybackStart.mayComeBackAfterFocus(StreamKind.RECORDED, null));
    print("comeback_null_kind", PlaybackStart.mayComeBackAfterFocus(null, PlaybackStart.PauseCause.FOCUS_LOSS));
    // A null origin is not a person, and a null state is nothing loaded.
    print("live_null", PlaybackStart.mayStart(StreamKind.LIVE, null));
    print("recitation_null", PlaybackStart.mayStart(StreamKind.RECORDED, null));
    print("null_kind", PlaybackStart.mayStart(null, Origin.APP));
    print("null_loaded", PlaybackStart.mayResume(StreamKind.LIVE, null, Origin.APP));
    print("null_loaded_recitation", PlaybackStart.mayResume(StreamKind.RECORDED, null, Origin.APP));
  }

  static void print(String key, boolean value) {
    System.out.println(key + "=" + (value ? "1" : "0"));
  }
}

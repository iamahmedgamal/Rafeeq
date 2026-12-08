import eg.rafeeq.app.PlaybackResume;

import java.util.ArrayList;

// Runs the record the service writes down before it can be killed, and prints what came back out of it, so the node
// test asserts on the state a restarted service would resume from instead of on the source line that writes it.
//
// Compiled and run by tests/playbackResumeBehaviour.test.mjs with a plain javac: PlaybackResume has no Android types
// on purpose, so this is the shipped code, not a copy of it.
public class PlaybackResumeCheck {
  public static void main(String[] args) {
    PlaybackResume.State state = new PlaybackResume.State();
    state.index = 1;
    state.positionMs = 41234;
    state.title = "سورة البقرة · آية 5";
    state.artist = "مشاري العفاسي";
    state.source = "reader";
    ArrayList<String> alts = new ArrayList<String>();
    alts.add("https://mirror2/002005.mp3");
    alts.add("https://mirror3/002005.mp3");
    state.queue.add(new PlaybackResume.Entry("https://cdn/002005.mp3", "سورة البقرة · آية 5", "{\"page\":1,\"idx\":4}", alts));
    state.queue.add(new PlaybackResume.Entry("https://cdn/002006.mp3", "سورة البقرة · آية 6", "{\"page\":1,\"idx\":5}", new ArrayList<String>()));

    String text = PlaybackResume.encode(state);
    PlaybackResume.State back = PlaybackResume.decode(text);
    print("decoded", back == null ? 0 : 1);
    print("index", back.index);
    print("pos", back.positionMs);
    print("title", back.title);
    print("artist", back.artist);
    print("source", back.source);
    print("count", back.queue.size());
    print("e0url", back.queue.get(0).url);
    print("e0title", back.queue.get(0).title);
    print("e0meta", back.queue.get(0).meta);
    print("e0alts", join(back.queue.get(0).alts));
    print("e1url", back.queue.get(1).url);
    print("e1alts", back.queue.get(1).alts.size());

    // A title carrying the separators must come back exactly as it went in, or a restart would resume a different
    // ayah than the one that was playing.
    PlaybackResume.State tricky = new PlaybackResume.State();
    tricky.title = "a\tb\nc\\d";
    tricky.artist = "x=y";
    tricky.queue.add(new PlaybackResume.Entry("https://cdn/1.mp3", "t\t1", "m\n1", new ArrayList<String>()));
    PlaybackResume.State trickyBack = PlaybackResume.decode(PlaybackResume.encode(tricky));
    print("escTitle", tricky.title.equals(trickyBack.title) ? 1 : 0);
    print("escArtist", tricky.artist.equals(trickyBack.artist) ? 1 : 0);
    print("escEntry", "t\t1".equals(trickyBack.queue.get(0).title) && "m\n1".equals(trickyBack.queue.get(0).meta) ? 1 : 0);

    // Anything damaged or from another shape resumes nothing rather than resuming the wrong thing.
    print("badGarbage", PlaybackResume.decode("garbage") == null ? 1 : 0);
    print("badVersion", PlaybackResume.decode("v0\nindex=0") == null ? 1 : 0);
    print("badNumber", PlaybackResume.decode("v1\nindex=x") == null ? 1 : 0);
    print("badEmpty", PlaybackResume.decode("") == null ? 1 : 0);
    print("badNull", PlaybackResume.decode(null) == null ? 1 : 0);
    print("badUnknownKey", PlaybackResume.decode("v1\nindex=0\nzzz=1") == null ? 1 : 0);
    print("badOrphanAlt", PlaybackResume.decode("v1\na=https://x/1.mp3") == null ? 1 : 0);

    // Whether there is anything worth resuming.
    print("resumeValid", PlaybackResume.shouldResume(back) ? 1 : 0);
    PlaybackResume.State outOfRange = new PlaybackResume.State();
    outOfRange.queue.add(new PlaybackResume.Entry("https://cdn/1.mp3", "t", "", new ArrayList<String>()));
    outOfRange.index = 3;
    print("resumeOutOfRange", PlaybackResume.shouldResume(outOfRange) ? 1 : 0);
    outOfRange.index = -1;
    print("resumeNegative", PlaybackResume.shouldResume(outOfRange) ? 1 : 0);
    print("resumeEmpty", PlaybackResume.shouldResume(new PlaybackResume.State()) ? 1 : 0);
    print("resumeNull", PlaybackResume.shouldResume(null) ? 1 : 0);

    // Where the seek lands.
    print("posUnknownDuration", PlaybackResume.resumePosition(41234, -1));
    print("posWithin", PlaybackResume.resumePosition(41234, 180000));
    print("posPastEnd", PlaybackResume.resumePosition(200000, 180000));
    print("posNegative", PlaybackResume.resumePosition(-5, 180000));
    print("posZeroDuration", PlaybackResume.resumePosition(5000, 0));
  }

  static String join(ArrayList<String> values) {
    StringBuilder out = new StringBuilder();
    for (String value : values) {
      if (out.length() > 0) out.append(',');
      out.append(value);
    }
    return out.toString();
  }

  static void print(String key, Object value) {
    System.out.println(key + "=" + value);
  }
}

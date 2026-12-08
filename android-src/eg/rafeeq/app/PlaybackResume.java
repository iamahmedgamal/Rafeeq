package eg.rafeeq.app;

import java.util.ArrayList;

// What the service writes down while it plays, so a recitation survives the app being killed.
//
// A recitation with the screen off is exactly the case where Android reclaims the process, and the service comes
// back with nothing attached. Without this the phone goes silent and nothing says why. The service only does the
// SharedPreferences read and write; the format and the rules for picking the recitation back up live here, with no
// Android types, so a test can run them.
public final class PlaybackResume {
  private PlaybackResume() {}

  // Bumped when the shape changes: an older line is dropped instead of being half-read.
  public static final String VERSION = "v1";

  public static final class Entry {
    public final String url;
    public final String title;
    public final String meta;
    public final ArrayList<String> alts;
    public Entry(String url, String title, String meta, ArrayList<String> alts) {
      this.url = url == null ? "" : url;
      this.title = title == null ? "" : title;
      this.meta = meta == null ? "" : meta;
      this.alts = alts == null ? new ArrayList<String>() : alts;
    }
  }

  public static final class State {
    public final ArrayList<Entry> queue = new ArrayList<Entry>();
    public int index = 0;
    public int positionMs = 0;
    public String title = "";
    public String artist = "";
    public String source = "";
  }

  // One line per fact, so a truncated or half-written record fails to parse instead of resuming something else.
  public static String encode(State state) {
    if (state == null) return "";
    StringBuilder out = new StringBuilder();
    out.append(VERSION).append('\n');
    out.append("index=").append(state.index).append('\n');
    out.append("pos=").append(state.positionMs).append('\n');
    out.append("title=").append(escape(state.title)).append('\n');
    out.append("artist=").append(escape(state.artist)).append('\n');
    out.append("source=").append(escape(state.source)).append('\n');
    for (Entry entry : state.queue) {
      if (entry == null) continue;
      out.append("e=").append(escape(entry.url)).append('\t').append(escape(entry.title))
         .append('\t').append(escape(entry.meta)).append('\n');
      for (String alt : entry.alts) out.append("a=").append(escape(alt)).append('\n');
    }
    return out.toString();
  }

  // null when the record is missing, damaged, or from another shape: the caller then simply does not resume.
  public static State decode(String text) {
    if (text == null || text.isEmpty()) return null;
    String[] lines = text.split("\n", -1);
    if (lines.length == 0 || !VERSION.equals(lines[0].trim())) return null;
    State state = new State();
    Entry current = null;
    ArrayList<String> alts = null;
    for (int i = 1; i < lines.length; i++) {
      String line = lines[i];
      if (line.isEmpty()) continue;
      int at = line.indexOf('=');
      if (at < 0) return null;
      String key = line.substring(0, at);
      String value = line.substring(at + 1);
      if ("index".equals(key)) {
        Integer parsed = number(value);
        if (parsed == null) return null;
        state.index = parsed;
      } else if ("pos".equals(key)) {
        Integer parsed = number(value);
        if (parsed == null) return null;
        state.positionMs = parsed;
      } else if ("title".equals(key)) {
        state.title = unescape(value);
      } else if ("artist".equals(key)) {
        state.artist = unescape(value);
      } else if ("source".equals(key)) {
        state.source = unescape(value);
      } else if ("e".equals(key)) {
        String[] parts = value.split("\t", -1);
        if (parts.length < 3) return null;
        alts = new ArrayList<String>();
        current = new Entry(unescape(parts[0]), unescape(parts[1]), unescape(parts[2]), alts);
        state.queue.add(current);
      } else if ("a".equals(key)) {
        if (alts == null) return null;
        alts.add(unescape(value));
      } else {
        return null;
      }
    }
    return state;
  }

  // A record worth resuming: something to play, and an entry that exists.
  public static boolean shouldResume(State state) {
    if (state == null || state.queue.isEmpty()) return false;
    return state.index >= 0 && state.index < state.queue.size();
  }

  // Where to seek once the entry is prepared. A saved position past the end of the file would complete the track
  // the moment it starts and skip an ayah the listener never heard, so it lands a second before the end instead.
  public static int resumePosition(int savedMs, int durationMs) {
    if (savedMs < 0) return 0;
    if (durationMs <= 0) return savedMs;
    if (savedMs >= durationMs) return Math.max(0, durationMs - 1000);
    return savedMs;
  }

  private static Integer number(String value) {
    try { return Integer.valueOf(value.trim()); } catch (NumberFormatException e) { return null; }
  }

  private static String escape(String value) {
    if (value == null) return "";
    StringBuilder out = new StringBuilder(value.length() + 8);
    for (int i = 0; i < value.length(); i++) {
      char c = value.charAt(i);
      if (c == '\\') out.append("\\\\");
      else if (c == '\n') out.append("\\n");
      else if (c == '\t') out.append("\\t");
      else if (c == '\r') out.append("\\r");
      else out.append(c);
    }
    return out.toString();
  }

  private static String unescape(String value) {
    if (value == null) return "";
    StringBuilder out = new StringBuilder(value.length());
    for (int i = 0; i < value.length(); i++) {
      char c = value.charAt(i);
      if (c != '\\' || i + 1 >= value.length()) { out.append(c); continue; }
      char next = value.charAt(++i);
      if (next == 'n') out.append('\n');
      else if (next == 't') out.append('\t');
      else if (next == 'r') out.append('\r');
      else out.append(next);
    }
    return out.toString();
  }
}

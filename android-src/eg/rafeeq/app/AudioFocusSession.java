package eg.rafeeq.app;

// Whether starting a track has to take audio focus again.
//
// A recitation moves from one ayah to the next inside one listening session. Taking focus again for every track
// released it first, so another app could resume for a moment and be paused again, and if that app grabbed focus
// in the gap our request was refused and the recitation ended. One session takes focus once, and a refused request
// only ends playback when there was no session playing already.
//
// No Android types here on purpose, so a test can drive it.
public final class AudioFocusSession {
  public enum Plan { KEEP, REQUEST }

  private boolean holds;

  // Called as a track starts, whatever started it: the state decides, so there is no per-call flag to get wrong.
  // Focus is asked for when it is not held, and kept when it is, which is what makes one listening session take it
  // once instead of once per ayah.
  public Plan begin() {
    return holds ? Plan.KEEP : Plan.REQUEST;
  }

  public void granted() { holds = true; }

  public void released() { holds = false; }

  public boolean holdsFocus() { return holds; }
}

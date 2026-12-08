import eg.rafeeq.app.AudioFocusSession;

// Drives the focus rule the service uses: one listening session takes focus once, so moving from one ayah to the
// next neither drops it nor asks for it again, and a refused request cannot end a recitation that was playing.
public class AudioFocusSessionCheck {
  public static void main(String[] args) {
    AudioFocusSession focus = new AudioFocusSession();
    System.out.println("firstTrack=" + focus.begin());
    focus.granted();
    System.out.println("holdsAfterGrant=" + focus.holdsFocus());
    System.out.println("nextAyah=" + focus.begin());
    System.out.println("thirdAyah=" + focus.begin());
    focus.released();
    System.out.println("holdsAfterRelease=" + focus.holdsFocus());
    System.out.println("afterRelease=" + focus.begin());
    // A play request from the page takes the same path as any other track: while the focus is held it is kept.
    focus.granted();
    System.out.println("newPlayRequest=" + focus.begin());
  }
}

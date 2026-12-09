import eg.rafeeq.app.AdhanSchedule;

// Drives the arithmetic the native alarm scheduler uses: which instants to arm, what each one is called, when the
// daily top-up comes round, and how late an alarm may still count as its own prayer.
public class AdhanScheduleCheck {
  public static void main(String[] args) {
    long now = 1_797_000_000_000L; // an arbitrary instant; nothing here depends on a real date
    long minute = 60_000L;
    long hour = 60L * minute;
    long day = 24L * hour;
    // Two days of five prayers, one of them already past, and one beyond the horizon that must be left out.
    long[] times = {
      now - 2 * hour,               // past: not armed
      now + 1 * hour,               // armed
      now + 5 * hour,               // armed
      now + 9 * hour,               // armed
      now + 13 * hour,              // armed
      now + 17 * hour,              // armed
      now + day + 4 * hour,         // armed
      now + day + 9 * hour,         // armed
      now + day + 13 * hour,        // armed
      now + day + 18 * hour,        // armed
      now + 20 * day                // past the horizon: not armed
    };
    long[] armed = AdhanSchedule.armable(now, times);
    System.out.println("armed=" + armed.length);
    System.out.println("firstIsFirst=" + (armed[0] == now + 1 * hour));
    boolean sorted = true;
    for (int i = 1; i < armed.length; i++) if (armed[i] <= armed[i - 1]) sorted = false;
    System.out.println("sorted=" + sorted);

    long a = now + 3 * hour;
    long b = now + 3 * hour + minute;
    System.out.println("sameId=" + (AdhanSchedule.requestCodeFor(a) == AdhanSchedule.requestCodeFor(a)));
    System.out.println("idsDiffer=" + (AdhanSchedule.requestCodeFor(a) != AdhanSchedule.requestCodeFor(b)));
    int id = AdhanSchedule.requestCodeFor(a);
    System.out.println("idInRange=" + (id >= 20000 && id < 120000));

    long topUp = AdhanSchedule.nextTopUp(now);
    System.out.println("topUpAfterNow=" + (topUp > now));
    long midnight = (now / day + 1) * day;
    System.out.println("topUpMinutes=" + ((topUp - midnight) / minute));

    System.out.println("freshFires=" + AdhanSchedule.stillWorthFiring(now - 5 * minute, now, 15 * minute));
    System.out.println("staleDropped=" + AdhanSchedule.stillWorthFiring(now - 45 * minute, now, 15 * minute));

    // What each event is for when the exact-alarm exemption is present or withdrawn. This is the handler the
    // permission receiver runs, so the truth table is checked here rather than on a device.
    System.out.println("exactPlaysAdhan=" + AdhanSchedule.playsRecording(true, "adhan"));
    System.out.println("exactPlaysAlert=" + AdhanSchedule.playsRecording(true, "alert"));
    System.out.println("deniedPlaysAdhan=" + AdhanSchedule.playsRecording(false, "adhan"));
    System.out.println("deniedPostsAdhanAsAlert=" + AdhanSchedule.postsAlert(false, "adhan"));
    System.out.println("exactPostsAdhan=" + AdhanSchedule.postsAlert(true, "adhan"));
    System.out.println("anyPostsAlert=" + AdhanSchedule.postsAlert(false, "alert"));
  }
}

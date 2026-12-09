package eg.rafeeq.app;

// The arithmetic behind the native adhan plan: which events are still ahead, which of them to arm now, and
// the id each one is known by.
//
// No Android types here on purpose, so a test can drive it. The plan itself (the JSON the web layer writes)
// is parsed elsewhere; this class only answers questions about a sorted list of instants, which is what
// makes "arm the next 15 days, and nothing that already passed" testable without a phone.

import java.util.ArrayList;
import java.util.List;

public final class AdhanSchedule {
  private AdhanSchedule() {}

  // How far ahead alarms are armed. A day's worth would be re-armed constantly and a month's would sit close
  // to the platform's own per-app alarm ceiling; a fortnight is what the daily top-up has to extend.
  public static final long ARM_HORIZON_MS = 15L * 86400000L;
  // Alarms armed at once. 5 prayers a day over the horizon is 75, and the cap keeps room for the top-up.
  public static final int ARM_LIMIT = 80;

  // One id per instant, stable across processes and reboots, so re-arming the same event replaces its alarm
  // and posts over the same notification instead of stacking a second one. A minute is finer than any two
  // prayer times can be, so no two events share an id.
  public static int requestCodeFor(long atMillis) {
    if (atMillis <= 0) return 0;
    return 20000 + (int) ((atMillis / 60000L) % 100000L);
  }

  // The instants that still have to be armed: ahead of now (with a small grace, so an alarm firing late does
  // not re-arm itself into the past) and inside the horizon. Input is sorted; output keeps that order.
  public static long[] armable(long now, long[] times) {
    if (times == null) return new long[0];
    long from = now - 60000L;
    long to = now + ARM_HORIZON_MS;
    List<Long> out = new ArrayList<>();
    for (long at : times) {
      if (at <= from || at > to) continue;
      out.add(at);
      if (out.size() >= ARM_LIMIT) break;
    }
    long[] rows = new long[out.size()];
    for (int i = 0; i < out.size(); i++) rows[i] = out.get(i);
    return rows;
  }

  // When the plan should be looked at again even though no prayer is due: just after midnight, so the day
  // that just came into the horizon is armed without waiting for the next prayer.
  public static long nextTopUp(long now) {
    long day = 86400000L;
    long midnight = (now / day + 1) * day;
    return midnight + 5L * 60000L;
  }

  // What an event at this instant is for. With the exact-alarm exemption the recording plays; without it the
  // same moment becomes the ordinary alert, because an inexact alarm can land an hour late and a prayer must
  // still arrive. Kept here, pure, so the truth table is a unit test and not a device check.
  public static boolean playsRecording(boolean exactAllowed, String kind) {
    return exactAllowed && "adhan".equals(kind);
  }

  public static boolean postsAlert(boolean exactAllowed, String kind) {
    if ("adhan".equals(kind)) return !exactAllowed;
    return true;
  }

  // An alarm can arrive after the instant it was set for. It is still this prayer, not a missed one, while it
  // is inside the grace; past that the alert would be a lie about the time and is dropped.
  public static boolean stillWorthFiring(long atMillis, long now, long graceMs) {
    return now - atMillis <= graceMs;
  }
}

// How many times a day has been read, and when the count stops being the truth.
//
// The counter is written by scripts/track-read-attempts.mjs into the index it is handed, and the index the clock
// reads is the published one on main. That index has never carried meta.readAttempts (measured 29 Dec 2026: the key
// is absent from the published index), so a cap read from there is always zero and can never fire: an unpublished
// day is retried every twenty minutes, for as long as it stays unpublished. The record does exist on the checkpoint
// branch, where the read commits it, so the answer is the later of the two.
//
// The window is the other half. A cap is there to stop one silent operator from holding the queue forever, not to
// write a day off: if the source was closed for three reads and answers again an hour later, the fourth read must
// be allowed. So a streak that has seen no attempt for ATTEMPT_WINDOW_HOURS has expired and counts as zero.

export const MAX_ATTEMPTS = 3;
export const ATTEMPT_WINDOW_HOURS = 6;

export function stateRecord(day, state) {
  const record = state?.days?.[day];
  return record && typeof record === "object" ? record : null;
}

export function attemptRecord(day, index) {
  const meta = index?.meta?.readAttempts;
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
  const record = meta[day];
  return record && typeof record === "object" ? record : null;
}

export function attemptsFor(day, { published = null, checkpoint = null, state = null, now = Date.now(), windowHours = ATTEMPT_WINDOW_HOURS } = {}) {  // Three places the count can live: the published index, the checkpoint's index, and the state file that is committed
  // on main whether the gate passed or refused. The state file is the one that survives a refusal, which is the only
  // case the counter exists for (automation agent, 29 Dec 2026).
  const records = [attemptRecord(day, published), attemptRecord(day, checkpoint), stateRecord(day, state)].filter(Boolean);
  if (!records.length) return 0;

  // The later record is the one that knows about the most recent attempt; the other may be a stale copy.
  let best = records[0];
  for (const record of records) {
    const at = Date.parse(record.lastAt || "");
    const bestAt = Date.parse(best.lastAt || "");
    if (Number.isFinite(at) && (!Number.isFinite(bestAt) || at > bestAt)) best = record;
  }

  const lastAt = Date.parse(best.lastAt || "");
  // A record with no readable time cannot hold a day: the door opens rather than stays shut.
  if (!Number.isFinite(lastAt)) return 0;

  const ageHours = (now - lastAt) / 3600000;
  if (ageHours > windowHours) return 0;
  return Number(best.attempts || 0);
}

// A day the source closed the door on for a whole read is blocked for the rest of that Cairo day, and the clock does
// not dispatch it again until tomorrow (main, 29 Dec 2026: «الرفض الكامل ... يوقف أى dispatch لبقية اليوم», and «المحاولة
// اللى كلها ٥٠٠ مش محاولة، هى فشل واحد»). Without this the clock spent five runs on 29 December asking a source that
// answered 500 to every pair - the count is what stops a SHORT day, it was never meant to be the thing that stops a
// closed one.
//
// The block expires by itself: `blocked.day` is the Cairo date it was set on, so the first tick after midnight (and the
// clock does not read before 02:30Z) is the probe that asks the source whether it has opened.
export function blockedFor(day, { published = null, checkpoint = null, state = null, today = null } = {}) {
  const records = [stateRecord(day, state), attemptRecord(day, checkpoint), attemptRecord(day, published)].filter(Boolean);
  for (const record of records) {
    const blocked = record.blocked;
    if (!blocked || typeof blocked !== 'object') continue;
    // A block with no day is a block that never expires, which is a day written off. It is ignored rather than obeyed.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(blocked.day || ''))) continue;
    if (today && String(blocked.day) !== String(today)) continue;
    return blocked;
  }
  return null;
}

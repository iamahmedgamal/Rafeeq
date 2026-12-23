import io

# --- 1. The index carries the moment the last read finished, in one field.
p = 'scripts/transport-fetch.mjs'
s = io.open(p, encoding='utf-8').read()
anchor = """  meta.trainsNote =
    `قطارات: ${trainText}. كل سِت بيسمّي ملفاته وصفوفه، والهيدر بيوصف أحدث يوم محمول (${meta.travelDateTrains}).`;"""
assert s.count(anchor) == 1
addition = anchor + """
  // 23 Dec 2026: the refresh can stop without an error - a missed dispatch, a dead scheduler - and until now the only
  // sign was a day that stayed the same. This is the sign in the product: the moment the last read finished, taken from
  // the sets themselves (never typed), so a screen can say "these numbers are 27 hours old" instead of showing an old
  // day as if it were today's.
  const readStamps = [
    ...busDays.map(day => index?.buses?.sets?.[day]?.readFinishedAt),
    ...trainDays.map(day => index?.meta?.sets?.trainsByDate?.[day]?.readFinishedAt),
  ].map(value => String(value || '')).filter(Boolean).sort()
  meta.readFinishedAt = readStamps.length ? readStamps[readStamps.length - 1] : '';"""
io.open(p, 'w', encoding='utf-8').write(s.replace(anchor, addition, 1))

# --- 2. The reader decides staleness from that field, at read time.
p = 'src/utils/transportPriceDates.js'
s = io.open(p, encoding='utf-8').read()
anchor2 = "export function openDayFor (days, today = todayCairo()) {"
assert s.count(anchor2) == 1
addition2 = """// How old the newest read in the file is, in hours, and whether that is old enough to say so on the screen. The index
// carries meta.readFinishedAt (written by refreshIndexNotes from the sets themselves). Twenty-six hours is one missed
// nightly read plus slack: the read runs at 00:35 Cairo and takes about ninety minutes, so a healthy file is never more
// than about a day old, and a second missed night is not something to present as current.
export const STALE_READ_HOURS = 26

export function readAgeHours (index, now = Date.now()) {
  const stamp = Date.parse(String(index?.meta?.readFinishedAt || ''))
  if (!Number.isFinite(stamp)) return null
  const hours = (now - stamp) / 3600000
  return Number.isFinite(hours) ? hours : null
}

export function readIsStale (index, now = Date.now()) {
  const hours = readAgeHours(index, now)
  return hours !== null && hours > STALE_READ_HOURS
}

"""
s = s.replace(anchor2, addition2 + anchor2, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('patched')

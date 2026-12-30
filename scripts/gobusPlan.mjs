// How Go Bus is asked: how fast, and which pairs first.
//
// Measured on 30 Dec 2026 against go-bus.com, about 150 requests from one browser. The site lets roughly fourteen
// requests through, then answers HTTP 500 to EVERYTHING for about sixty seconds counted from the moment it closed, then
// lets another fourteen through. A pair that «failed» answers 200 in a quarter of a second when it is asked calmly.
// So the 10% of pairs every read reported as unanswered were never broken pairs: the read ran at 400 ms, two at a time,
// and spent its three attempts (2, 8 and 30 seconds) inside the closed minute.
//
// Two rules follow. The gate keeps the read under the limit, and when the site closes anyway the read waits the minute
// out before asking the same pair again. And because twelve a minute cannot walk 3,250 pairs in a night, the pairs that
// are known to carry trips are asked first, and the rest are explored a slice a day.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const GOBUS_PER_MINUTE = 12
export const GOBUS_WINDOW_MS = 60_000
export const GOBUS_PAUSE_MS = 61_000
// How many days it takes to have asked every pair that has never carried a trip.
export const GOBUS_EXPLORE_DAYS = 14

/**
 * A gate in front of one source. `take()` resolves when the next request may leave; `answered(ok)` reports what came
 * back. A server error closes the gate for the pause - but only once per closing: if the first request after a full
 * pause fails too, it is that pair (or a site that is down) and another minute would buy nothing, so the caller's own
 * retry ladder decides from there.
 */
export function createGate ({
  perWindow = GOBUS_PER_MINUTE, windowMs = GOBUS_WINDOW_MS, pauseMs = GOBUS_PAUSE_MS,
  now = Date.now, sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
} = {}) {
  let sent = []
  let closedUntil = 0
  let provenSincePause = true
  let line = Promise.resolve()
  let pauses = 0
  const takeOne = async () => {
    for (;;) {
      const at = now()
      sent = sent.filter(t => at - t < windowMs)
      const wait = Math.max(closedUntil - at, sent.length >= perWindow ? sent[0] + windowMs - at : 0)
      if (wait <= 0) { sent.push(at); return }
      await sleep(wait)
    }
  }
  return {
    take () { const turn = line.then(takeOne); line = turn.catch(() => {}); return turn },
    answered (ok) {
      if (ok) { provenSincePause = true; return }
      if (!provenSincePause) return
      provenSincePause = false
      closedUntil = now() + pauseMs
      pauses += 1
    },
    get pauses () { return pauses }
  }
}

/** `from-to` ids that have carried a trip: the committed list, plus every pair the day files on disk hold now. */
export function knownGoBusPairs ({ seedFile = null, busDir = null } = {}) {
  const known = new Set()
  try {
    const seed = JSON.parse(readFileSync(seedFile || new URL('./data/gobus-known-pairs.json', import.meta.url), 'utf8'))
    for (const [from, list] of Object.entries(seed?.from || {})) for (const to of list) known.add(`${from}-${to}`)
  } catch {}
  // A pair found by exploring is in that day's files, and that day is still on disk when the next one is read, so a
  // discovery carries itself forward without a file of its own to commit.
  if (busDir) {
    let names = []
    try { names = readdirSync(busDir) } catch { names = [] }
    for (const name of names) {
      if (!name.endsWith('.json') || !/go-?bus/i.test(name)) continue
      try {
        for (const row of JSON.parse(readFileSync(join(busDir, name), 'utf8'))) {
          const m = /^gobus-(\d+)-(\d+)-\d{4}-/.exec(String(row?.id || ''))
          if (m) known.add(`${m[1]}-${m[2]}`)
        }
      } catch {}
    }
  }
  return known
}

const slotOf = (from, to, days) => {
  let h = 7
  for (const c of `${from}-${to}`) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % days
}

/**
 * The pairs of one pass, in the order they are asked. Known pairs first, then - marked `explore` - the others: all of
 * them when `everything` is set (a repair of a few origins), otherwise the slice that belongs to this date.
 */
export function planGoBusPairs ({ fromStations, toStations, known, date, everything = false, days = GOBUS_EXPLORE_DAYS }) {
  const first = []
  const rest = []
  const today = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) % days
  for (const a of fromStations) for (const b of toStations) {
    if (a.id === b.id) continue
    if (known.has(`${a.id}-${b.id}`)) first.push({ a, b, explore: false })
    else if (everything || slotOf(a.id, b.id, days) === today) rest.push({ a, b, explore: true })
  }
  return [...first, ...rest]
}

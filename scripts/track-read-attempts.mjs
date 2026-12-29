// How many times a travel day has been read, and which origins still did not answer.
//
// The deadlock this file exists for: a day is only `complete` when every baseline origin has rows. One origin that
// never answers - Porto South Beach went through two whole reads without a row - keeps the day `complete:false`
// forever, so the clock keeps calling it owed and re-reads it every tick. A single silent operator would then lock
// the queue and starve every day behind it, which is worse than a day that arrives late.
//
// So each day carries a count. After MAX_ATTEMPTS the day is accepted short: it stays published with
// `complete:false`, the origins that never answered are written beside it, and the clock stops calling it owed. The
// app then shows the day with the "short" state instead of showing nothing, and the next day reads normally.
//
// The count resets when the baseline itself changes - a new origin in `meta.busesBaseline.origins` means the day has
// never been read against the full list, so it earns a fresh cycle. That is the only thing that re-opens a day.
//
// Run: node scripts/track-read-attempts.mjs --day 2026-12-29 [--write]
import fs from 'node:fs'
import { readState, writeState, STATE_PATH } from './transportStateFile.mjs'

export const MAX_ATTEMPTS = 3

const cairoToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const file = arg('--file', 'public/data/transport-prices.index.json')
const write = process.argv.includes('--write')
const stateFile = arg('--state-file', STATE_PATH)
const keep = Number(arg('--keep', 14))
// What the train read did this run: `merged`, `missing` or empty when the run never asked for trains (a buses-only or
// an operator-filtered repair). Recorded beside the bus count so a day cannot be called whole while one half never ran.
const trainsState = String(arg('--trains-state', '') || '')   // how many day entries to keep in the map

const index = JSON.parse(fs.readFileSync(file, 'utf8'))
const meta = index.meta || (index.meta = {})
const buses = meta?.sets?.busesByDate || {}
const baseline = Array.isArray(meta?.busesBaseline?.origins) ? meta.busesBaseline.origins : []
const day = arg('--day', Object.keys(buses).sort().pop() || '')

if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
  console.log(JSON.stringify({ ok: false, reason: 'no day to track', day }))
  process.exit(0)
}

const attempts = (meta.readAttempts && typeof meta.readAttempts === 'object' && !Array.isArray(meta.readAttempts)) ? meta.readAttempts : {}
const previous = attempts[day] && typeof attempts[day] === 'object' ? attempts[day] : null
const baselineSize = baseline.length

// A baseline that changed since the last read is a different question, so the day starts a new cycle.
const reset = previous && Number(previous.baselineSize) !== baselineSize
const count = reset ? 0 : Number(previous?.attempts || 0)

// Which baseline origins have no rows on that day. A day that is not in the index has answered nothing at all, so
// every baseline origin is missing - that is the honest reading of "the read did not land".
const record = buses[day] || null
const present = new Set((record?.origins || []).map((o) => String(o?.origin || '').trim()).filter(Boolean))
const missing = baseline.filter((name) => !present.has(String(name).trim()))

// A refusal is the source's answer, not our failure. main, 28 Dec 2026: «الرفض من المصدر مايستهلكش محاولة» - a day
// that Go Bus closed the door on must not be accepted short because of it, and the reason is written where a person
// reading the index can find it.
const refusedBy = Object.entries(meta?.sources?.[day] || {})
  .filter(([, mark]) => mark && mark.refused)
  .map(([key, mark]) => ({ operator: key, why: String(mark.refused?.why || ''), at: String(mark.refused?.at || mark.at || '') }))
// A refusal that brought nothing back is not a read of the day at all: it is the source saying no. It does not move the
// counter, and it stops the clock for the rest of the Cairo day (main, 29 Dec 2026: «الرفض الكامل مايزودش العدّاد،
// ويعلّم اليوم blocked، ويوقف أى dispatch لبقية اليوم» و«المحاولة اللى كلها ٥٠٠ مش محاولة، هى فشل واحد»).
//
// A refusal that still brought rows is a partial read: the rows that came back are kept and the read counts as an
// attempt, because the source did answer something and the day's shape can still change. Before this the refusal flag
// alone held the counter back, so a day whose one operator refused a fifth of its pairs sat at "1 of 3" while five
// runs went at it.
const rowsThisRead = Number(record?.rows ?? record?.total ?? 0)
const refusedAll = refusedBy.length > 0 && rowsThisRead === 0
const blocked = refusedAll
  ? { day: cairoToday(), at: new Date().toISOString(), why: `every request this read made was refused: ${refusedBy.map((r) => r.operator).join(', ')}` }
  : null

const next = {
  // Not incremented on a refusal: the day is still owed, and it is owed to the source, not to us.
  attempts: refusedAll ? count : count + 1,
  ...(refusedBy.length ? { lastRefusal: refusedBy[0] } : {}),
  ...(blocked ? { blocked } : {}),
  lastAt: new Date().toISOString(),
  baselineSize,
  // 29 Dec 2026 (main): the record carried three numbers that disagreed - 44 present, 103 baseline, missingCount 48 and
  // 40 names - because the list was cut to 40 and the count was not, and nothing said how many present origins the
  // baseline does not know. One set now produces all of them: `missing` IS the list, `missingCount` IS its length, and
  // `presentInBaseline + missingCount = baselineSize` by construction. A sentence cannot contradict its own numbers
  // when they come from the same set.
  missing,
  missingCount: missing.length,
  presentInBaseline: baseline.length - missing.length,
  presentCount: present.size,
  // The day is whole only when both halves finished: a bus day read end to end with no train set is not complete.
  complete: record?.complete === true && trainsState !== 'missing',
  rows: Number(record?.rows ?? record?.total ?? 0),
  ...(trainsState ? { trains: { state: trainsState, at: new Date().toISOString() } } : {})
}

// Keep the map small: the newest days only.
const ordered = Object.keys(attempts).filter((d) => d !== day).sort().slice(-keep)
const kept = {}
for (const d of ordered) kept[d] = attempts[d]
kept[day] = next
meta.readAttempts = kept

if (write) fs.writeFileSync(file, JSON.stringify(index, null, 1) + '\n')

// The same entry goes to the state file, which is committed on main whether the gate passed or refused the day.
// Without this the counter only ever reached `transport-data`, and the clock - which reads what main serves - never
// saw an attempt at all (automation agent, 29 Dec 2026: `readAttempts` was empty in the published index after twenty
// refused runs).
if (write) {
  const state = readState(stateFile)
  state.days = { ...state.days, [day]: next }
  state.todayCairo = cairoToday()
  writeState(state, stateFile)
}

// `acceptedShort` is a fact about the CLOCK, not about the day: .github/workflows/transport-clock.yml is what reads the
// count and refuses to dispatch a day at or over the cap (`attemptsForDay(day) >= MAX_ATTEMPTS` -> "never published
// after the cap"). Nothing in the read path consults it, so a dispatch sent straight at the workflow - which is how the
// 29 December runs were started while the clock's own cron was stalled - reads the day again and the number keeps
// climbing past its cap (29 Dec 2026: attempts 7, cap 3). The field is kept because the clock's message uses that word;
// whoever dispatches by hand is the one bypassing it.
console.log(JSON.stringify({
  day,
  reset,
  // Named for what they are (main, 29 Dec 2026): `runsTried` is how many runs tried this day, `clockCap` is the number
  // of them after which the clock stops dispatching it. `attempts`/`maxAttempts` read as "7 of 3", which is a sentence
  // nobody can act on.
  runsTried: next.attempts,
  clockCap: MAX_ATTEMPTS,
  acceptedShort: next.attempts >= MAX_ATTEMPTS,
  complete: next.complete,
  rows: next.rows,
  missingCount: next.missingCount,
  missingSample: next.missing.slice(0, 8),
  trains: trainsState || null,
  written: write
}))

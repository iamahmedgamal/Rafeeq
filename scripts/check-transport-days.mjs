// The backstop that has no repair in it: does the site actually serve today and tomorrow?
//
// 28 Dec 2026 (Ahmed, through main): the transport has to run for years without anyone opening anything, so there are
// two belts — the nightly clock, and this. It reads the index the site serves, the one a person's phone reads, and it
// fails loudly when tomorrow is missing or a day between today and tomorrow has vanished. It never repairs anything:
// a guard that quietly fixes what it finds is a guard nobody hears, and the repair already has a path of its own.
//
// The check is a pure function of the index and the two dates, so the number in the report is the number tested.
export const DAY_MS = 86400000

export function cairoToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/**
 * The rows a set carries, whichever field its kind uses.
 *
 * A train set carries `rows`; a bus set carries `total` (scripts/dayBaseline.mjs rowsOf, busCompleteness.mjs). Reading
 * only `rows` made this guard report "the set has no rows" for 2026-12-28 while the set held 996 of them over 103
 * origins, and printed `2026-12-28=0` in the same line - a brand-new guard failing on its own field name (28 Dec 2026,
 * its first ever run).
 */
export function dayRowCount(set) {
  return Number(set?.rows ?? set?.total) || 0
}

/**
 * What the index is missing for the days that matter. `days` is what the check looked at; `problems` is what it found,
 * each with the kind of gap so the message can name it instead of saying "something is wrong".
 */
export function transportDayGaps(index, { today, days = 2 } = {}) {
  const wanted = Array.from({ length: days }, (_, i) => addDays(today, i))
  const problems = []
  for (const kind of ['buses', 'trains']) {
    const sets = index?.[kind]?.sets || {}
    const dates = Array.isArray(index?.[kind]?.dates) ? index[kind].dates : Object.keys(sets)
    for (const day of wanted) {
      // A day the train read recorded as `notApplicable` cannot have a train set, and saying so is the record's job
      // (main, 29 Dec 2026: «الحارس اللى بيبلّغ فجوة مش موجودة أسوأ من حارس ساكت»). ENR answers only travel dates after
      // the day it is asked, so a day read on its own day has no train half - on 29 December this guard reported
      // `trains 2026-12-29: no set for this day` while meta.trainReads held the reason, written at 08:16Z.
      // `missing` is NOT exempt: that is a read that could have brought trains and did not.
      if (kind === 'trains' && index?.meta?.trainReads?.[day]?.state === 'notApplicable') continue
      if (!sets[day]) { problems.push({ kind, day, why: 'no set for this day' }); continue }
      const rows = dayRowCount(sets[day])
      if (rows <= 0) problems.push({ kind, day, why: 'the set has no rows' })
      if (!dates.includes(day)) problems.push({ kind, day, why: 'the set exists but the index does not list the day' })
    }
    // A day that has already passed and is still listed is not a gap; a hole between today and tomorrow is.
    for (const day of dates) {
      if (day > wanted[wanted.length - 1] || day < today) continue
      if (!wanted.includes(day)) problems.push({ kind, day, why: 'the index lists a day the check did not ask for' })
    }
  }
  return { today, wanted, problems, checked: wanted.length * 2 }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  const url = process.env.TRANSPORT_INDEX_URL || 'https://rafeeq-eg.pages.dev/data/transport-prices.index.json'
  const today = cairoToday()
  let index
  try {
    const response = await fetch(url, { headers: { 'cache-control': 'no-cache' } })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    index = await response.json()
  } catch (error) {
    console.error(`::error::the transport index could not be read from ${url} (${error?.message || error}), so nothing can be said about today or tomorrow.`)
    process.exit(1)
  }
  const { wanted, problems } = transportDayGaps(index, { today, days: 2 })
  for (const problem of problems) console.error(`::error::${problem.kind} ${problem.day}: ${problem.why}`)
  const summary = ['buses', 'trains'].map((kind) => {
    const sets = index?.[kind]?.sets || {}
    return `${kind}: ${wanted.map((day) => `${day}=${dayRowCount(sets[day])}`).join(' · ')}`
  })
  console.log(`transport guard · Cairo today ${today} · ${summary.join(' | ')}`)
  if (problems.length) {
    // The days it names are the days that have a gap, not every day it looked at: the first run said "the site is not
    // serving 2026-12-28 and 2026-12-29" while 2026-12-28 was being served with 996 rows over 103 origins.
    const gapped = [...new Set(problems.map(problem => problem.day))].sort()
    console.error(`::error::${problems.length} gap(s): the site is not serving ${gapped.join(' and ')}. Nothing was repaired here - run the read and say so.`)
    process.exit(1)
  }
  console.log(`transport guard: ${wanted.join(' and ')} are both served, buses and trains.`)
}

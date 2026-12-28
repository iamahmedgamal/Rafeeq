// The card bank's health: does every day ahead have a card whose words we hold, and is it a different card every day?
//
// 28 December 2026 (main): the bank is a year from the day it was built, so the question is not "is there a card
// today" but "are the 365 days ahead covered, and does any day repeat another". A day inside the bank with no row, a
// row whose text is missing, a hadith the bank does not hold, or a card that appears twice are all real gaps and exit
// 1. A day before the bank starts is not a gap in the bank: the bundled deck serves it, and the report says so
// instead of pretending.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'))

export function cairoToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number)
  const at = new Date(Date.UTC(y, m - 1, d + n))
  return at.toISOString().slice(0, 10)
}

/** What the next `days` days look like against the bank. Pure, so the number in the report is the number tested. */
export function cardBankHealth({ calendar, hadith, from, days = 30 }) {
  const byDate = new Map(calendar.days.map((row) => [row.date, row]))
  const hadithNumbers = new Set(hadith.entries.map((entry) => entry.number))
  const covered = []
  const missing = []
  const before = []
  // The card a row stands for: a verse by surah and ayah, a hadith by number. Two days with the same key are the same
  // card twice, which is the thing this report exists to catch.
  const keyOf = (row) => (row.kind === 'ayah' ? `ayah:${row.surah}:${row.ayah}` : row.kind === 'hadith' ? `hadith:${row.ref}` : `unknown:${row.date}`)
  const firstSeen = new Map()
  const duplicates = []
  const start = calendar.startsOn || calendar.days[0].date
  for (let i = 0; i < days; i += 1) {
    const date = addDays(from, i)
    const row = byDate.get(date)
    if (!row) { (date < start ? before : missing).push({ date, why: 'no row in the bank' }); continue }
    if (row.kind === 'ayah') {
      if (!String(row.body || '').trim()) { missing.push({ date, why: 'the verse has no text' }); continue }
    } else if (row.kind === 'hadith') {
      if (!hadithNumbers.has(row.ref)) { missing.push({ date, why: `Bukhari ${row.ref} is not in the hadith bank` }); continue }
    } else {
      missing.push({ date, why: `unknown kind ${row.kind}` })
      continue
    }
    const key = keyOf(row)
    if (firstSeen.has(key)) {
      duplicates.push({ date, why: `the same card as ${firstSeen.get(key)}`, key })
      missing.push({ date, why: `the same card as ${firstSeen.get(key)}` })
      continue
    }
    firstSeen.set(key, date)
    covered.push(date)
  }
  return { from, days, covered: covered.length, missing, duplicates, beforeBank: before, bankStart: start, bankYear: calendar.year }
}

if (process.argv[1] && process.argv[1].endsWith('check-card-bank.mjs')) {
  const report = cardBankHealth({
    calendar: read('src/data/calendarBank2027.json'),
    hadith: read('src/data/hadithSources.json'),
    from: cairoToday(),
    days: Number(process.env.CARD_BANK_DAYS || 365),
  })
  console.log(`card bank: ${report.covered} of ${report.days} days ahead are covered (bank starts ${report.bankStart})`)
  for (const gap of report.missing) console.log(`  MISSING ${gap.date}: ${gap.why}`)
  for (const gap of report.duplicates) console.log(`  REPEATED ${gap.date}: ${gap.why}`)
  if (report.beforeBank.length) console.log(`  before the bank starts (the bundled deck serves these): ${report.beforeBank.map((x) => x.date).join(', ')}`)
  process.exit(report.missing.length ? 1 : 0)
}

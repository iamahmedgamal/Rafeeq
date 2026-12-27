// The card bank's health: does every day ahead have a card whose words we hold?
//
// 27 December 2026 (main): the bank was rebuilt for a full year, so the question is no longer "is there a card
// today" but "how many days ahead are covered, and which ones are not". A day inside the bank's own year that has no
// row, or a row whose text is missing, is a real gap and exits 1. A day before the bank's year is not a gap in the
// bank: the bundled deck serves it, and the report says so instead of pretending.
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
  for (let i = 0; i < days; i += 1) {
    const date = addDays(from, i)
    const row = byDate.get(date)
    if (!row) { (date < calendar.days[0].date ? before : missing).push({ date, why: 'no row in the bank' }); continue }
    if (row.kind === 'ayah') {
      if (!String(row.body || '').trim()) missing.push({ date, why: 'the verse has no text' })
      else covered.push(date)
      continue
    }
    if (row.kind === 'hadith') {
      if (!hadithNumbers.has(row.ref)) missing.push({ date, why: `Bukhari ${row.ref} is not in the hadith bank` })
      else covered.push(date)
      continue
    }
    missing.push({ date, why: `unknown kind ${row.kind}` })
  }
  return { from, days, covered: covered.length, missing, beforeBank: before, bankYear: calendar.year }
}

if (process.argv[1] && process.argv[1].endsWith('check-card-bank.mjs')) {
  const report = cardBankHealth({
    calendar: read('src/data/calendarBank2027.json'),
    hadith: read('src/data/hadithSources.json'),
    from: cairoToday(),
    days: Number(process.env.CARD_BANK_DAYS || 30),
  })
  console.log(`card bank: ${report.covered} of ${report.days} days ahead are covered (bank year ${report.bankYear})`)
  for (const gap of report.missing) console.log(`  MISSING ${gap.date}: ${gap.why}`)
  if (report.beforeBank.length) console.log(`  before the bank's year (the bundled deck serves these): ${report.beforeBank.map((x) => x.date).join(', ')}`)
  process.exit(report.missing.length ? 1 : 0)
}

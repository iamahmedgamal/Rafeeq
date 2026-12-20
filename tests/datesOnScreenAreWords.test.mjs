import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = nativeFilePath(new URL('..', import.meta.url))

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name)
    if (entry.isDirectory()) walk(rel, out)
    else if (/\.(jsx|js)$/.test(entry.name)) out.push(rel)
  }
  return out
}

// A day a reader sees is written in words: 9 ديسمبر 2026, not 09/12/2026. The machine keeps yyyy-mm-dd; only the
// printing changes. Numbers stay in three places, and each one is named here with the reason it stays:
//   - the admin dashboard, where staff scan a column of dates by eye and want them aligned;
//   - a date field, where a typed day has to look like what was typed (maskDmy/dmyToIso are separate functions and
//     never match this scan);
//   - the few sentences below that talk about a journey or a read day the reader picked.
// Adding a file here is a decision, not a shortcut: say why in the entry.
const ALLOWED = new Map([
  ['src/utils/dateFormat.js', 'the formatters themselves']
])

// A comment never reaches the reader, so the scan reads the code without them.
const withoutComments = src => src.split('\n').filter(line => {
  const s = line.trimStart()
  return !(s.startsWith('//') || s.startsWith('*') || s.startsWith('/*'))
}).join('\n')

const isAdmin = file => /(^|\/)admin\//.test(file) || /(^|\/)Admin[A-Za-z]*\.(jsx|js)$/.test(file)

// A day printed as numbers can arrive two ways: the formatter called, dmy(x), or the formatter handed over as a
// value, map(dmy), => dmy, = dmy, ? dmy : dmy. The second way slipped through a scan that only looked for the call
// and left a whole branch of the trains screen printing 23/11/2026. Both ways fail here, and the message names the
// file, the line and the line's text so the fix takes a minute.
const DAY_PRINTING = [
  /(?<![A-Za-z])(?:dmy|isoToDmy)\s*\(/,
  /\.map\(\s*(?:dmy|isoToDmy)\s*\)/,
  /=>\s*(?:dmy|isoToDmy)\b(?!\s*\()/,
  /=\s*(?:dmy|isoToDmy)\b(?!\s*\()/,
  /[?:,]\s*(?:dmy|isoToDmy)\b(?!\s*\()/,
  // A day assembled by hand out of the ISO parts prints numbers just as surely as a formatter call does:
  // checkedAt.split('-').reverse().join('/') on the bill calculator printed 09/12/2026 with no formatter in sight.
  // Ahmed, 9 Dec.
  /\.split\(\s*['"`]-['"`]\s*\)\s*\.reverse\(\)\s*\.join\(\s*['"`][/.\-]['"`]\s*\)/
]

// The day-assembly form is new, so the screens that still do it are named here with the reason and the owner,
// the same way the isoToDmy backlog is named. A file that stops printing numbers must leave this map, so the
// backlog cannot go stale and cannot quietly hold a clean file.
const DAY_ASSEMBLY_BACKLOG = new Map([
  ['src/utils/enrDay.js', 'cairoReadStamp still builds dd/mm/yyyy · HH:MM; the trains patch moved the board to cairoReadWords, so this stamp is unused and goes with the trains work']
])

test('no screen prints a day as numbers', () => {
  const hits = []
  for (const file of walk('src')) {
    if (isAdmin(file)) continue
    if (ALLOWED.has(file)) continue
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
    src.split('\n').forEach((rawLine, i) => {
      const start = rawLine.trimStart()
      if (start.startsWith('//') || start.startsWith('import ')) return
      // dmyToIso(isoToDmy(x)) === x is a round-trip check, never a day on a screen.
      const line = rawLine.replace(/dmyToIso\(isoToDmy\(/g, ' ')
      if (DAY_PRINTING.some(re => re.test(line))) hits.push({ file, at: file + ':' + (i + 1) + '  ' + rawLine.trim().slice(0, 120) })
    })
  }
  const offenders = hits.filter(hit => !DAY_ASSEMBLY_BACKLOG.has(hit.file)).map(hit => hit.at)
  assert.deepEqual(offenders, [], 'these lines print a day as numbers instead of words:\n  ' + offenders.join('\n  '))
  for (const [file, reason] of DAY_ASSEMBLY_BACKLOG) {
    assert.ok(hits.some(hit => hit.file === file), `${file} no longer prints a day as numbers, so drop it from the backlog (${reason})`)
  }
})

test('every exception is still an exception, so the list cannot go stale', () => {
  for (const [file, reason] of ALLOWED) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
    assert.match(src, /(?<![A-Za-z])dmy\(/, `${file} no longer prints a day as numbers, so drop its exception (${reason})`)
  }
})

// A day typed into the copy itself reaches the reader exactly like a formatted one, so the data behind these two
// screens holds words too: «اتقرأ 22 نوفمبر 2026», not 22/11/2026. The rest of the corpus has its own numbers and is
// a separate decision, so only the files named here are held to it. Ahmed, 9 Dec.
test('the copy that fills the embassy and school screens holds no day as numbers', () => {
  const dayAsNumbers = /(?<![\d/])\d{1,2}\/\d{1,2}\/20\d{2}(?![\d/])/g
  for (const file of ['src/data/embassyChecks.js', 'src/data/schoolFlows.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
    const days = src.match(dayAsNumbers) || []
    assert.deepEqual(days, [], `${file} prints a day as numbers inside its own copy: ${days.join(', ')}`)
  }
})

// The copy that lives in src/data reaches the reader as-is, so a day typed into it reads exactly like a formatted
// one. Every file below is a batch still to come, named with the reason it is still numeric; a file that becomes
// clean must leave this list, so the backlog cannot go stale. Ahmed, 9 Dec: one patch per group.
const DATA_BACKLOG = new Map([])

const dayAsNumbers = /(?<![\d/])\d{1,2}\/\d{1,2}\/20\d{2}(?![\d/])/g

function walkData(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name)
    if (entry.isDirectory()) walkData(rel, out)
    else if (/\.(jsx|js|json)$/.test(entry.name)) out.push(rel)
  }
  return out
}

const globToRegExp = glob => new RegExp('^' + glob.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$')

// Row files are data, not copy. A transport chunk holds ISO days the components format with arDate before anything is
// printed, and its sourceUrl is the operator's own query - `tripDate=20/12/2026` is a parameter, not a day on a screen.
// Scanning those files measured the URL: 104 bus chunks failed this check on 20 Dec 2026 and every hit was a sourceUrl.
// The rule below is about copy that reaches a reader as written (the embassy and school flows), so it holds those
// modules and leaves the rows to the screens that format them.
const isRowFile = file => file.startsWith('src/data/transportPrices/')

test('src/data copy that still prints days as numbers is only the named backlog', () => {
  const offenders = walkData('src/data').filter(file => {
    if (isRowFile(file)) return false
    const src = withoutComments(fs.readFileSync(path.join(ROOT, file), 'utf8'))
    return (src.match(dayAsNumbers) || []).length > 0
  })
  const patterns = [...DATA_BACKLOG.keys()].map(globToRegExp)
  const unlisted = offenders.filter(file => !patterns.some(re => re.test(file)))
  assert.deepEqual(unlisted, [], 'these data files print a day as numbers and are not in the backlog: ' + unlisted.join(', '))
  for (const [glob, reason] of DATA_BACKLOG) {
    const re = globToRegExp(glob)
    assert.ok(offenders.some(file => re.test(file)), `${glob} holds no day as numbers any more, so drop it from the backlog (${reason})`)
  }
})

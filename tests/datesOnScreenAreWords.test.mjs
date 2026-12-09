import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname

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
  ['src/utils/dateFormat.js', 'the formatters themselves'],
  ['src/utils/readAge.js', 'a read day that travels with its age: «09/12/2026، قبل يومين»'],
  ['src/utils/routePrice.js', 'a fare sentence about the journey day the reader picked'],
  ['src/utils/enrSample.js', 'train sample sentences about the journey and read days they quote']
])

// A comment never reaches the reader, so the scan reads the code without them.
const withoutComments = src => src.split('\n').filter(line => {
  const s = line.trimStart()
  return !(s.startsWith('//') || s.startsWith('*') || s.startsWith('/*'))
}).join('\n')

const isAdmin = file => /(^|\/)admin\//.test(file) || /(^|\/)Admin[A-Za-z]*\.(jsx|js)$/.test(file)

test('no screen prints a day as numbers', () => {
  const offenders = []
  for (const file of walk('src')) {
    if (isAdmin(file)) continue
    if (ALLOWED.has(file)) continue
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
    if (/(?<![A-Za-z])dmy\(/.test(src)) offenders.push(file)
  }
  assert.deepEqual(offenders, [], 'these files print a day as numbers instead of words: ' + offenders.join(', '))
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
const DATA_BACKLOG = new Map([
  ['src/data/services.js', 'service verdicts and notes still print days as numbers'],
  ['src/data/boycottBrandReference.js', 'owner-ruling notes still print days as numbers'],
  ['src/data/transportPrices/bus/*.json', 'bus price rows still print days as numbers'],
])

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

test('src/data copy that still prints days as numbers is only the named backlog', () => {
  const offenders = walkData('src/data').filter(file => {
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

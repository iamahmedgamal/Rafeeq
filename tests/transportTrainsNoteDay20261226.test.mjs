// 26 Dec 2026: the trains note named one day and counted another. `meta.travelDateTrains` is the day the section
// OPENS (today when today is held); the rows, the origin count and the read date came from the NEWEST day. On a tree
// holding the 26th and the 27th the sentence read «أحدث يوم 2026-12-26: 19913 صفًّا» - the 27th's row count under the
// 26th's date, while the 26th held 19,879. The whole clause takes the newest day now, because that is what the words
// say. Found by running scripts/refresh-index-scalars.mjs on the committed index: it rewrote the note.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { refreshIndexNotes } from '../scripts/transport-fetch.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const OPEN_DAY = '2026-12-26'
const NEWEST_DAY = '2026-12-27'
const train = (day, fetchedAt, rows) => ({
  travelDate: day, fetchedAt, fetchedFrom: fetchedAt, fetchedTo: fetchedAt, complete: true, rows, total: rows,
  files: [{ name: `train-${day}.json`, originAr: 'station', origin: 'STATION', rows, sha256: 'b'.repeat(64) }],
})

function index() {
  return {
    meta: {
      travelDateBuses: OPEN_DAY,
      travelDateTrains: OPEN_DAY,
      sets: {
        buses: {}, busesByDate: {},
        trainsByDate: { [OPEN_DAY]: train(OPEN_DAY, '2026-12-25', 19879), [NEWEST_DAY]: train(NEWEST_DAY, '2026-12-26', 19913) },
      },
    },
    buses: { dates: [], sets: {}, total: 0 },
    // The published origin list belongs to the opening day, so a note that took its count from here would mix days too.
    trains: { dates: [OPEN_DAY, NEWEST_DAY], sets: {}, total: 0, note: 'x', origins: [{ origin: 'station', file: `train-${OPEN_DAY}.json`, rows: 19879, sha256: 'b'.repeat(64) }] },
  }
}

test('the trains note names one day and counts that day, not two', () => {
  const x = index()
  refreshIndexNotes(x)
  const note = x.trains.note
  assert.match(note, /أحدث يوم 2026-12-27/, 'the clause names the newest day')
  assert.ok(note.includes('19913'), 'and quotes the newest day’s rows: ' + note)
  assert.ok(!note.includes('19879'), 'no number from the other day sits in the same clause: ' + note)
  assert.ok(note.includes('39792'), 'the file total is still the sum over its days: ' + note)
  assert.ok(note.includes('قراءة 2026-12-26'), 'and the read date is the newest day’s read: ' + note)
})

test('the midnight step is idempotent: a second run on the same file changes nothing', () => {
  const dir = fs.mkdtempSync('/tmp/rfq-idempotent-')
  const file = dir + '/index.json'
  fs.copyFileSync(root + 'public/data/transport-prices.index.json', file)
  const run = () => JSON.parse(execFileSync(process.execPath, ['scripts/refresh-index-scalars.mjs', '--file', file], { cwd: root, encoding: 'utf8' }))
  run()
  const afterFirst = fs.readFileSync(file)
  const second = run()
  assert.equal(second.changed, false, 'the second run reported a change')
  assert.ok(afterFirst.equals(fs.readFileSync(file)), 'the file changed on the second run')
  fs.rmSync(dir, { recursive: true, force: true })
})

test('the meta note does not promise the newest day and then name another one', () => {
  // 26 Dec 2026: meta.trainsNote said «والهيدر بيوصف أحدث يوم محمول (2026-12-26)» while the 27th was held. The day is
  // the day the section opens on and it is correct; the words were the bug. They describe the rule now.
  const x = index()
  refreshIndexNotes(x)
  const note = x.meta.trainsNote
  assert.ok(note.includes(x.meta.travelDateTrains), 'the note does not name the day the section opens on')
  assert.doesNotMatch(note, /أحدث يوم محمول \(\d{4}-\d{2}-\d{2}\)/, 'the note claims the newest held day and names a day')
})

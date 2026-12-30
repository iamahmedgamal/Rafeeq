// A daily read that can be cut off without losing the day.
//
// Ahmed, 20 Dec 2026: the full read stays (no --limit, a narrow day is refused), but it must checkpoint after every
// operator and the next run must continue where the last one stopped instead of starting over. A run killed at the
// six-hour ceiling used to lose the whole day's read, because the files were only written at the very end.
import test from 'node:test'
import { defaultTravelDay } from '../scripts/dayRecords.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mergeWebSet, sourcesAlreadyRead, webChunkName } from '../scripts/transport-fetch.mjs'
import { cleanNameFor } from '../scripts/clean-chunk-file-names.mjs'
import { KNOWN_BUS_OPERATORS } from '../scripts/busOperators.mjs'

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
const origin = (operator, name, rows) => ({ operator, origin: name, file: `${operator}.json`, rows })

test('a chunk file is named for its operator, so two operators never write the same file', () => {
  const a = webChunkName('bus', '2026-12-20', 'gobus', 1)
  const b = webChunkName('bus', '2026-12-20', 'superjet', 1)
  assert.notEqual(a, b)
  assert.match(a, /^bus-1220-gobus-01\.json$/)
})

test('a chunk file name is one the app gate accepts: letters, digits and hyphens', () => {
  // 21 December shipped `bus-1221-Super Jet (Arab Union for Land Transport)-01.json`, the gate refused the name, and
  // the whole day never reached the app (Ahmed, 20 Dec 2026). The display name stays in the index; the file is slugged.
  const name = webChunkName('bus', '2026-12-21', 'Super Jet (Arab Union for Land Transport)', 1)
  assert.equal(name, 'bus-1221-super-jet-arab-union-for-land-transport-01.json')
  assert.match(name, /^[A-Za-z0-9][A-Za-z0-9.-]*\.json$/)
  for (const op of ['Go Bus', 'Blue Bus', 'Super Jet (Arab Union for Land Transport)', 'ENR']) {
    assert.match(webChunkName('bus', '2026-12-21', op, 7), /^[A-Za-z0-9][A-Za-z0-9.-]*\.json$/, op)
  }
  // The rename keeps the number it had, so a day's files stay in the order the writer wrote them.
  assert.equal(cleanNameFor('bus-1221-Go Bus-07.json', 'bus', '2026-12-21', 'Go Bus'), 'bus-1221-go-bus-07.json')
  assert.equal(cleanNameFor('bus-1219-01.json', 'bus', '2026-12-19', 'whatever'), 'bus-1219-whatever-01.json')
})

test('the day is merged, not replaced: the last operator does not erase the ones before it', () => {
  const index = { meta: {}, buses: { dates: [], total: 0, sets: {} }, trains: { total: 0, origins: [] } }
  mergeWebSet(index, 'bus', '2026-12-20', [origin('gobus', 'الجيزة', 40)], '2026-12-20')
  mergeWebSet(index, 'bus', '2026-12-20', [origin('superjet', 'الجيزة', 25)], '2026-12-20')
  const day = index.buses.sets['2026-12-20']
  assert.equal(day.origins.length, 2, 'the second operator replaced the first')
  assert.equal(day.total, 65)
  assert.equal(index.buses.total, 65)
  // A re-read of one operator replaces only its own rows.
  mergeWebSet(index, 'bus', '2026-12-20', [origin('superjet', 'الجيزة', 30)], '2026-12-20')
  assert.equal(index.buses.sets['2026-12-20'].total, 70)
  assert.equal(index.buses.sets['2026-12-20'].origins.length, 2)
})

test('the header names the day the section opens on, and width does not move it', () => {
  // 26 Dec 2026: one rule for meta.sets.buses.travelDate. It names the day the section opens on, from the same
  // defaultTravelDay() that sets meta.travelDateBuses, instead of the widest day (the rule before this) or the
  // baseline day (the rule in between). Width is a different question and it keeps its own field.
  const index = { meta: {}, buses: { dates: [], total: 0, sets: {} }, trains: { total: 0, origins: [] } }
  mergeWebSet(index, 'bus', '2026-12-19', [origin('gobus', 'الجيزة', 900), origin('superjet', 'الجيزة', 372)], '2026-12-19')
  mergeWebSet(index, 'bus', '2026-12-20', [origin('gobus', 'الجيزة', 40)], '2026-12-20')
  assert.equal(index.meta.sets.buses.travelDate, defaultTravelDay(Object.keys(index.buses.sets)))
  assert.equal(index.meta.sets.buses.travelDate, '2026-12-20', 'the newest held day is the day the section opens on')
  // The header carries that day's own read date: the check refuses a snapshot fetched after the day it names.
  assert.equal(index.meta.sets.buses.fetchedAt, '2026-12-20')
  // A wider older day does not take the header back: width is not the question this field answers.
  mergeWebSet(index, 'bus', '2026-12-19', [origin('superjet', 'الجيزة', 5000)], '2026-12-19')
  assert.equal(index.meta.sets.buses.travelDate, '2026-12-20', 'a wider older day took the header')
  assert.equal(index.meta.sets.buses.fetchedAt, '2026-12-20')
})

test('a run continues from the operators the index already holds for that day', () => {
  const index = { meta: { sources: { '2026-12-20': { gobus: { rows: 40, at: '2026-12-20', done: true } } } } }
  // `today` is the run's own day. It is passed explicitly here because the rule now needs it: a mark from another day
  // is not a reason to skip (main, 29 Dec 2026: «الصفوف اللي مصدرها اتقرا فى يوم تانى تتشال وتتسأل من جديد»), and a
  // test that relied on the default would pass only on the day it was written.
  assert.deepEqual(Object.keys(sourcesAlreadyRead(index, '2026-12-20', '2026-12-20')), ['gobus'])
  assert.deepEqual(Object.keys(sourcesAlreadyRead(index, '2026-12-20', '2026-12-21')), [], 'yesterday is asked again')
  assert.deepEqual(sourcesAlreadyRead(index, '2026-12-21'), {})
  assert.deepEqual(sourcesAlreadyRead(null, '2026-12-20'), {})
  // A checkpoint taken in the middle of an operator's read has rows but no `done`: the next run reads that operator
  // again rather than keeping half of it and calling the day read. (The rule changed on 20 Dec 2026, when a 5-minute
  // checkpoint on Super Jet would have marked 100 of its rows as the whole operator.)
  const partial = { meta: { sources: { '2026-12-20': { gobus: { rows: 40, at: '2026-12-20', done: true }, superjet: { rows: 100, at: '2026-12-20', done: false } } } } }
  assert.deepEqual(Object.keys(sourcesAlreadyRead(partial, '2026-12-20', '2026-12-20')), ['gobus'])
})

test('the read checkpoints after every operator and the job has its own ceiling', () => {
  const fetcher = read('scripts/transport-fetch.mjs')
  assert.match(fetcher, /await flush\(key\)/, 'the loop does not write after each operator')
  assert.match(fetcher, /await flush\("enr"\)/, 'the trains are not written when they finish')
  assert.match(fetcher, /sourcesAlreadyRead\(webIndex, args\.date\)/, 'a run does not look for what is already read')
  const workflow = read('.github/workflows/transport-refresh.yml')
  // 26 Dec 2026: the 180-minute cap was cancelling reads that were working (run 51916394547 stopped at exactly
  // three hours with 615 of the day read), so the job's own ceiling is 300. The read is still capped, and still not
  // capped by a row limit: the assertion below is unchanged.
  assert.match(workflow, /timeout-minutes: 300/)
  assert.doesNotMatch(workflow, /--limit/, 'the job must not cap the read: a narrow day is refused')
})

test('one operator at a time lands in the index, with a mark the next run can read', async () => {
  const { mkdtemp, readFile, readdir } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { writeWebShape } = await import('../scripts/transport-fetch.mjs')
  const dir = await mkdtemp(join(tmpdir(), 'rafeeq-web-'))
  // The day is today, not a written one: the writer drops a day that has passed before it saves the index (the rule
  // that keeps a stale travel day off the site), so a pinned 2026-12-20 made this test fail the morning after.
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  const row = (operator, origin) => ({
    id: `${operator}-${origin}`, operator, originAr: origin, destinationAr: 'المعادي',
    serviceClass: 'Economy', earliestDeparture: `${day}T07:30`, priceTravelDate: day,
    priceFetchedAt: day, startFrom: 120,
  })

  await writeWebShape(dir, 'bus', day, [row('gobus', 'الجيزة'), row('gobus', 'المنصورة')], day, { key: 'gobus', rows: 2, done: true })
  await writeWebShape(dir, 'bus', day, [row('superjet', 'الجيزة')], day, { key: 'superjet', rows: 1, done: true })

  const index = JSON.parse(await readFile(join(dir, 'transport-prices.index.json'), 'utf8'))
  const written = index.buses.sets[day]
  assert.equal(written.origins.length, 3, 'the second operator replaced the first operator’s origins')
  assert.equal(written.total, 3)
  assert.deepEqual(Object.keys(sourcesAlreadyRead(index, day)).sort(), ['gobus', 'superjet'])

  // A re-read of one operator rewrites only its own files: a day's files must add up to the day's total.
  const before = await readdir(join(dir, 'transportPrices', 'bus'))
  assert.equal(before.filter(f => f.includes('-gobus-')).length, 2, 'one chunk file per origin, per operator')
  await writeWebShape(dir, 'bus', day, [row('gobus', 'الجيزة')], day, { key: 'gobus', rows: 1, done: true })
  const after = await readdir(join(dir, 'transportPrices', 'bus'))
  assert.equal(after.filter(f => f.includes('-gobus-')).length, 1, 'a stale chunk file was left behind')
  assert.equal(after.filter(f => f.includes('-superjet-')).length, 1, 'another operator’s chunk was touched')
  const reread = JSON.parse(await readFile(join(dir, 'transport-prices.index.json'), 'utf8'))
  assert.equal(reread.buses.sets[day].origins.length, 2)
  assert.equal(reread.buses.sets[day].total, 2)
})

test('a long operator checkpoints while it is still reading, not only when it finishes', () => {
  const script = read('scripts/transport-fetch.mjs')
  assert.match(script, /const FLUSH_EVERY = 300/)
  for (const fn of ['fetchSuperJet', 'fetchGoBus', 'fetchEnr']) {
    // The signature grew past `onProgress` - a targeted read passes `origins` (26 Dec 2026) and a read kind (27 Dec
    // 2026) after it - and the rule this asserts is only that the third parameter is the progress hook. Requiring the
    // parenthesis right after it made a widened signature read as "cannot report progress".
    assert.match(script, new RegExp(`async function ${fn}\\(date, budget, onProgress = null[,)]`), `${fn} cannot report progress`)
  }
  // Every pair loop that can run long hands its rows over at the boundary.
  const handovers = script.match(/if \(onProgress && done % FLUSH_EVERY === 0\) await onProgress\(rows[,)]/g) || []
  assert.ok(handovers.length >= 3, `only ${handovers.length} pair loops checkpoint while reading`)
  // And the writer is wired to it: the entry exists before the first request and is flushed on progress.
  assert.match(script, /const onProgress = async \(rows[^)]*\) => \{/)
  assert.match(script, /collected\.push\(entry\)/)
  assert.match(script, /report\.sources\[key\] = \{ rows: entry\.rows\.length, refused: false, partial: true \}/)
})

test('every bus day carries its rows and whether it is complete, in the map the parser reads', () => {
  const index = { meta: {} }
  // 20 Dec 2026: the flag now needs two things, not one - 90% of the widest day AND every operator the tree knows
  // (scripts/busOperators.mjs). So a day that is meant to read complete has to carry all of them; the day below that
  // carries one company is the case the operator half of the rule exists for.
  // A whole day now also has to hold the sellable-station network (123), not only every operator: the floor lives in
  // scripts/dayBaseline.mjs and a four-origin fixture would fail it on the floor instead of on the rule here.
  const NETWORK = 124
  // The writer requires the operator network now (Ahmed, 25 Dec 2026): without it a day is written complete:false,
  // because the only test left would be the row share - the rule that flagged 25 Dec complete for seven and a half
  // hours while Go Bus sat at 41 origins of 57. So the fixture carries the same network production carries.
  const PER_OPERATOR = { 'Go Bus': 57, 'Super Jet (Arab Union for Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }
  const full = total => {
    const slots = Object.values(PER_OPERATOR).reduce((n, c) => n + c, 0)
    const base = Math.floor(total / slots)
    let extra = total - base * slots
    const out = []
    for (const o of KNOWN_BUS_OPERATORS) {
      for (let i = 0; i < (PER_OPERATOR[o.operator] || 0); i += 1) {
        const rows = base + (extra > 0 ? 1 : 0)
        if (extra > 0) extra -= 1
        out.push(origin(o.operator, `stop-${o.operator}-${i}`, rows))
      }
    }
    return out
  }
  index.meta.busesNetwork = { operators: PER_OPERATOR, total: 123 }
  mergeWebSet(index, 'bus', '2026-12-21', full(424), '2026-12-21')
  assert.equal(index.meta.sets.busesByDate['2026-12-21'].rows, 424)
  assert.equal(index.meta.sets.busesByDate['2026-12-21'].complete, true)
  // A day carrying one company is not a whole day, however many rows it holds.
  mergeWebSet(index, 'bus', '2026-12-19', [origin('Go Bus', 'الجيزة', 1272)], '2026-12-19')
  assert.equal(index.meta.sets.busesByDate['2026-12-19'].rows, 1272)
  assert.equal(index.meta.sets.busesByDate['2026-12-19'].complete, false)
  // With a wide day beside it, the small day is a sample - and it flips without being read again, because the flag is
  // recomputed for every day whenever the widest day changes. A flag that only moved when its own day was re-read
  // would keep saying complete.
  mergeWebSet(index, 'bus', '2026-12-22', full(1500), '2026-12-22')
  assert.equal(index.meta.sets.busesByDate['2026-12-22'].complete, true)
  assert.equal(index.meta.sets.busesByDate['2026-12-21'].complete, false)
})

// «آخر قراءة» is only worth printing if it tells the truth. Two rules carry it: the stamp moves on a finished read
// and on nothing else, and a screen that says its read failed cannot show a fresh time beside it. The pure rule is
// held here, and so is the wiring of every screen that shows the line.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lastReadLabel, nextReadSnapshot, stampLastRead } from '../src/admin/lastRead.js'

const WIRED = [
  'src/admin/AdminHijri.jsx',
  'src/admin/AdminCustomerExport.jsx',
  'src/admin/AdminRewards.jsx',
  'src/AdminRadar.jsx',
  'src/AdminTransit.jsx'
]

test('a finished read stamps the time it finished', () => {
  const at = new Date('2026-12-08T23:18:00+02:00')
  assert.equal(stampLastRead(null, 'ready', at).getTime(), at.getTime())
})

test('a failed or unfinished read never moves the stamp', () => {
  const previous = new Date('2026-12-08T22:40:00+02:00')
  for (const outcome of ['idle', 'loading', 'error', 'timeout', 'quota', 'forbidden']) {
    assert.equal(stampLastRead(previous, outcome, new Date()).getTime(), previous.getTime(), outcome)
  }
  assert.equal(stampLastRead(null, 'error', new Date()), null)
})

test('a finished read with an unusable time keeps what the screen had', () => {
  const previous = new Date('2026-12-08T22:40:00+02:00')
  assert.equal(stampLastRead(previous, 'ready', new Date('nope')).getTime(), previous.getTime())
  assert.equal(stampLastRead(null, 'ready', new Date('nope')), null)
})

test('the screen state carries its own stamp, and only a ready state moves it', () => {
  let snapshot = { state: 'loading', lastRead: null }
  snapshot = nextReadSnapshot(snapshot, 'error')
  assert.equal(snapshot.state, 'error')
  assert.equal(snapshot.lastRead, null, 'a failed first read shows no time at all')
  snapshot = nextReadSnapshot(snapshot, 'ready')
  const stamped = snapshot.lastRead
  assert.ok(stamped instanceof Date, 'a finished read stamps a time')
  snapshot = nextReadSnapshot(snapshot, 'loading')
  snapshot = nextReadSnapshot(snapshot, 'error')
  assert.equal(snapshot.lastRead.getTime(), stamped.getTime(), 'a failed refresh keeps the last good time')
  snapshot = nextReadSnapshot(snapshot, previous => (previous === 'error' ? 'ready' : 'idle'))
  assert.ok(snapshot.lastRead.getTime() >= stamped.getTime(), 'a functional setter still stamps')
})

test('the label is a clock time today, and carries the day once it is older', () => {
  const zone = 'Africa/Cairo'
  const at = new Date('2026-12-08T23:18:00+02:00')
  // 18 Dec: Muse's v4 made every last-read label carry the date and the year (`void sameDay` in lastRead.js), so a
  // stamp can never be read as today's clock when it is not. The guarantee this test owns is that the label is the
  // real read time in the reader's zone; it now always prints the day.
  assert.equal(lastReadLabel(at, { zone, today: new Date('2026-12-08T23:50:00+02:00') }), '08/12/2026 23:18')
  assert.equal(lastReadLabel(at, { zone, today: new Date('2026-12-09T00:05:00+02:00') }), '08/12/2026 23:18')
  assert.equal(lastReadLabel(null), '')
  assert.equal(lastReadLabel(new Date('nope')), '')
})

test('every wired screen holds its read state in useReadState and draws the line', () => {
  for (const path of WIRED) {
    const src = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
    assert.match(src, /import LastRead, \{ useReadState \} from '\.\/(admin\/)?LastReadLine'/,
      `${path} does not import the shared line`)
    assert.match(src, /useReadState\('(loading|idle)'\)/, `${path} keeps its read state outside useReadState`)
    assert.match(src, /<LastRead at=\{lastRead\} state=\{/, `${path} does not draw the last-read line`)
  }
})

test('the line says ناجحة when the read it sits above has failed', () => {
  const src = readFileSync(new URL('../src/admin/LastReadLine.jsx', import.meta.url), 'utf8')
  assert.match(src, /state === 'error' \? 'آخر قراءة ناجحة: ' : 'آخر قراءة: '/,
    'a failed read would show its old time as if it were fresh')
})

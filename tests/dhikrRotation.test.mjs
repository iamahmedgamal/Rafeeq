import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dhikrFor, dhikrIndexFor, epochDay } from '../src/utils/dhikrRotation.js'

const SIZE = 30
const RIYADH = 'Asia/Riyadh' // UTC+3, no daylight saving, so the UTC day flips at 03:00 local

test('at one in the morning the place is already on its new day', () => {
  // 22:00Z on 7 December is 01:00 on 8 December in Riyadh, while the UTC day count still says the 7th.
  const now = new Date('2026-12-07T22:00:00Z')
  assert.equal(dhikrIndexFor(RIYADH, now, SIZE), epochDay('2026-12-08') % SIZE)
  assert.notEqual(dhikrIndexFor(RIYADH, now, SIZE), epochDay('2026-12-07') % SIZE)
})

test('at eleven at night the place is still on the same day', () => {
  const now = new Date('2026-12-07T20:00:00Z') // 23:00 on 7 December in Riyadh
  assert.equal(dhikrIndexFor(RIYADH, now, SIZE), epochDay('2026-12-07') % SIZE)
  assert.notEqual(dhikrIndexFor(RIYADH, now, SIZE), epochDay('2026-12-08') % SIZE)
})

test('the rotation is the same rule the native widget uses, day after day', () => {
  for (const key of ['2026-12-07', '2026-12-08', '2027-01-01', '2027-06-21']) {
    const day = epochDay(key)
    const atNoon = new Date(`${key}T09:00:00Z`) // 12:00 in Riyadh
    assert.equal(dhikrIndexFor(RIYADH, atNoon, SIZE), ((day % SIZE) + SIZE) % SIZE)
  }
})

test('no place means no dhikr, and never the phone zone', () => {
  const now = new Date('2026-12-07T22:00:00Z')
  assert.equal(dhikrIndexFor('', now, SIZE), -1)
  assert.equal(dhikrIndexFor('Not/AZone', now, SIZE), -1)
  assert.equal(dhikrFor('', now, ['أ', 'ب']), null)
  assert.equal(dhikrFor('Not/AZone', now, ['أ', 'ب']), null)
})

test('a real place gives a real entry from the list', () => {
  const list = Array.from({ length: 30 }, (_, i) => ({ cat: `c${i}`, text: `t${i}` }))
  const entry = dhikrFor(RIYADH, new Date('2026-12-07T22:00:00Z'), list)
  assert.equal(entry.text, `t${epochDay('2026-12-08') % 30}`)
})

test('the widget snapshot takes its dhikr from the place zone, not from the clock', async () => {
  const source = await readFile(new URL('../src/utils/widgets.js', import.meta.url), 'utf8')
  assert.match(source, /dhikrFor\(prayerTimezone, now, ADHKAR\)/)
  assert.ok(!/Date\.now\(\)\s*\/\s*86400000/.test(source), 'the UTC day count must be gone')
})

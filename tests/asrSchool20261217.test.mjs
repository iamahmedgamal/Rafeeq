import test from 'node:test'
import assert from 'node:assert/strict'
import { ASR_SCHOOLS, asrShadowFactor, readAsrSchool } from '../src/utils/asrSchool.js'
import { localTimings } from '../src/utils/prayerLocal.js'

const cairo = { dateKey: '2026-12-17', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', method: 5 }
const mins = value => { const [h, m] = value.split(':').map(Number); return h * 60 + m }

test('default is Shafi factor 1 and Hanafi is factor 2', () => {
  assert.equal(readAsrSchool(), 'shafi')
  assert.equal(asrShadowFactor('shafi'), 1)
  assert.equal(asrShadowFactor('hanafi'), 2)
  assert.equal(asrShadowFactor('nonsense'), 1)
  assert.deepEqual(ASR_SCHOOLS.map(s => s.providerSchool), [0, 1])
})

test('Hanafi Asr is later, every other prayer identical, default unchanged', () => {
  const shafi = localTimings(cairo)
  const explicit = localTimings({ ...cairo, asrFactor: 1 })
  const hanafi = localTimings({ ...cairo, asrFactor: 2 })
  assert.deepEqual(explicit, shafi)
  assert.ok(mins(hanafi.Asr) > mins(shafi.Asr) + 30, `hanafi ${hanafi.Asr} vs shafi ${shafi.Asr}`)
  for (const key of ['Fajr', 'Sunrise', 'Dhuhr', 'Maghrib', 'Isha']) assert.equal(hanafi[key], shafi[key], key)
})

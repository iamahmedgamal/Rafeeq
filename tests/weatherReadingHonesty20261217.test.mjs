// Weather honesty (2026-12-17): a missing reading is missing, never 0°/clear,
// and snow/thunder codes are named as what they are. Native parity.
import test from 'node:test'
import assert from 'node:assert/strict'

test('missing temperature or code returns null instead of inventing 0 and clear sky', async () => {
  const { fetchLocalWeather } = await import('../src/utils/freeApis.js')
  const real = globalThis.fetch
  try {
    globalThis.fetch = async () => Response.json({ current: {} })
    assert.equal(await fetchLocalWeather({ lat: 30.05, lng: 31.24, city: 'القاهرة' }), null)
    globalThis.fetch = async () => Response.json({ current: { temperature_2m: null, weather_code: 0 } })
    assert.equal(await fetchLocalWeather({ lat: 30.05, lng: 31.24, city: 'القاهرة' }), null)
    globalThis.fetch = async () => Response.json({ current: { temperature_2m: 'x', weather_code: 0 } })
    assert.equal(await fetchLocalWeather({ lat: 30.05, lng: 31.24, city: 'القاهرة' }), null)
  } finally { globalThis.fetch = real }
})

test('snow and thunder codes are labelled as snow and thunder', async () => {
  const { fetchLocalWeather } = await import('../src/utils/freeApis.js')
  const real = globalThis.fetch
  try {
    globalThis.fetch = async () => Response.json({ current: { temperature_2m: 2, weather_code: 73 } })
    assert.equal((await fetchLocalWeather({ lat: 30.05, lng: 31.24, city: 'القاهرة' })).label, 'ثلج')
    globalThis.fetch = async () => Response.json({ current: { temperature_2m: 20, weather_code: 95 } })
    assert.equal((await fetchLocalWeather({ lat: 30.05, lng: 31.24, city: 'القاهرة' })).label, 'عواصف رعدية')
  } finally { globalThis.fetch = real }
})

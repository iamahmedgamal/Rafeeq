import test from 'node:test'
import fs from 'node:fs'
import { exchangeUpdatedLabel, exchangeRateLabel } from '../src/utils/exchangeDisplay.js'
import assert from 'node:assert/strict'
import { FX_CACHE_KEY, FX_CACHE_TTL, normalizeExchangeResponse, exchangeCacheState, convertExchangeAmount } from '../src/utils/exchangeRates.js'
import { fetchExchangeRates } from '../src/utils/freeApis.js'

const now = Date.UTC(2026, 10, 22, 20)
const fixture = () => ({ snapshot: {rates:{USD:53.813894,EUR:59.05,SAR:14.35,AED:14.65,GBP:70.47,KWD:172.92},base:'EGP',precision:'full',source:'geneh.app',sourceUrl:'https://geneh.app',providerDelayMs:3600000,rateType:'cbe-sell',effectiveAt:Object.fromEntries(['USD','EUR','SAR','AED','GBP','KWD'].map(code=>[code,new Date(now-3600000).toISOString()])),updatedAt:new Date(now-3600000).toISOString(),fetchedAt:new Date(now).toISOString()},stale:false })

test('FX preserves validated app snapshot source time and precision', () => {
  const source=fixture(),result=normalizeExchangeResponse(source,now)
  assert.equal(result.updatedAt,source.snapshot.updatedAt)
  assert.equal(result.rates.USD,53.813894)
  assert.equal(result.rateType,'cbe-sell')
  assert.equal(result.sourceUrl,'https://geneh.app')
})

test('a rate the central bank published on Thursday is still shown on Saturday, and dropped after four days', () => {
  // The CBE publishes Sunday to Thursday, so on a Saturday the newest published rate is Thursday's. The card
  // shows it with its date; past four days it is an archive and the snapshot is refused.
  const threeDays = now - 60 * 3600 * 1000
  const old = { ...fixture().snapshot, updatedAt: new Date(threeDays).toISOString(), fetchedAt: new Date(threeDays).toISOString(), effectiveAt: Object.fromEntries(['USD','EUR','SAR','AED','GBP','KWD'].map(code => [code, new Date(threeDays).toISOString()])) }
  const served = normalizeExchangeResponse({ snapshot: old, stale: true }, now)
  assert.equal(served.stale, true)
  assert.equal(served.updatedAt, old.updatedAt)
  const fiveDays = now - 120 * 3600 * 1000
  const stale = { ...old, updatedAt: new Date(fiveDays).toISOString(), fetchedAt: new Date(fiveDays).toISOString(), effectiveAt: Object.fromEntries(['USD','EUR','SAR','AED','GBP','KWD'].map(code => [code, new Date(fiveDays).toISOString()])) }
  assert.equal(normalizeExchangeResponse({ snapshot: stale, stale: true }, now), null)
})

test('FX calculator rounds only at display, with correct reciprocal direction', () => {
  assert.equal(convertExchangeAmount(100, 53.813894).toFixed(2), '5381.39')
  assert.equal(convertExchangeAmount(5381.3894, 53.813894, true).toFixed(2), '100.00')
  assert.equal(convertExchangeAmount(0, 53.813894), 0)
  for (const bad of [-1, Infinity, NaN, '100']) assert.equal(convertExchangeAmount(bad, 53.8), null)
  for (const bad of [0, -1, Infinity, NaN, '53.8']) assert.equal(convertExchangeAmount(100, bad), null)
})

test('FX rejects wrong source,base,precision and malformed/missing currency rates', () => {
 for(const edit of [j=>{j.source='other'},j=>{j.base='USD'},j=>{j.precision='rounded'},j=>{delete j.rates.KWD},j=>{j.rates.USD=0},j=>{j.rateType='unknown'}]){const value=fixture();edit(value.snapshot);assert.equal(normalizeExchangeResponse(value,now),null)}
})
test('FX never substitutes fetch time for missing,old or future source timestamps',()=>{
 for(const timestamp of ['', 'invalid',new Date(now-96*3600000-1).toISOString(),new Date(now+360000).toISOString()]){const value=fixture();value.snapshot.updatedAt=timestamp;assert.equal(normalizeExchangeResponse(value,now),null)}
})

test('FX cache expires at TTL or provider next-update time', () => {
  const snapshot = { ...normalizeExchangeResponse(fixture(), now), ts: now - 1000 }
  assert.equal(exchangeCacheState(snapshot, now).fresh, true)
  assert.equal(exchangeCacheState({ ...snapshot, ts: now - FX_CACHE_TTL }, now).fresh, false)
  assert.equal(exchangeCacheState({ ...snapshot, nextUpdateAt: new Date(now - 1).toISOString() }, now).fresh, false)
  assert.equal(exchangeCacheState({ ...snapshot, ts: now + 3600000 }, now), null)
})

test('FX old rounded v1 cache is not silently trusted or migrated', () => {
  assert.notEqual(FX_CACHE_KEY, 'rafeeq_fx_cache_v1')
  assert.equal(exchangeCacheState({ rates: { USD: 53.81 }, ts: now, updatedAt: fixture().snapshot.updatedAt }, now), null)
})

test('FX source-age limit applies even if cache retrieval timestamp is recent', () => {
  const snapshot = normalizeExchangeResponse(fixture(), now)
  assert.equal(exchangeCacheState({ ...snapshot, ts: now + 96*3600000 }, now + 96*3600000), null)
})

test('FX actual fetch/cache path rejects indefinite fallback and coalesces in-flight requests', async () => {
  const oldFetch = globalThis.fetch
  const oldStorage = globalThis.localStorage
  const storage = new Map()
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  try {
    let calls = 0
    const stamp = Date.now()
    const source = fixture()
    source.snapshot.updatedAt = new Date(stamp - 3600000).toISOString()
    source.snapshot.fetchedAt = new Date(stamp).toISOString()
    source.snapshot.effectiveAt = Object.fromEntries(Object.keys(source.snapshot.rates).map(code=>[code,source.snapshot.updatedAt]))
    source.snapshot.nextUpdateAt = new Date(stamp + 3600000).toUTCString()
    globalThis.fetch = async () => { calls++; return { ok: true, json: async () => source } }
    const [first, second] = await Promise.all([fetchExchangeRates({getToken:async()=> 'fixture-token'}), fetchExchangeRates({getToken:async()=> 'fixture-token'})])
    assert.equal(calls, 1)
    assert.deepEqual(first, second)
    assert.equal(first.stale, false)
    assert.equal(first.rates.USD, source.snapshot.rates.USD)
    await fetchExchangeRates({getToken:async()=> 'fixture-token'})
    assert.equal(calls, 1)
    const cached = JSON.parse(storage.get(FX_CACHE_KEY))
    cached.ts = stamp - FX_CACHE_TTL - 1
    storage.set(FX_CACHE_KEY, JSON.stringify(cached))
    globalThis.fetch = async () => { throw Error('offline') }
    assert.equal((await fetchExchangeRates({getToken:async()=> 'fixture-token'})).stale, true)
    cached.updatedAt = new Date(stamp - 97*3600000).toISOString()
    storage.set(FX_CACHE_KEY, JSON.stringify(cached))
    assert.equal(await fetchExchangeRates({getToken:async()=> 'fixture-token'}), null)
    storage.clear()
    storage.set('rafeeq_fx_cache_v1', JSON.stringify(cached))
    assert.equal(await fetchExchangeRates({getToken:async()=> 'fixture-token'}), null)
  } finally {
    globalThis.fetch = oldFetch
    if (oldStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = oldStorage
  }
})


test('FX display keeps the source time explicit and only rounds at presentation', () => {
  assert.equal(exchangeRateLabel(53.813894), '53.81')
  assert.equal(exchangeRateLabel(null), '—')
  assert.equal(exchangeUpdatedLabel('invalid'), 'مش مسجل عندنا')
  assert.ok(exchangeUpdatedLabel('Sun, 22 Nov 2026 00:02:32 +0000').includes('02:02'))
  const ui = fs.readFileSync('src/components/Abroad.jsx', 'utf8')
  assert.ok(ui.includes('آخر تغيير في السعر:'))
  assert.ok(ui.includes('آخر فحص:'))
  assert.ok(ui.includes('rates.fetchedAt'))
  // The staleness warning keys off OUR last fetch (fetchedAt), never the provider timestamp.
  assert.ok(ui.includes('2 * 3600000'))
  assert.ok(ui.includes('rates.sourceUrl'))
  // The rate-source sentence moved out of the screen and into the snapshot-driven note, so assert the wiring
  // and the wording where it now lives.
  assert.ok(ui.includes('rateSourceNote(rates)'))
  assert.ok(fs.readFileSync('src/utils/rateSourceNote.js', 'utf8').includes('سعر بيع البنك المركزي'))
  assert.ok(ui.includes('convertExchangeAmount(egpInput'))
  assert.ok(!ui.includes('egpInput * rates.rates'))
})

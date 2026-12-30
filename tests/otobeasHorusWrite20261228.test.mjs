import test from 'node:test'
import assert from 'node:assert/strict'

const realFetch = globalThis.fetch

test('a 429 stops the pass instead of retrying, and is recorded as not read', async () => {
  let calls = 0
  globalThis.fetch = async () => { calls += 1; return new Response('', { status: 429 }) }
  try {
    const { readDay } = await import('../scripts/fetch-otobeas-horus.mjs')
    const read = await readDay('2026-12-28', { pairs: [[1, 3], [3, 1], [1, 2]] })
    // The marketplace answered 429 on 28 Dec 2026 after roughly forty requests in an hour. Knocking again is how an
    // address gets a longer block, so one refusal ends the pass - the remaining pairs are never asked.
    assert.equal(calls, 1, 'one refusal stops the pass')
    assert.equal(read.throttled, true)
    assert.equal(read.done, false, 'a throttled read is not a read, whatever it collected before the block')
    assert.deepEqual(read.rows, [])
    assert.deepEqual(read.failed, [], 'a refusal is not a per-pair failure to retry later in the same run')
  } finally {
    globalThis.fetch = realFetch
  }
})

test('a pair that fails on its own is recorded and the rest of the day still reads', async () => {
  const payload = {
    code: 200,
    status: 'success',
    data: [{ search_type: 'bus', trips: [{
      trip_key: 'trips_1_3_2026-12-28_3',
      price: 470,
      fetched_at: '2026-12-27T22:04:45.440000Z',
      company: { id: 56, official_name: 'حورس للنقل البري' },
      to: { city: { city_name: 'الغردقة' } },
      boarding_list: [{ boarding_point: { name: 'الجيزة' }, date: { timestamp: '2026-12-28 16:00:00' } }],
      details: { class: { name: 'Premium' }, bus: { seats: 56, booked_seats: 4 } }
    }] }],
    provider_errors: [{ provider: 'x', message: 'down' }]
  }
  let calls = 0
  globalThis.fetch = async url => {
    calls += 1
    if (String(url).includes('to=2')) return new Response('boom', { status: 500 })
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  try {
    const { readDay } = await import('../scripts/fetch-otobeas-horus.mjs')
    const read = await readDay('2026-12-28', { pairs: [[1, 2], [1, 3]] })
    assert.equal(calls, 2, 'the failing pair does not end the pass')
    assert.equal(read.failed.length, 1)
    assert.equal(read.rows.length, 1, 'the pair that answered still contributes its rows')
    assert.equal(read.rows[0].seatsAvailable, 52)
    assert.equal(read.providerErrors.length, 1, 'a provider the marketplace could not reach is recorded, not read as no trips')
    assert.equal(read.done, false, 'a day read with a failed pair is not a whole day')
  } finally {
    globalThis.fetch = realFetch
  }
})

test('a day the pipeline has not read is refused rather than created', async () => {
  const { execFileSync } = await import('node:child_process')
  const out = execFileSync(process.execPath, ['scripts/fetch-otobeas-horus.mjs', '--date', '2027-01-05'], { encoding: 'utf8' })
  const report = JSON.parse(out)
  assert.equal(report.wrote, false)
  assert.match(report.refused, /no set for this date/)
})

test('the daily run asks a handful of lines, and in a few days it has asked them all', async () => {
  const { gentlePairs, HORUS_CANDIDATES, HORUS_LINES } = await import('../scripts/fetch-otobeas-horus.mjs')
  const seen = new Set()
  for (let turn = 0; turn < 8; turn++) {
    const pairs = gentlePairs({ held: ['1-5'], turn }).map(p => p.join('-'))
    assert.ok(pairs.length <= 10, 'well under the forty an hour that closed the site')
    assert.deepEqual(pairs.slice(0, 3), [...HORUS_LINES, '1-5'], 'known lines, and one found earlier, are asked every time')
    for (const p of pairs) seen.add(p)
  }
  for (const p of HORUS_CANDIDATES) assert.ok(seen.has(p), `${p} never had a turn`)
})

test('the daily run cannot be stopped by Horus, and puts the day back when the gate refuses it', async () => {
  const { readFileSync } = await import('node:fs')
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const from = yml.indexOf('name: Add the Horus buses')
  const step = yml.slice(from).split('\n      - name:')[0]
  assert.ok(from < yml.indexOf('name: Check the snapshot before anything is published'), 'before the gate that decides')
  assert.match(step, /continue-on-error: true/)
  assert.match(step, /--gentle --write/)
  assert.match(step, /if ! gate; then\s+back/)
})

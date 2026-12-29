// The transport read on Cloudflare's clock, not on a person.
//
// Measured 29 Dec 2026 over the last thirty transport-daily runs: `schedule` started none of them (twenty-nine
// workflow_dispatch, one push), and transport-clock's own `*/20` cron arrived every three to seven hours. main: «القرار:
// كلاودفلير كرون ... صفر إيد بشر» and «لو الرن السابق لسه شغال، الكرون الجديد مايعملش dispatch تانى».
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TRANSPORT_CRON, dispatchTransportDaily } from '../workers/hijri-watch/src/transport-cron.js'

const workflow = readFileSync(new URL('../workers/hijri-watch/wrangler.toml', import.meta.url), 'utf8')

function stub(answers) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET' })
    const answer = answers(calls.length, String(url), init)
    return {
      ok: answer.ok !== false,
      status: answer.status || (answer.ok === false ? 500 : 200),
      json: async () => answer.json ?? {},
      text: async () => answer.text || '',
    }
  }
  return { calls, fetchImpl }
}

test('the four transport fires are one cron on the Worker that already has crons', () => {
  assert.equal(TRANSPORT_CRON, '30 5,8,14,20 * * *')
  assert.ok(workflow.includes(`"${TRANSPORT_CRON}"`), `${TRANSPORT_CRON} is not in wrangler.toml`)
  assert.match(workflow, /crons = \[[^\]]*"\*\/20 15-23 \* \* \*"/, 'the sighting-night schedule stays')
  // A Free-plan account gets five cron triggers in total and the Worker already spends two, so the transport read is
  // one trigger however many hours it fires on. A sixth cron would fail to deploy, not fail quietly.
  // Quoted strings, not a comma split: the transport expression itself contains commas (`0 5,8,14,20 * * *`).
  const crons = [...workflow.match(/crons = \[[^\]]*\]/)[0].matchAll(/"([^"]+)"/g)].map((m) => m[1])
  assert.equal(crons.length, 3, `wrangler.toml declares ${crons.length} crons; three is the whole budget`)
  // Each hour is a separate fire, and the handler must know all four.
  const src = readFileSync(new URL('../workers/hijri-watch/src/transport-cron.js', import.meta.url), 'utf8')
  for (const hour of ['5', '8', '14', '20']) assert.match(src, new RegExp(`^//   ${hour.padStart(2, '0')}:30Z`, 'm'), `hour ${hour} has no reason written next to it`)
})

test('an idle repository gets one dispatch', async () => {
  const { calls, fetchImpl } = stub(() => ({ json: { workflow_runs: [] } }))
  const result = await dispatchTransportDaily({ GH_TOKEN: 't' }, fetchImpl)
  assert.equal(result.dispatched, true)
  assert.equal(calls.filter(c => c.method === 'POST').length, 1, 'one dispatch, not two')
  assert.match(calls.at(-1).url, /transport-daily\.yml\/dispatches$/)
})

test('a run already on its way is not doubled', async () => {
  const { calls, fetchImpl } = stub((n) => (n === 1 ? { json: { workflow_runs: [{ id: 52549795088, status: 'in_progress' }] } } : { json: {} }))
  const result = await dispatchTransportDaily({ GH_TOKEN: 't' }, fetchImpl)
  assert.equal(result.dispatched, false)
  assert.equal(result.run, 52549795088)
  assert.equal(calls.filter(c => c.method === 'POST').length, 0, 'nothing was dispatched while a read was running')
})

test('no token is a loud failure, not a silent no-op', async () => {
  const { fetchImpl } = stub(() => ({ json: { workflow_runs: [] } }))
  await assert.rejects(() => dispatchTransportDaily({}, fetchImpl), /not configured/)
})

test('a refused dispatch throws so the cron run is marked failed', async () => {
  // Two status checks come first (in_progress, queued); the third call is the dispatch itself.
  const { fetchImpl } = stub((n) => (n <= 2 ? { json: { workflow_runs: [] } } : { ok: false, status: 403, text: 'Resource not accessible' }))
  await assert.rejects(() => dispatchTransportDaily({ GH_TOKEN: 't' }, fetchImpl), /dispatch failed \(403\)/)
})

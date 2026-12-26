import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runJob } from '../notes/cron-worker.js'
const env = { CRON_SECRET: 'synthetic-only' }
const response = (status, payload) => ({ status, ok: status >= 200 && status < 300, json: async () => payload })
const run = (responses, cron = '0 3 * * *') => {
  const calls = []
  const result = runJob(cron, env, async (url, init) => {
    calls.push(url)
    assert.ok(init.signal)
    const r = responses.shift()
    if (r instanceof Error) throw r
    return r
  })
  return { calls, result }
}
test('both independent jobs run, but HTTP/transport/body failure is not green', async () => {
  for (const failure of [response(429, { ok: false }), response(200, { ok: false }), new Error('offline')]) {
    const r = run([failure, response(200, { ok: true })]);
    await assert.rejects(r.result, /run_deletions/); assert.equal(r.calls.length, 2)
  }
  const both = run([response(200, {ok:true}), response(500, {})]);
  await assert.rejects(both.result, /sync-schools/); assert.equal(both.calls.length, 2)
  const good = run([response(200, {ok:true}), response(200, {ok:true})]);
  assert.equal((await good.result).job, 'deletions+sync-schools')
})
test('automation pause is explicit, unavailable reports and failed log writes are not success', async () => {
  const cron = '0 2 * * *'
  assert.equal((await run([response(409,{ok:false,error:'job_disabled'})],cron).result).automation.skipped,'disabled')
  for (const value of [response(401,{}),response(200,{ok:true,logged:false,report:{status:'success'}}),response(200,{ok:true,logged:true,report:{status:'unavailable'}})]) {
    await assert.rejects(run([value],cron).result)
  }
  assert.equal((await run([response(200,{ok:true,logged:true,report:{status:'warning'}})],cron).result).automation.status,200)
})
test('manual refresh stages the regenerated date fixture before publish', () => {
  const text=readFileSync(new URL('../.github/workflows/transport-refresh.yml',import.meta.url),'utf8')
  assert.match(text,/node scripts\/gen-transport-set-dates\.mjs\n\s+git add [^\n]+tests\/fixtures\/transportSetDates\.json/)
})

// 28 Dec 2026: the snapshot step on GitHub failed every hour with «no SNAPSHOT_SECRET», so the dashboard's summary
// strip served whatever the last manual run left there. main's ruling the same evening: rebuild it on Cloudflare, in the
// Worker that already has a cron and a secret, and delete the GitHub step instead of leaving it failing.
//
// The trap this file also holds: the Worker's existing trigger is `*/20 15-23 * * *` - the Cairo night, eight hours a
// day. The snapshot has nothing to do with the night, so it gets its own `0 * * * *` on the same Worker, and the two
// jobs are told apart by `event.cron`.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSnapshotHandlers } from '../server/_statsSnapshot.js'

const ROOT = new URL('..', import.meta.url).pathname
const read = (p) => readFileSync(ROOT + p, 'utf8')
const SECRET = 's'.repeat(40)
const CRON = 'c'.repeat(40)

const res = () => ({ code: 0, body: null, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } })
const handlerWith = (env) => createSnapshotHandlers({
  serviceAccount: () => null,           // the auth answer is what this file is about; no Firestore is reached
  env: () => env,
  staff: async () => ({ ok: false, status: 401 }),
})
const call = async (h, auth) => { const r = res(); await h.handleStatsSnapshot({ headers: auth ? { authorization: auth } : {} }, r); return r }

test('the Worker cron secret opens the snapshot endpoint', async () => {
  const r = await call(handlerWith({ SNAPSHOT_SECRET: SECRET, CRON_SECRET: CRON }), 'Bearer ' + CRON)
  assert.notEqual(r.code, 401, 'the secret the Worker already carries has to be accepted, or nothing is rebuilt')
})

test('the old snapshot secret still opens it: nothing that worked stops working', async () => {
  const r = await call(handlerWith({ SNAPSHOT_SECRET: SECRET, CRON_SECRET: CRON }), 'Bearer ' + SECRET)
  assert.notEqual(r.code, 401)
})

test('a wrong secret is still refused, and the refusal says which names were tried and not their values', async () => {
  const r = await call(handlerWith({ SNAPSHOT_SECRET: SECRET, CRON_SECRET: CRON }), 'Bearer wrong-secret-value-here')
  assert.equal(r.code, 401)
  const source = read('server/_statsSnapshot.js')
  assert.match(source, /via: viaSnapshot \? 'snapshot_secret' : 'cron_secret'/, 'the log names the secret that matched')
  assert.ok(!/console\.(log|warn)\([^)]*CRON_SECRET\s*\)/.test(source), 'and never logs a secret value')
  assert.match(source, /secretMatchReason\(auth, env\(\)\.CRON_SECRET\)/, 'the second comparison is the same constant-time one')
})

test('with neither name configured it still refuses', async () => {
  const r = await call(handlerWith({}), 'Bearer ' + CRON)
  assert.equal(r.code, 401)
})

test('the Worker runs the snapshot on its own hourly trigger, not on the night one', () => {
  const wrangler = read('workers/hijri-watch/wrangler.toml')
  assert.match(wrangler, /crons = \["\*\/20 15-23 \* \* \*", "0 \* \* \* \*"[,\]]/, 'both schedules live on the one Worker')
  const worker = read('workers/hijri-watch/src/index.js')
  assert.match(worker, /export const SNAPSHOT_CRON = '0 \* \* \* \*'/)
  assert.match(worker, /if \(String\(event\?\.cron \|\| ''\)\.trim\(\) === SNAPSHOT_CRON\) return rebuildSnapshot\(env\)/, 'the two jobs are told apart by the trigger that fired')
  assert.match(worker, /authorization: `Bearer \$\{env\.CRON_SECRET\}`/)
  assert.match(worker, /action: 'stats_snapshot'/)
})

test('the GitHub step is gone, not left failing', () => {
  const clock = read('.github/workflows/automation-clock.yml')
  assert.ok(!clock.includes('secrets.SNAPSHOT_SECRET'), 'no step asks for a secret that is not there')
  assert.ok(!clock.includes('- name: Rebuild the dashboard snapshot'), 'the step itself is removed, not commented out')
  assert.ok(!clock.includes('"action":"stats_snapshot"'), 'and nothing posts the request any more')
})

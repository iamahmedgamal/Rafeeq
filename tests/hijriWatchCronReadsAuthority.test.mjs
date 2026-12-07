// "The route exists" and "the watcher works" are different claims. This drives the cron call the worker makes, with
// its secret, all the way through the store, the authority reader and the write, and checks that the month the
// statement announced is what lands. The pages are injected; nothing here touches the network.
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import { toFsDoc } from '../server/_firebaseAdmin.js'
import { STATEMENTS } from './fixtures/darAlIftaStatements.mjs'

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
  project_id: 'rafeeq-test', client_email: 'watcher@rafeeq-test.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' })
})
process.env.CRON_SECRET = 'night-secret'

const NIGHT = Date.parse('2026-05-16T20:00:00Z')
const realNow = Date.now
const realFetch = globalThis.fetch

const ROWS = [{ hy: 1447, hm: 11, start: '2026-04-18', sourceKind: 'announced', source: 'https://www.dar-alifta.org/ar/articles/details/11100', confirmedBy: 'watcher', confirmedAt: '2026-04-17T20:00:00Z' }]
const listing = '<html><body><a href="/ar/articles/details/11149/x">خبر</a></body></html>'
const statement = STATEMENTS.find(s => s.id === '11149').text

function firestoreStub(commits) {
  return async (url, init = {}) => {
    const href = String(url)
    if (href.includes('oauth2.googleapis.com/token')) return { ok: true, status: 200, json: async () => ({ access_token: 'tok', expires_in: 3600 }) }
    if (href.endsWith('/settings/hijriMonths')) {
      return { ok: true, status: 200, json: async () => ({ name: 'projects/rafeeq-test/databases/(default)/documents/settings/hijriMonths', updateTime: '2026-04-18T00:00:00Z', fields: toFsDoc({ rows: ROWS, updatedAt: '2026-04-18T00:00:00Z' }) }) }
    }
    if (href.endsWith('/settings/hijriWatch')) return { ok: true, status: 404, json: async () => ({}) }
    if (href.endsWith(':commit')) {
      const parsed = JSON.parse(init.body)
      commits.push(parsed)
      return { ok: true, status: 200, json: async () => ({ commitTime: '2026-05-16T20:00:01Z', writeResults: (parsed.writes || []).map(() => ({})) }) }
    }
    throw Error('unexpected fetch ' + href)
  }
}

test('the cron call with its secret reads the authority and writes the announced month', async () => {
  const commits = []
  globalThis.fetch = firestoreStub(commits)
  Date.now = () => NIGHT
  const { handleHijriMonths } = await import('../server/_hijriMonthsApi.js')
  const out = { status: 0, body: null }
  const res = {
    setHeader() {}, status(code) { out.status = code; return res },
    json(body) { out.body = body; return res }, end() { return res }
  }
  const fetchPage = async url => {
    if (String(url) === 'https://www.dar-alifta.org/ar/articles') return { text: listing, url }
    return { text: statement, url }
  }
  try {
    await handleHijriMonths({ method: 'POST', headers: { authorization: 'Bearer night-secret' }, query: { action: 'hijri_watch_cron' }, body: {} }, res, { fetchPage })
  } finally {
    Date.now = realNow
    globalThis.fetch = realFetch
  }
  assert.equal(out.status, 200, JSON.stringify(out.body))
  assert.equal(out.body.checked, true, 'it got as far as reading the authority: ' + JSON.stringify(out.body))
  assert.equal(out.body.reason, 'confirmed', `got ${out.body.reason}`)
  assert.equal(out.body.wrote, true, 'the announced month was written')
  assert.ok(out.body.requests >= 1, 'the authority was actually requested')
  const monthCommit = commits.find(c => JSON.stringify(c).includes('hijriMonths'))
  assert.ok(monthCommit, 'a month write was committed')
  const text = JSON.stringify(monthCommit)
  assert.ok(text.includes('1447') && text.includes('2026-05-18'), 'the written row is the month the statement announced')
  const stateCommit = commits.find(c => JSON.stringify(c).includes('hijriWatch'))
  assert.ok(stateCommit, 'the watcher recorded the run')
  assert.ok(JSON.stringify(stateCommit).includes('lastRunAt'), 'with when it ran')
})

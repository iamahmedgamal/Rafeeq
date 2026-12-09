import test from 'node:test'
import assert from 'node:assert/strict'
import { referralBackfill } from '../server/_referralBackfill.js'
import { referralLedgerId } from '../server/_referralBonus.js'

const ROOT = 'projects/p/databases/(default)/documents'
const OWNER = { ok: true, uid: 'admin1', email: 'owner@example.com', role: 'owner' }

// A stand-in for Firestore: two invitations, one balance, and a ledger that remembers what a commit wrote.
function store({ invitees = ['invitee1', 'invitee2'], points = 100, ledger = [] } = {}) {
  const state = { invitees, points, ledger: new Set(ledger), commits: 0, calls: 0 }
  const json = body => ({ ok: true, json: async () => body })
  const fetcher = async (url, opts = {}) => {
    state.calls += 1
    if (url.endsWith(':runQuery')) {
      return json(state.invitees.map(inviteeUid => ({ document: { name: `${ROOT}/referrals/${inviteeUid}`, fields: { inviteeUid: { stringValue: inviteeUid } } } })))
    }
    if (url.includes('/communityProfiles/')) {
      return json({ name: `${ROOT}/communityProfiles/inviterUser1`, fields: { points: { integerValue: String(state.points) } } })
    }
    if (url.endsWith(':batchGet')) {
      const { documents = [] } = JSON.parse(opts.body)
      return json(documents.map(name => (state.ledger.has(name.slice(name.lastIndexOf('/') + 1)) ? { found: { name } } : { missing: name })))
    }
    if (url.endsWith(':commit')) {
      state.commits += 1
      const { writes = [] } = JSON.parse(opts.body)
      for (const write of writes) {
        const name = write.update?.name || ''
        if (name.includes('/pointsLedger/')) state.ledger.add(name.slice(name.lastIndexOf('/') + 1))
        if (name.includes('/communityProfiles/')) state.points = Number(write.update.fields.points.integerValue)
      }
      return json({ writeResults: [] })
    }
    throw new Error(`unexpected call ${url}`)
  }
  return { state, fetcher }
}

const run = (fetcher, extra) =>
  referralBackfill({ base: 'https://fs.example/v1', headers: {}, projectId: 'p', actor: OWNER, uid: 'inviterUser1', rate: 15, nowIso: '2026-12-09T00:00:00.000Z', fetcher, ...extra })

test('preview names the amount and the balance before and after, and writes nothing', async () => {
  const { state, fetcher } = store()
  const res = await run(fetcher, { mode: 'preview' })
  assert.equal(res.status, 200)
  assert.equal(res.body.missing, 2)
  assert.equal(res.body.credited, 0)
  assert.equal(res.body.rate, 15)
  assert.equal(res.body.points, 30)
  assert.equal(res.body.balance, 100)
  assert.equal(res.body.balanceAfter, 130)
  assert.deepEqual(res.body.invitees, ['invitee1', 'invitee2'])
  assert.equal(state.commits, 0)
})

test('an invitation that already has its ledger row is not paid twice, and a second commit pays nothing', async () => {
  const { state, fetcher } = store({ ledger: [referralLedgerId('inviterUser1', 'invitee1')] })
  const preview = await run(fetcher, { mode: 'preview' })
  assert.equal(preview.body.missing, 1)
  assert.equal(preview.body.points, 15)
  assert.equal(preview.body.balanceAfter, 115)

  const first = await run(fetcher, { mode: 'commit', expectedPoints: 115 })
  assert.equal(first.status, 200)
  assert.equal(first.body.fixed, true)
  assert.equal(state.commits, 1)
  assert.equal(state.points, 115)
  assert.equal(state.ledger.size, 2)

  const second = await run(fetcher, { mode: 'commit', expectedPoints: 115 })
  assert.equal(second.status, 200)
  assert.equal(second.body.fixed, false)
  assert.equal(second.body.missing, 0)
  assert.equal(second.body.balanceAfter, 115)
  assert.equal(state.commits, 1, 'a second commit must not reach the server')
  assert.equal(state.points, 115)
})

test('a caller without the settings permission reaches nothing', async () => {
  const { state, fetcher } = store()
  const res = await referralBackfill({ base: 'https://fs.example/v1', headers: {}, projectId: 'p', actor: { ok: false, status: 403, error: 'Forbidden' }, uid: 'inviterUser1', rate: 15, nowIso: '2026-12-09T00:00:00.000Z', fetcher })
  assert.equal(res.status, 403)
  assert.equal(res.body.error, 'Forbidden')
  assert.equal(state.calls, 0, 'a refused caller must not read or write anything')
})

test('a balance that moved after the preview refuses the commit instead of writing a different number', async () => {
  const { state, fetcher } = store()
  const res = await run(fetcher, { mode: 'commit', expectedPoints: 999 })
  assert.equal(res.status, 409)
  assert.match(res.body.error, /أعد المعاينة/)
  assert.equal(state.commits, 0)
  assert.equal(state.points, 100)
})

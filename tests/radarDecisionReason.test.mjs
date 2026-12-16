// Muse, 16 Dec: a rejection carries a reason. It is optional, kept with the decision and in the audit row, and a
// reason longer than the field allows is refused instead of silently truncated.
import test from 'node:test'
import assert from 'node:assert/strict'
import { commitRadarDecision, RADAR_DECISION_REASON_MAX } from '../src/admin/radarDecision.js'

const change = { serviceId: 'fixture', newInfo: 'Fictional proposed note', officialSourceUrl: 'https://source.example/record', reviewStatus: 'pending' }
const service = { name: 'Fictional service' }
const run = async (reason) => {
  const writes = []
  const transaction = {
    get: async ref => ref.id === 'change' ? { exists: () => true, data: () => change } : { exists: () => false },
    set: (ref, data) => writes.push([ref.id, data]),
    update: (ref, data) => writes.push([ref.id, data])
  }
  await commitRadarDecision({
    transaction, changeRef: { id: 'change' }, serviceRef: { id: 'service' }, versionRef: { id: 'version' }, auditRef: { id: 'audit' },
    expectedChange: change, expectedService: null, effectiveService: service, status: 'rejected', actor: 'staff@example.test',
    timestamp: 'fixture', at: 'fixture', reason
  })
  return writes
}

test('a rejection keeps its reason on the change and in the audit row', async () => {
  const writes = await run('  المصدر مش رسمي  ')
  const row = writes.find(([id]) => id === 'change')[1]
  assert.equal(row.reviewStatus, 'rejected')
  assert.equal(row.reviewReason, 'المصدر مش رسمي')
  assert.equal(row.approvalHistory.at(-1).reason, 'المصدر مش رسمي')
  assert.equal(writes.find(([id]) => id === 'audit')[1].reason, 'المصدر مش رسمي')
})

test('an empty reason writes nothing rather than an empty field', async () => {
  const writes = await run('   ')
  const row = writes.find(([id]) => id === 'change')[1]
  assert.equal('reviewReason' in row, false)
  assert.equal('reason' in writes.find(([id]) => id === 'audit')[1], false)
})

test('a reason longer than the field allows is refused, not truncated', async () => {
  await assert.rejects(() => run('x'.repeat(RADAR_DECISION_REASON_MAX + 1)), /أطول من/)
})

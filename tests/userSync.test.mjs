import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SYNC_COLLECTIONS, LOCAL_SOURCES, planImport, mergeForDisplay, toDocument,
  expenseFingerprint, khatmaFingerprint, LAST_WRITE_WINS_KINDS,
} from '../src/utils/userSync.js'

test('two devices adding the same expense before either synced write one entry, not two', () => {
  const phone = { date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }
  const tablet = { date: '2026-12-05', amount: '45.00', category: ' مواصلات ', note: 'مترو ' }
  assert.equal(expenseFingerprint(phone), expenseFingerprint(tablet))
})

test('the same amount twice in one day is kept when the note differs', () => {
  const a = { date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'مترو' }
  const b = { date: '2026-12-05', amount: 45, category: 'مواصلات', note: 'تاكسي' }
  assert.notEqual(expenseFingerprint(a), expenseFingerprint(b))
})

test('an import uploads local data with its real dates and counts what it skipped', () => {
  const local = [
    { date: '2026-11-01', amount: 30, category: 'أكل', note: '' },
    { date: '2026-11-02', amount: 60, category: 'أكل', note: '' },
  ]
  const remote = [{ date: '2026-11-01', amount: 30, category: 'أكل', note: '', updatedAt: '2026-11-01T10:00:00.000Z' }]
  const plan = planImport(SYNC_COLLECTIONS.expenses, local, remote)
  assert.equal(plan.toWrite.length, 1)
  assert.equal(plan.toWrite[0].date, '2026-11-02')
  assert.equal(plan.skippedCount, 1)
  assert.equal(plan.skipped[0].reason, 'already-on-account')
})

test('an import never deletes or overwrites what the account already holds', () => {
  const remote = [{ date: '2026-11-01', amount: 30, category: 'أكل', note: '', updatedAt: '2026-11-01T10:00:00.000Z' }]
  const plan = planImport(SYNC_COLLECTIONS.expenses, [], remote)
  assert.equal(plan.toWrite.length, 0)
  assert.equal(plan.skippedCount, 0)
})

test('a delete on one device is a tombstone and is not undone by the other device', () => {
  const remote = [{ date: '2026-11-01', amount: 30, category: 'أكل', note: '', deleted: true, updatedAt: '2026-11-05T10:00:00.000Z' }]
  const local = [{ date: '2026-11-01', amount: 30, category: 'أكل', note: '', updatedAt: '2026-11-01T10:00:00.000Z' }]
  const merged = mergeForDisplay(SYNC_COLLECTIONS.expenses, remote, local)
  assert.equal(merged.length, 0, 'the tombstone wins and the entry does not come back')
})

test('khatma is a fact about a day: the same day twice is one day', () => {
  assert.equal(khatmaFingerprint({ date: '2026-12-05' }), khatmaFingerprint({ date: '2026-12-05' }))
  const plan = planImport(SYNC_COLLECTIONS.khatma, [{ date: '2026-12-05' }], [{ date: '2026-12-05' }])
  assert.equal(plan.toWrite.length, 0)
  assert.equal(plan.skippedCount, 1)
})

test('a document carries who owns it, when it was made and which device made it', () => {
  const doc = toDocument(SYNC_COLLECTIONS.expenses, { date: '2026-12-05', amount: 10 }, { uid: 'u1', deviceId: 'phone', now: '2026-12-05T09:00:00.000Z' })
  assert.equal(doc.owner, 'u1')
  assert.equal(doc.deviceId, 'phone')
  assert.equal(doc.createdAt, '2026-12-05T09:00:00.000Z')
  assert.equal(doc.deleted, false)
})

test('only the single-value settings are last-write-wins', () => {
  // 'adhan-sound' is one choice overwritten in place, so the newest write is the whole truth.
  for (const kind of LAST_WRITE_WINS_KINDS) assert.ok(['monthly-limit', 'bill', 'categories', 'expenses-settings', 'khatma-plan', 'self-role', 'adhan-sound', 'budget-alert'].includes(kind))
  assert.ok(!LAST_WRITE_WINS_KINDS.includes('expense-log'))
})

test('device-only settings are never uploaded', () => {
  const uploaded = new Set(LOCAL_SOURCES.map((source) => source.key))
  for (const key of ['rfq_app_theme', 'rfq_admin_dark', 'rfq_perms_done', 'rfq_first', 'rfq_update_notified_build']) {
    assert.ok(!uploaded.has(key), `${key} stays on the device`)
  }
})

test('the migration reads the device keys it knows and leaves the device-only ones behind', async () => {
  const { planMigration } = await import('../src/utils/userSync.js')
  const store = new Map([
    ['rfq_khatmah_done', JSON.stringify({ '2026-12-04': true, '2026-12-05': true })],
    ['rfq_monthly_budget_limit', '5000'],
    ['rfq_household_budget_history', JSON.stringify([{ date: '2026-11-30', amount: 120, category: 'بيت', note: '' }])],
    ['rfq_app_theme', 'dark'],
    ['rfq_perms_done', '1'],
  ])
  const storage = { getItem: (key) => (store.has(key) ? store.get(key) : null) }
  const plan = planMigration(storage)
  assert.equal(plan.plans.khatma.toWrite.length, 2, 'two days read')
  assert.equal(plan.plans.expenses.toWrite.length, 1)
  assert.equal(plan.plans.budgets.toWrite.length, 1, 'the monthly limit')
  assert.ok(!plan.uploadedKeys.includes('rfq_app_theme'))
  assert.ok(!plan.uploadedKeys.includes('rfq_perms_done'))
  assert.equal(plan.toWriteCount, 4)
})

test('a migration that meets an account already holding the same entries writes nothing', async () => {
  const { planMigration } = await import('../src/utils/userSync.js')
  const store = new Map([['rfq_khatmah_done', JSON.stringify({ '2026-12-05': true })]])
  const storage = { getItem: (key) => (store.has(key) ? store.get(key) : null) }
  const plan = planMigration(storage, { khatma: [{ date: '2026-12-05' }] })
  assert.equal(plan.toWriteCount, 0)
  assert.equal(plan.skippedCount, 1)
})

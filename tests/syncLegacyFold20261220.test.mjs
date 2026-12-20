import { describe, it } from 'node:test'
import { expect } from './support/expect.mjs'
import {
  planFold, foldLegacyIntoLocal, keysWithoutGroup, valueForRows, FOLD_MARKER_KEY,
} from '../src/utils/syncLegacyFold.js'

// The old web sync wrote one document per record into users/{uid}/expenses, /budgets and /khatma. These rows are that
// shape: the entry's own fields plus owner, collection, updatedAt, sourceKey and a deleted tombstone.

function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed))
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key),
    dump: () => Object.fromEntries(map),
  }
}

const expenseRow = (id, amount, updatedAt, extra = {}) => ({
  id, date: '2026-12-01', amount, category: 'طعام', note: '',
  owner: 'uid-1', collection: 'expenses', sourceKey: 'rfq_expenses_v1', updatedAt, ...extra,
})

describe('folding the old per-row documents into the phone\'s groups', () => {
  it('rebuilds an expense list without the account\'s own fields, and drops tombstones', () => {
    const rows = [
      expenseRow('a', 50, '2026-12-01T10:00:00Z'),
      expenseRow('b', 70, '2026-12-02T10:00:00Z'),
      expenseRow('c', 90, '2026-12-03T10:00:00Z', { deleted: true, deletedAt: '2026-12-04T10:00:00Z' }),
    ]
    const value = valueForRows({ key: 'rfq_expenses_v1', kind: 'expense-log' }, rows)
    expect(value).toHaveLength(2)
    expect(value.map(e => e.amount)).toEqual([50, 70])
    for (const entry of value) {
      expect(entry).not.toHaveProperty('owner')
      expect(entry).not.toHaveProperty('sourceKey')
      expect(entry).not.toHaveProperty('deleted')
    }
  })

  it('rebuilds a day map for the khatma log', () => {
    const rows = [
      { date: '2026-12-01', sourceKey: 'rfq_khatmah_done', collection: 'khatma', updatedAt: '2026-12-01T20:00:00Z' },
      { date: '2026-12-02', sourceKey: 'rfq_khatmah_done', collection: 'khatma', updatedAt: '2026-12-02T20:00:00Z' },
      { date: '2026-12-03', sourceKey: 'rfq_khatmah_done', collection: 'khatma', updatedAt: '2026-12-03T20:00:00Z', deleted: true },
    ]
    expect(valueForRows({ key: 'rfq_khatmah_done', kind: 'day-map' }, rows)).toEqual({
      '2026-12-01': true, '2026-12-02': true,
    })
  })

  it('rebuilds a single value: the newest document wins, whatever order the rows arrive in', () => {
    const rows = [
      { value: 3000, sourceKey: 'rfq_monthly_budget_limit', collection: 'budgets', updatedAt: '2026-12-05T10:00:00Z' },
      { value: 2000, sourceKey: 'rfq_monthly_budget_limit', collection: 'budgets', updatedAt: '2026-12-01T10:00:00Z' },
    ]
    expect(valueForRows({ key: 'rfq_monthly_budget_limit', kind: 'monthly-limit' }, rows)).toBe(3000)
  })

  it('never drops a row that is already on the device: the account\'s rows join the local ones', () => {
    const storage = memoryStorage({
      rfq_expenses_v1: JSON.stringify([{ id: 'x', date: '2026-12-10', amount: 500, updatedAt: '2026-12-10T10:00:00Z' }]),
    })
    const { planned } = planFold({ expenses: [expenseRow('a', 50, '2026-12-01T10:00:00Z')] }, storage)
    expect(planned).toHaveLength(1)
    const amounts = planned[0].value.map(entry => entry.amount).sort((a, b) => a - b)
    expect(amounts).toEqual([50, 500])
  })

  it('keeps one row when the same expense is on the device and on the account', () => {
    const storage = memoryStorage({
      rfq_expenses_v1: JSON.stringify([{ id: 'x', date: '2026-12-01', amount: 50, category: 'طعام', note: '' }]),
    })
    const { planned, left } = planFold({ expenses: [expenseRow('a', 50, '2026-12-01T10:00:00Z')] }, storage)
    // Same day, same amount, same category and note: one expense, so nothing to write.
    expect(planned).toHaveLength(0)
    expect(left[0].reason).toBe('already-there')
  })

  it('lets the account win a single value when neither side carries a time, because more than one device shows it', () => {
    const storage = memoryStorage({ rfq_monthly_budget_limit: JSON.stringify(2000) })
    const { planned } = planFold({
      budgets: [{ value: 3000, sourceKey: 'rfq_monthly_budget_limit', collection: 'budgets' }],
    }, storage)
    expect(planned.map(item => item.value)).toEqual([3000])
  })

  it('applies every collection or none: one failed read leaves storage untouched and writes no marker', async () => {
    const storage = memoryStorage()
    const readLegacy = async collection => {
      if (collection === 'khatma') throw new Error('permission-denied')
      return [expenseRow('a', 50, '2026-12-01T10:00:00Z')]
    }
    const result = await foldLegacyIntoLocal({ uid: 'uid-1', readLegacy, storage })
    expect(result.ok).toBe(false)
    expect(result.unreadable).toEqual(['khatma'])
    expect(storage.dump()).toEqual({})
  })

  it('writes once, marks itself, and never runs again for the same account', async () => {
    const storage = memoryStorage()
    const rows = {
      expenses: [expenseRow('a', 50, '2026-12-01T10:00:00Z')],
      budgets: [{ value: 3000, sourceKey: 'rfq_monthly_budget_limit', collection: 'budgets', updatedAt: '2026-12-05T10:00:00Z' }],
      khatma: [],
    }
    const readLegacy = async collection => rows[collection]
    const first = await foldLegacyIntoLocal({ uid: 'uid-1', readLegacy, storage })
    expect(first.ok).toBe(true)
    expect(first.applied.sort()).toEqual(['rfq_expenses_v1', 'rfq_monthly_budget_limit'])
    expect(JSON.parse(storage.getItem('rfq_expenses_v1'))[0].amount).toBe(50)
    expect(JSON.parse(storage.getItem('rfq_monthly_budget_limit'))).toBe(3000)
    expect(JSON.parse(storage.getItem(FOLD_MARKER_KEY))).toMatchObject({ uid: 'uid-1' })

    const before = storage.dump()
    const second = await foldLegacyIntoLocal({ uid: 'uid-1', readLegacy, storage })
    expect(second.skipped).toBe('already-folded')
    expect(storage.dump()).toEqual(before)
  })

  it('names the six old keys the phone has no group for, so they are not silently dropped', () => {
    expect(keysWithoutGroup().map(item => item.key)).toEqual([
      'rfq_household_budget_history', 'rfq_transit_expense_log', 'rfq_trip_logs', 'rfq_trips', 'rfq_net_bill', 'rfq_mob_bill',
    ])
  })
})

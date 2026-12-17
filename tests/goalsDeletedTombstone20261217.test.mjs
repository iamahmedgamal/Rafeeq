import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GOALS_KEY, GOALS_DELETED_KEY, deleteGoal, goalTombstones,
  loadGoals, recordGoalDeletion, saveGoals,
} from '../src/utils/goalsStore.js'

const mem = () => {
  const m = new Map()
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  }
}
const row = id => ({ id, title: 'هدف', category: 'شخصي', due: '', done: false, createdAt: 1 })

test('the sidecar uses the native key and shape', () => {
  assert.equal(GOALS_DELETED_KEY, 'rfq_goals_deleted_v1')
  const st = mem()
  recordGoalDeletion('goal_1', st, 400)
  assert.equal(st.getItem('rfq_goals_deleted_v1'), '[{"id":"goal_1","deletedAt":400}]')
})

test('deleteGoal tombstones first and returns the filtered list', () => {
  const st = mem()
  const rows = [row('goal_1'), row('goal_2')]
  saveGoals(rows, st)
  const next = deleteGoal(rows, 'goal_1', st, 500)
  assert.deepEqual(next.map(r => r.id), ['goal_2'])
  assert.equal(goalTombstones(st).get('goal_1'), 500)
  saveGoals(next, st)
  assert.deepEqual(loadGoals(st).map(r => r.id), ['goal_2'])
})

test('a restored copy of a deleted goal does not come back', () => {
  const st = mem()
  saveGoals([row('goal_1'), row('goal_2')], st)
  saveGoals(deleteGoal(loadGoals(st), 'goal_1', st, 500), st)
  // Another device's copy lands in the local list again (restore merge).
  st.setItem(GOALS_KEY, JSON.stringify([row('goal_1'), row('goal_2')]))
  assert.deepEqual(loadGoals(st).map(r => r.id), ['goal_2'])
  // And saving that merged list does not write the deleted goal back either.
  saveGoals([row('goal_1'), row('goal_2')], st)
  assert.deepEqual(JSON.parse(st.getItem(GOALS_KEY)).map(r => r.id), ['goal_2'])
})

test('the newest stamp per id wins and rows stay sorted by deletion time', () => {
  const st = mem()
  recordGoalDeletion('goal_2', st, 900)
  recordGoalDeletion('goal_1', st, 400)
  recordGoalDeletion('goal_2', st, 100)
  assert.deepEqual(JSON.parse(st.getItem(GOALS_DELETED_KEY)), [
    { id: 'goal_1', deletedAt: 400 },
    { id: 'goal_2', deletedAt: 900 },
  ])
})

test('a corrupt sidecar means no tombstones known, never a crash', () => {
  const st = mem()
  st.setItem(GOALS_DELETED_KEY, '{bad')
  assert.equal(goalTombstones(st).size, 0)
  saveGoals([row('goal_1')], st)
  assert.equal(loadGoals(st).length, 1)
  st.setItem(GOALS_DELETED_KEY, '[{"id":"","deletedAt":1},{"deletedAt":2},null,{"id":"goal_1"}]')
  assert.deepEqual([...goalTombstones(st).entries()], [['goal_1', 0]])
  assert.deepEqual(loadGoals(st), [])
})

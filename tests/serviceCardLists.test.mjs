import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'
import { cardLists, stepsFor } from '../src/utils/servicePapers.js'

// The PNG card read service.docs and service.steps raw, so it printed the lists the screen filters out: the two
// boilerplate openers every cloud record repeats, and a thin variant's papers instead of the record's. A printed card
// is the copy a person keeps, so it has to say what the screen said.
const idCard = BUILTIN.find(s => s.id === 'id-card')

test('the card drops the two boilerplate openers the screen drops', () => {
  const service = { steps: ['حدد نوع الطلب من القائمة', 'راجع مستندات القناة قبل التقديم', 'قدّم الطلب للموظف'] }
  const { steps } = cardLists(service, null)
  assert.deepEqual(steps, ['قدّم الطلب للموظف'])
})

test('the card prints the same steps as the screen for the id card', () => {
  const variant = (VARIANTS['id-card'] || []).find(v => v.id === 'lost')
  assert.deepEqual(cardLists(idCard, variant).steps, stepsFor(idCard, variant))
  assert.equal(cardLists(idCard, variant).steps.length, 5)
})

test('a variant that really carries more papers still wins on the card', () => {
  const service = { docs: ['أ'], steps: ['a'] }
  const variant = { docs: ['أ', 'ب'], steps: ['a', 'b', 'c'] }
  const lists = cardLists(service, variant)
  assert.deepEqual(lists.docs, ['أ', 'ب'])
  assert.deepEqual(lists.steps, ['a', 'b', 'c'])
})

test('the card falls back to the record when the variant is thin', () => {
  const service = { docs: ['أ', 'ب', 'ج'], steps: ['a', 'b'] }
  const variant = { docs: ['أ'], steps: [] }
  const lists = cardLists(service, variant)
  assert.deepEqual(lists.docs, ['أ'])
  assert.deepEqual(lists.steps, ['a', 'b'])
})

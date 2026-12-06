import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'
import { stepsFor } from '../src/utils/servicePapers.js'
import { docText, docCondition } from '../src/utils/serviceTemplate.js'

// The most-used service in the app showed invented steps: a variant's list replaced the record's whenever a variant
// was picked, however thin. بطاقة الرقم القومي holds five steps in the record and its «بدل فاقد» variant holds none,
// so a person who tapped that case saw the variant's list and never the استمارة, the اعتماد, or the documents step.
const idCard = BUILTIN.find(s => s.id === 'id-card')
const lostVariant = (VARIANTS['id-card'] || []).find(v => v.id === 'lost')

test('the id card keeps its five record steps even with a thin variant picked', () => {
  assert.ok(idCard, 'the id card record exists')
  assert.ok(lostVariant, 'the lost variant exists')
  const steps = stepsFor(idCard, lostVariant)
  assert.equal(steps.length, 5, `steps ${steps.length}`)
  assert.ok(steps.some(s => String(s).includes('الاستمارة')), 'the استمارة step is reachable')
})

test('a variant that really carries more steps still wins', () => {
  const service = { steps: ['a'] }
  const variant = { steps: ['a', 'b', 'c'] }
  assert.deepEqual(stepsFor(service, variant), ['a', 'b', 'c'])
})

test('a doc written as text|condition renders as two fields', () => {
  assert.equal(docText('بطاقة قديمة أو تالفة|إن وجدت'), 'بطاقة قديمة أو تالفة')
  assert.equal(docCondition('بطاقة قديمة أو تالفة|إن وجدت'), 'إن وجدت')
  assert.equal(docText({ text: 'قسيمة زواج', condition: 'لمن تغير حالته' }), 'قسيمة زواج')
  assert.equal(docCondition({ text: 'قسيمة زواج', condition: 'لمن تغير حالته' }), 'لمن تغير حالته')
  assert.equal(docText('شهادة ميلاد'), 'شهادة ميلاد')
  assert.equal(docCondition('شهادة ميلاد'), '')
})

test('no document in the catalogue renders a visible pipe', () => {
  const all = [
    ...BUILTIN.flatMap(s => s.docs || []),
    ...Object.values(VARIANTS).flat().flatMap(v => v.docs || [])
  ]
  const leaking = all.map(docText).filter(t => t.includes('|'))
  assert.deepEqual(leaking, [], `${leaking.length} doc rows still carry a pipe`)
})

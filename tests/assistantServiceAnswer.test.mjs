import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { matchService, instantServiceAnswer, buildServiceAnswer } from '../src/utils/assistantService.js'

const ids = new Set(BUILTIN.map(service => service.id))

test('a lost-card question lands on the lost-card service, not the first-issue one', () => {
  assert.equal(matchService('بطاقتي ضاعت أعمل إيه؟')?.id, 'id-lost')
  assert.equal(matchService('فقدت البطاقة')?.id, 'id-lost')
  assert.equal(matchService('عايز أطلع بطاقة لأول مرة')?.id, 'id-card')
  assert.equal(matchService('بطاقة التموين ضاعت')?.id, 'ration-card')
})

test('the answer is built from that service data and says nothing the data does not', () => {
  const service = BUILTIN.find(row => row.id === 'id-lost')
  const answer = instantServiceAnswer('بطاقتي ضاعت أعمل إيه؟')
  assert.equal(answer.serviceId, 'id-lost')
  for (const step of (service.steps || []).slice(0, 1)) assert.ok(answer.text.includes(step.replace(/\([^()]*\)/g, '').trim().slice(0, 40)))
  const fee = answer.facts.find(fact => fact.label === 'الرسوم')
  assert.ok(fee && fee.value.includes(service.fees[0].price))
  assert.ok(answer.facts.some(fact => fact.label === 'المكتب' && fact.value.includes('السجل المدني')))
  assert.equal(answer.sourceUrl, service.sourceUrl)
  assert.ok(answer.checkedAt)
})

test('no markdown and no honorifics reach the screen', () => {
  for (const question of ['بطاقتي ضاعت أعمل إيه؟', 'الفيش الجنائي', 'عايز أطلع جواز سفر', 'كام سعر البنزين']) {
    const answer = instantServiceAnswer(question)
    const shown = [answer.text, ...answer.facts.map(fact => fact.value)].join('\n')
    assert.doesNotMatch(shown, /\*\*|##|`/, question)
    assert.doesNotMatch(shown, /يا فندم|حضرتك/, question)
  }
})

test('a question the directory cannot answer stays with the model', () => {
  assert.equal(matchService('ازاي أظبط إيجار شقة في مصر الجديدة؟'), null)
  assert.equal(matchService('ايه أقرب مترو لرمسيس'), null)
  assert.equal(instantServiceAnswer(''), null)
})

test('every curated rule points at a service that exists in the dataset', () => {
  for (const question of ['الفيش', 'شهادة ميلاد', 'توكيل', 'مخالفات', 'عداد كودي', 'سجل تجاري', 'تكافل', 'شيكات مرتدة']) {
    const service = matchService(question)
    assert.ok(service && ids.has(service.id), question)
  }
})

test('research notes in the source data never become chat copy', () => {
  const answer = buildServiceAnswer(BUILTIN.find(row => row.id === 'criminal-record'), { question: 'الفيش الجنائي' })
  assert.doesNotMatch(answer.text, /لم نثبت|لم نتحقق|غير متحقق/)
})

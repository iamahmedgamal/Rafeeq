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
  // The first row on this service states that no tariff is published, so the answer carries the figure from the
  // press row that does have one, and says where it came from in the same line.
  const priced = service.fees.find(row => String(row.price || '').trim())
  assert.ok(fee && fee.value.includes(priced.price), 'the answer lost the fee line')
  // The badge follows the row it came from: a press figure says it is unofficial, and a figure the authority
  // publishes on its own page prints as itself. The lost-card fee became a published figure on 8 Dec 2026, so the
  // answer prints it bare, and the disclaimer still rides along whenever the priced row is press-sourced.
  if (priced.state === 'current') assert.doesNotMatch(fee.value, /غير رسمي/, 'an official figure must not be labelled unofficial')
  else assert.match(fee.value, /غير رسمي/, 'the answer prints a press figure without saying it is not official')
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

test('a figure from a page with no update date is not printed as a current price', () => {
  const service = BUILTIN.find(row => row.id === 'car-license-renewal')
  const answer = buildServiceAnswer(service, { question: 'تجديد رخصة العربية' })
  const fee = answer.facts.find(fact => fact.label === 'الرسوم')
  assert.match(fee.value, /صفحة بلا تاريخ/, 'the answer prints an undated figure with nothing said about its date')
  assert.ok(fee.value.includes('225'), 'the answer lost the published figure')
})

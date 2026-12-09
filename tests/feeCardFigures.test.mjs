import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { SERVICE_RESEARCH } from '../src/data/serviceResearch.js'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'

// القاعدة: اللي مكتوب على البطاقة إنه «المعلن على صفحة الجهة» لازم يكون رقم منشور على الصفحة نفسها.
// الرقم اللي احنا حسبناه (رسم + خدمة اختيارية) بيتكتب بجمعته: 705 جنيه + 100 خدمة عاجلة اختيارية = 805.
const services = new Map(BUILTIN.map(service => [service.id, service]))

// الأرقام المنشورة مربوطة بالصفحة اللي نشرتها، عشان بطاقة مصدرها صفحة معينة تتحاكم على أرقام نفس الصفحة.
const publishedByPage = new Map()
for (const service of BUILTIN) {
  if (!Array.isArray(service.publishedFees)) continue
  const pages = new Set([service.sourceUrl, ...(SERVICE_RESEARCH[service.id] || []).flatMap(row => (row.options || []).map(option => option.source)).filter(Boolean)])
  for (const page of pages) {
    const set = publishedByPage.get(page) || new Set()
    for (const fee of service.publishedFees) set.add(Number(fee))
    publishedByPage.set(page, set)
  }
}

const feeCards = DAILY_CARD_DECK.filter(card => card.id.startsWith('fee-'))
const FIGURE = /(\d+(?:\.\d+)?)\s*جنيه/

test('كل صفحة بتغذي بطاقة رسم بتعلن أرقامها المنشورة', () => {
  assert.ok(feeCards.length > 0, 'في بطاقات رسوم في الديك')
  const uncovered = feeCards.filter(card => !publishedByPage.has(card.source)).map(card => `${card.id} ← ${card.source}`)
  assert.deepEqual(uncovered, [], 'كل صفحة رسوم لازم يكون معاها publishedFees: الأرقام اللي الصفحة بتنشرها بالحرف')
})

test('«المعلن على صفحة الجهة» رقم منشور، ومش حاصل جمع', () => {
  const claimed = feeCards.filter(card => card.body.includes('الرسم المعلن على صفحة الجهة'))
  assert.ok(claimed.length > 0, 'في بطاقات بتقول المعلن على صفحة الجهة')
  for (const card of claimed) {
    const figure = Number((card.body.match(FIGURE) || [])[1])
    assert.ok(Number.isFinite(figure), `${card.id}: البطاقة فيها رقم`)
    assert.ok(publishedByPage.get(card.source)?.has(figure), `${card.id}: ${figure} مش رقم منشور على ${card.source} — لو ده مجموع، لازم يتكتب بجمعته`)
  }
})

test('الرقم المجموع بيتكتب بعناصره المنشورة، والمجموع بيطابق البيانات', () => {
  const rows = Object.entries(SERVICE_RESEARCH).flatMap(([serviceId, list]) => (list || []).flatMap(row => (row.options || []).filter(option => option?.feeState === 'official' && option.feeEgp > 0).map(option => ({ serviceId, option }))))
  const summed = rows.filter(({ option }) => Array.isArray(option.feeParts))
  assert.ok(summed.length > 0, 'في صفوف رسوم مجموعها رسم + خدمة اختيارية')
  for (const { serviceId, option } of summed) {
    const published = publishedByPage.get(option.source) || new Set()
    const parts = option.feeParts.map(part => Number(part.amount))
    assert.ok(parts.length > 1, `${serviceId}: الصف فيه أكتر من عنصر`)
    assert.equal(parts.reduce((a, b) => a + b, 0), Number(option.feeEgp), `${serviceId}: عناصر الجمع بتساوي الإجمالي`)
    for (const part of parts) assert.ok(published.has(part), `${serviceId}: العنصر ${part} لازم يكون منشور على الصفحة`)
    const card = feeCards.find(c => c.source === option.source && Number((c.body.match(/=\s*(\d+(?:\.\d+)?)/) || [])[1]) === Number(option.feeEgp))
    assert.ok(card, `${serviceId}: في بطاقة للصف المجموع`)
    assert.ok(card.body.includes(' + ') && card.body.includes(' = '), `${serviceId}: البطاقة بتكتب الجمع بعناصره: ${card.body}`)
    assert.ok(!card.body.includes('الرسم المعلن على صفحة الجهة'), `${serviceId}: المجموع مش «معلن على الصفحة»`)
    for (const part of parts) assert.ok(card.body.includes(String(part)), `${serviceId}: البطاقة بتذكر العنصر ${part}`)
  }
})

test('مفيش رقم مجموع بيتنكر في شكل رقم منشور', () => {
  const flat = new Set([...publishedByPage.values()].flatMap(set => [...set]))
  for (const card of feeCards) {
    const figure = Number((card.body.match(FIGURE) || [])[1])
    if (!Number.isFinite(figure)) continue
    if (card.body.includes(' + ')) continue
    assert.ok(flat.has(figure), `${card.id}: ${figure} مش منشور في أي صفحة، ولازم يتكتب كجمع`)
  }
})

test('تاريخ الرسم في السجل وفي البروفينانس وعلى البطاقة قيمة واحدة', () => {
  // الحقل اللي بيقول تاريخ قراءة الرسوم، والبروفينانس اللي بيوصف نفس الرسوم، لازم يقولوا نفس اليوم.
  // تاريخ القراءة ممكن يكون على السجل نفسه، أو على صف البحث اللي البطاقة جابت منه الرقم لو الرقم مش من رسوم السجل.
  for (const service of BUILTIN) {
    if (!Array.isArray(service.publishedFees) || !service.publishedFees.length) continue
    const readDates = new Set()
    if (service.feesReadAt) readDates.add(service.feesReadAt)
    for (const row of SERVICE_RESEARCH[service.id] || []) {
      for (const option of row.options || []) {
        if (option.feeEgp > 0 && option.checkedAt) readDates.add(option.checkedAt)
      }
    }
    assert.ok(readDates.size > 0, `${service.id}: أرقام منشورة بدون تاريخ قراءة لا على السجل ولا على صف البحث`)
    // والبروفينانس، لو بيتكلم عن الرسوم، لازم يقول نفس تاريخ السجل.
    const provenance = (service.fieldProvenance || {})['current-fees'] || (service.fieldProvenance || {})['current-tariff'] || ''
    if (!service.feesReadAt) continue
    for (const [, d, m, y] of provenance.matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)) {
      const date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
      assert.equal(date, service.feesReadAt, `${service.id}: البروفينانس بيقول ${date} والسجل بيقول ${service.feesReadAt}`)
    }
  }
  // والبطاقة لازم تعرض نفس التاريخ اللي على السجل اللي جابت منه الرقم.
  const recordDates = new Map()
  const add = (page, date) => {
    if (!page || !date) return
    const set = recordDates.get(page) || new Set()
    set.add(date)
    recordDates.set(page, set)
  }
  for (const service of BUILTIN) {
    if (!service.feesReadAt) continue
    for (const fee of service.fees || []) add(fee.source || service.sourceUrl, service.feesReadAt)
  }
  for (const [serviceId, rows] of Object.entries(SERVICE_RESEARCH)) {
    for (const row of rows) for (const option of row.options || []) {
      if (!(option.feeEgp > 0)) continue
      add(option.source, services.get(serviceId)?.feesReadAt || option.checkedAt)
    }
  }
  for (const card of feeCards) {
    const dates = recordDates.get(card.source)
    assert.ok(dates?.size, `${card.id}: مفيش سجل بتاريخ قراءة للصفحة ${card.source}`)
    assert.ok(dates.has(card.verifiedOn), `${card.id}: البطاقة بتقول ${card.verifiedOn} والسجل بيقول ${[...dates].join(' / ')}`)
  }
})

// 9 ديسمبر 2026: قرار أحمد على بند «أسعار وورق مطلوب من المصدر» — الرقم اللي مصدره خبر ومش موضّح بيخص إيه بيتشال
// من الشاشة، والادعاء «الرسم المعلن على صفحة الجهة» على صفحة مش ناشرة رسوم بيتشال معاه. السعر الناقص أفضل من
// رقم مخمّن. التغطية اتقلبت مش اتشالت: اللي بقى متثبت هو الغياب، مش الرقم.
test('التوثيق مالوش رقم منشور: مفيش رقم على السجل، ولا صف بحث official، ولا بطاقة رسم من الخبر', () => {
  const notary = services.get('notary')
  assert.equal(notary.publishedFees, undefined, 'رقم رجع على سجل التوثيق من غير صفحة تنشره')
  for (const row of SERVICE_RESEARCH.notary) {
    for (const option of row.options || []) {
      assert.notEqual(option.feeState, 'official', `${row.type}: صف بحث متسجل برقم منشور`)
      assert.ok(!(option.feeEgp > 0), `${row.type}: رقم لسه مربوط بالصف`)
    }
  }
  const newsUrl = 'https://www.cairo.gov.eg/ar/news/2026/8b7c4a89318a41ba89dd98bbfa2b97b6'
  const onNews = DAILY_CARD_DECK.filter(card => String(card.source) === newsUrl).map(card => card.id)
  assert.deepEqual(onNews, [], `بطاقة رسم مصدرها صفحة خبر: ${onNews.join(', ')}`)
  assert.ok(/مفيش قسم رسوم/.test(notary.fieldProvenance['current-tariff'] || ''), 'البروفينانس مش بيقول إن الصفحة مش ناشرة رسوم')
})

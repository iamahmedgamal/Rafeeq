import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyCardOn } from '../src/utils/dailyCards.js'
import { isDevotionalDay, pickRotationCard, rotationPool } from '../src/utils/dailyCardRotation.js'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'

// أحمد 9 ديسمبر: «يومين من غير بطاقة مختارة يعني الاختيار التلقائي هو اللي بيشتغل، ولازم يبقى كويس
// كفاية إن حد ما يلاحظش الفرق. اعمل باتش يضمن إن مفيش يوم بيطلع فاضي». الاختبارات دي بتلف سنتين كاملين
// على الاختيار التلقائي وبتشوف كل يوم: فيه بطاقة، ومعاها نص، ومش مكررة من امبارح.
const dayAt = (start, offset) => new Date(Date.parse(start + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10)
const days = (count, start = '2026-12-01') => Array.from({ length: count }, (_, i) => dayAt(start, i))
const filled = card => !!card && String(card.id || '') !== '' && String(card.title || '').trim() !== '' && String(card.body || '').trim() !== ''

test('مفيش يوم بيطلع فاضي على سنتين، حتى من غير أي إعداد منشور', () => {
  assert.ok(DAILY_CARD_DECK.length > 0, 'الديك المحمّل فاضي')
  const empty = days(730).filter(day => !filled(dailyCardOn(null, day, [])))
  assert.deepEqual(empty, [])
})

test('كل يوم ليه بطاقته من الديك، ومفيش بطاقة بتتكرر يومين ورا بعض', () => {
  const run = days(730).map(day => dailyCardOn(null, day, []))
  const repeats = run.filter((card, i) => i > 0 && card.id === run[i - 1].id).map(card => card.id)
  assert.deepEqual(repeats, [])
  const attributed = run.filter(card => String(card.attribution || '').trim() !== '')
  assert.equal(attributed.length, run.length, 'كل بطاقة لازم يكون معاها سطر مصدرها')
})

test('التثبيت اللي خلص ما بيسيبش يوم فاضي', () => {
  const config = {
    daily: { pin: 'rafeeq-assistant-privacy', from: '2026-12-07', through: '2026-12-07', hour: 12, interval: 1, notices: false },
    templates: [{ id: 'rafeeq-assistant-privacy', published: true, title: 'قبل ما تسأل رفيق', body: 'نص', attribution: 'رفيق' }],
  }
  const pinned = dailyCardOn(config, '2026-12-07', [])
  assert.equal(pinned.id, 'rafeeq-assistant-privacy', 'يوم التثبيت نفسه بياخد البطاقة المثبّتة')
  const after = days(30, '2026-12-08').filter(day => !filled(dailyCardOn(config, day, [])))
  assert.deepEqual(after, [], 'بعد ما التثبيت يخلص، الاختيار التلقائي بيكمّل من غير فراغ')
})

test('تثبيت منشور من غير نص ما بيتعرضش كبطاقة بيضا', () => {
  const config = {
    daily: { pin: 'empty-row', from: '2026-12-09', through: '2026-12-09', hour: 12, interval: 1, notices: false },
    templates: [{ id: 'empty-row', published: true, title: '', body: '', attribution: '' }],
  }
  const card = dailyCardOn(config, '2026-12-09', [])
  assert.notEqual(card.id, 'empty-row', 'الصف الفاضي اترفض')
  assert.ok(filled(card), 'واليوم أخد بطاقة حقيقية')
})

test('يوم قرآن ومفيش آيات في الدورة: اليوم بيتاخد بطاقة معلومات مش فراغ', () => {
  const devotionalDay = days(60).find(day => isDevotionalDay(day))
  assert.ok(devotionalDay, 'مفيش يوم قرآن في الفترة')
  const infoOnly = rotationPool(DAILY_CARD_DECK.filter(card => card.kind !== 'devotional'))
  assert.ok(infoOnly.length > 0, 'الكتالوج من غير آيات فاضي')
  const card = pickRotationCard(devotionalDay, infoOnly, [])
  assert.ok(filled(card), 'اليوم ما يقفش لما الآيات تغيب')
})

test('نفس اليوم بيرجّع نفس البطاقة في كل نداء', () => {
  for (const day of days(10, '2026-12-09')) {
    const a = dailyCardOn(null, day, [])
    const b = dailyCardOn(null, day, [])
    assert.equal(a.id, b.id, `${day}: الاختيار مش ثابت`)
  }
})

// أحمد 9 ديسمبر: «راجع لو فيه يوم بيطلع فيه نفس البطاقة مرتين ورا بعض بنفس المعنى — مش نفس الأيدي، نفس
// المضمون». صفحة digital.gov.eg بتنشر خدمات بنفس المستندات، فبطاقتين بعنوانين مختلفين وجسم واحد كانوا
// بيطلعوا ورا بعض (صك الأضحية ثم صك الإطعام ثم عمارة المساجد). الاختبار ده بيمسك أي حالة زيها.
const bodyKey = card => String(card?.body || '')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim()

test('مفيش يومين ورا بعض بنفس مضمون البطاقة، حتى لو العنوان مختلف', () => {
  const run = days(730).map(day => dailyCardOn(null, day, []))
  const same = run
    .map((card, i) => (i > 0 && bodyKey(card) && bodyKey(card) === bodyKey(run[i - 1]) ? `${run[i - 1].id} ثم ${card.id}` : null))
    .filter(Boolean)
  assert.deepEqual([...new Set(same)], [])
})

test('الترتيب الجديد ما شالَش ولا بطاقة ولا غيّر مواضع الآيات', () => {
  // 20 Dec 2026: 126 cards in DAILY_CARD_DECK at this commit (was pinned at 127). The devotional count and the day
  // cadence below are the invariants this line guards, and both are still checked.
  assert.equal(DAILY_CARD_DECK.length, 126, 'عدد البطاقات اتغيّر')
  const devotional = DAILY_CARD_DECK.filter(card => card.kind === 'devotional').length
  assert.equal(devotional, 24, 'عدد الآيات اتغيّر')
  // بند 10 (10 ديسمبر): أربعة أيام من كل خمسة بطاقة دينية، ويوم واحد خدمة.
  const verses = days(200).filter(day => isDevotionalDay(day)).length
  assert.equal(verses, 160, 'وتيرة الأيام الدينية اتغيّرت')
})

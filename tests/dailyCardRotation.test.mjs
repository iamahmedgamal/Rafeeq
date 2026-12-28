import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { DEVOTIONAL_EVERY, SOURCE_CAP, cardFamily, isDevotionalDay, pickRotationCard, readLabel, rotationPool, withReadLabel } from '../src/utils/dailyCardRotation.js'
import { DAILY_CARD_DECK } from '../src/data/dailyCardDeck.js'
import { budgetCard, goalCard, personalCards, transitCard } from '../src/utils/dailyCardPersonal.js'

const info = (id, source) => ({ id, kind: 'information', source, title: id, body: 'b', attribution: 'x · قراءة 2026-12-07', verifiedOn: '2026-12-07', sourceName: 'جهة', palette: 'nile' })
const verse = id => ({ id, kind: 'devotional', source: `https://quran.com/${id}`, title: id, body: 'b', attribution: 'قرآن · قراءة 2026-12-08', verifiedOn: '2026-12-08', sourceName: 'quran.com', palette: 'sand' })
const days = n => Array.from({ length: n }, (_, i) => new Date(Date.parse('2026-12-09T00:00:00Z') + i * 86400000).toISOString().slice(0, 10))

test('أربعة أيام من كل خمسة بطاقة دينية، ويوم واحد خدمة — ولو الديك كبر أو صغر', () => {
  const pool = [...Array.from({ length: 12 }, (_, i) => verse('q' + i)), ...Array.from({ length: 40 }, (_, i) => info('i' + i, 'https://a'))]
  const picked = days(100).map(day => pickRotationCard(day, pool))
  const devotional = picked.filter(card => card.kind === 'devotional').length
  assert.equal(devotional, 80, `الديني طلع ${devotional} من 100 — المفروض أربعة من خمسة`)
  const week = days(5).map(day => isDevotionalDay(day))
  assert.equal(week.filter(Boolean).length, 4, 'في أي 5 أيام ورا بعض فيه 4 أيام بطاقة دينية ويوم خدمة')
})

test('بطاقة المستخدم بتيجي في مكانها وما بتقعد يومين ورا بعض، والديك بيفضل يمشي كل يوم', () => {
  // أربع آيات مقابل أربع بطاقات معلومات: النسبة الجديدة (٤ ديني : ١ خدمة) بتحتاج ديك ديني كفاية
  // عشان اختبار «مفيش بطاقة تتكرر يومين ورا بعض» يفضل معناه حقيقي.
  const pool = [info('i1', 'https://a'), info('i2', 'https://b'), info('i3', 'https://c'), info('i4', 'https://d'),
    verse('q1'), verse('q2'), verse('q3'), verse('q4'), verse('q5')]
  const mine = [{ id: 'me-1', kind: 'personal' }, { id: 'me-2', kind: 'personal' }]
  // بند 10: بطاقة المستخدم بتيجي في يوم خدمة (واحد من خمسة) وكل ١٤ يوم خدمة، فالنافذة لازم تكون أوسع
  // عشان تشوف البطاقتين بتلف بينهم.
  const week = days(400)
  const withMine = week.map(day => pickRotationCard(day, pool, mine))
  for (const day of week.filter(day => isDevotionalDay(day))) assert.equal(pickRotationCard(day, pool, mine).kind, 'devotional', `${day}: يوم قرآن واتغيّر بوجود بيانات المستخدم`)
  // الوعد «كل يوم بطاقة جديدة» بيقف على ده: مفيش بطاقة بترجع في اليوم اللي بعده، لا من الديك ولا من بيانات المستخدم.
  for (let i = 1; i < withMine.length; i += 1) assert.notEqual(withMine[i].id, withMine[i - 1].id, `البطاقة ${withMine[i].id} اتكررت يومين ورا بعض`)
  const personalDays = withMine.filter(card => card.kind === 'personal')
  assert.ok(personalDays.length > 0, 'بطاقة المستخدم اختفت خالص')
  assert.ok(personalDays.length <= Math.ceil(withMine.length / 7), `بطاقة المستخدم طلعت ${personalDays.length} من ${withMine.length} يوم — أكتر من مرة في الأسبوع`)
  assert.ok(withMine.some(card => card.kind !== 'personal' && card.kind !== 'devotional'), 'الديك مابقاش يطلع مع وجود بيانات المستخدم')
  assert.deepEqual([...new Set(personalDays.map(card => card.id))].sort(), ['me-1', 'me-2'], 'بطاقات المستخدم بتلف بينها')
})

test('الدورة بتبادل العائلات، فمفيش أسبوع كامل من «الأوراق المطلوبة»', () => {
  const real = rotationPool(DAILY_CARD_DECK)
  const families = real.map(cardFamily)
  assert.ok(new Set(families).size >= 3, 'الدورة فيها أقل من ٣ عائلات')
  let run = 1
  let longest = 1
  for (let i = 1; i < families.length; i += 1) {
    run = families[i] === families[i - 1] ? run + 1 : 1
    if (run > longest) longest = run
  }
  assert.ok(longest <= 3, `عائلة واحدة فضلت ${longest} أيام ورا بعض في الدورة`)
  // الدورة بعد ما كبرت: رسوم 10 من 118، يعني بطاقة رسوم كل 12 يوم تقريباً. عشر أيام ورا بعض من غير
  // رسوم حاجة طبيعية بالحساب، فالنافذة اللي بنقيس عليها 20 يوم: جواها لازم العائلات التلاتة تبان.
  for (let start = 0; start + 20 <= families.length; start += 1) {
    assert.ok(new Set(families.slice(start, start + 20)).size >= 3, `عشرين يوم من ${start} فيهم أقل من ٣ عائلات`)
  }
})

test('سقف ٤ بطاقات من نفس صفحة المصدر في الدورة، والكتالوج ما بينقصش', () => {
  const deck = [...Array.from({ length: 12 }, (_, i) => info('passport-' + i, 'https://passports')), ...Array.from({ length: 7 }, (_, i) => info('cert-' + i, 'https://cert')), info('other', 'https://other')]
  const pool = rotationPool(deck)
  const fromPassports = pool.filter(card => card.source === 'https://passports').length
  const fromCert = pool.filter(card => card.source === 'https://cert').length
  assert.equal(fromPassports, SOURCE_CAP, 'صفحة الجوازات لسه بتغذي الدورة بأكتر من السقف')
  assert.equal(fromCert, SOURCE_CAP)
  assert.equal(deck.length, 20, 'الكتالوج بيفضل فيه كل البطاقات')
  assert.equal(pool.length, 9)
})

test('الرقم بيفضل، وتاريخ القراءة بيفضل، واللي بيتغيّر بعد ٣٠ يوم إنه يقول «آخر قراءة»', () => {
  const card = info('fee', 'https://a')
  const fresh = withReadLabel(card, '2026-12-20')
  const old = withReadLabel(card, '2027-01-31')
  assert.equal(fresh.attribution, 'جهة · قراءة 7 ديسمبر 2026', 'القراءة الجديدة بتقول «قراءة»')
  assert.equal(old.attribution, 'جهة · آخر قراءة 7 ديسمبر 2026', 'القديمة بتقول «آخر قراءة»')
  assert.equal(old.readStale, true)
  assert.equal(old.body, card.body, 'النص والرقم ما اتغيّرش')
  assert.equal(readLabel('2026-12-07', '2027-01-06'), 'قراءة 7 ديسمبر 2026', '30 يوم بالظبط لسه «قراءة»')
  assert.equal(readLabel('2026-12-07', '2027-01-07'), 'آخر قراءة 7 ديسمبر 2026', '31 يوم «آخر قراءة»')
})

test('مصروف الشهر والمشاوير من الصفوف المحفوظة، ولو مفيش صف مفيش بطاقة', () => {
  const budget = budgetCard([{ id: 'm_' + Date.parse('2026-12-05T10:00:00Z'), month: 'ديسمبر 2026', total: 1240 }])
  assert.equal(budget.id, 'me-budget-month')
  assert.match(budget.body, /1240/)
  assert.equal(budget.verifiedOn, '2026-12-05', 'تاريخ الصف هو تاريخ القراءة')
  const transit = transitCard([
    { id: 'tr_1', label: 'مترو', cost: 15, at: '2026-12-02T08:00:00Z' },
    { id: 'tr_2', label: 'مترو', cost: 15, at: '2026-12-08T08:00:00Z' },
    { id: 'tr_3', label: 'أتوبيس', cost: 10, at: '2026-11-20T08:00:00Z' }
  ], '2026-12-09')
  assert.equal(transit.id, 'me-transit-month')
  assert.match(transit.body, /مشوارين/)
  assert.match(transit.body, /30/)
  assert.equal(budgetCard([]), null, 'مفيش صف مفيش بطاقة')
  assert.equal(transitCard([], '2026-12-09'), null)
  assert.equal(goalCard([], '2026-12-09'), null)
})

test('أقرب هدف هو اللي بيطلع، وفاضل كام يوم بيتحسب من تاريخه', () => {
  const goals = [
    { id: 'g1', title: 'أجدد الرخصة', category: 'شخصي', due: '2026-12-25' },
    { id: 'g2', title: 'أخلص الختمة', category: 'ديني', due: '2026-12-11' },
    { id: 'g3', title: 'فات', category: 'شخصي', due: '2026-12-01' }
  ]
  const card = goalCard(goals, '2026-12-09')
  assert.equal(card.title, 'هدفك القريب', 'عنوان الكارت ثابت ومقروء')
  assert.match(card.body, /الختمة/, 'الهدف الأقرب هو اللي بيطلع، واسمه بيفتح السطر')
  assert.match(card.body, /فاضل يومين/)
  const all = personalCards({ budget: [{ id: 'm_' + Date.parse('2026-12-05T10:00:00Z'), month: 'ديسمبر 2026', total: 900 }], transit: [{ id: 'tr_1', cost: 15, at: '2026-12-08T08:00:00Z' }], goals }, '2026-12-09')
  assert.equal(all.length, 3, 'التلاتة بيطلعوا مع بعض لما بياناتهم موجودة')
  assert.ok(all.every(card => card.kind === 'personal' && card.verifiedOn && card.attribution.includes('قراءة')))
})

test('ورق ناقص في مشوار محفوظ: البطاقة بتسمّي الناقص والخدمة، وبتختفي لما مفيش ناقص', async () => {
  const { tripPapersCard } = await import('../src/utils/dailyCardPersonal.js')
  const { tripRows } = await import('../src/utils/tripPapers.js')
  const service = { id: 'passport', name: 'جواز السفر', docs: ['صورة البطاقة', 'شهادة الميلاد'], documentKeys: ['photo', 'birth'] }
  const rows = tripRows([{ k: 'passport.x', svc: 'passport', v: null }], id => (id === 'passport' ? service : null), () => [])
  const card = tripPapersCard(rows, {}, '2026-12-09')
  assert.ok(card, 'فيه ناقص فالبطاقة بتطلع')
  assert.equal(card.id, 'me-trip-papers')
  assert.match(card.body, /جواز السفر/, 'بتسمّي الخدمة')
  assert.match(card.body, /صورة البطاقة/, 'وبتسمّي الورقة الناقصة')
  assert.equal(card.verifiedOn, '2026-12-09')
  assert.equal(tripPapersCard(rows, { 'passport.x.photo': true, 'passport.x.birth': true }, '2026-12-09'), null, 'كل أوراقه جاهزة مفيش بطاقة')
  assert.equal(tripPapersCard([], {}, '2026-12-09'), null, 'مفيش مشاوير مفيش بطاقة')
})

test('حماية من الحذف (مش تست سلوك): البطاقة بتتحسب في App، مربوطة بإشارة تغيّر البيانات، وبتتسلّم للشاشة كـprop', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const gallery = readFileSync(new URL('../src/components/CardsGallery.jsx', import.meta.url), 'utf8')
  // الحساب نفسه متغطّي بسلوك في تستات dailyCardPersonal؛ اللي هنا بيحمي الوصلات: لو الحساب اتنقل
  // للشاشة، أو الإشارة اللي بتخلّيه يتجدّد اتشالت من الاعتماديات، ده بيسقط. مفيش React هنا نعيد فيه الحساب.
  assert.match(app, /subscribeAppData\(\{win:window,doc:document,restoredEvent:RESTORED_EVENT/, 'البطاقة بتتجدّد لما بيانات الجهاز أو اليوم يتغيّروا')
  assert.match(app, /\},\[appDataTick\]\)/, 'والاعتماديات فيها إشارة البيانات')
  assert.match(app, /useDailyCardToday\(dailyConfig, cardPersonal/, 'والبطاقة بتتحسب في App من الهوك الواحد')
  assert.match(app, /personal=\{cardPersonal\}/, 'والنتيجة بتتسلّم للشاشة')
  assert.match(gallery, /personal=\[\]/, 'الشاشة بتاخد البطاقات كـprop')
  assert.match(gallery, /useDailyCardToday\(config, personal/, 'وبتسلّمها للهوك اللي بيدمجها مع بطاقات الجهاز')
  assert.doesNotMatch(gallery, /from '\.\.\/data\/services/, 'الشاشة ما بتحمّلش الخدمات تاني')
})

test('فاتورة آخر شهر سجّلته: الأرقام من صف له تاريخ، ولو مفيش صف مفيش بطاقة', async () => {
  const { billCard } = await import('../src/utils/dailyCardPersonal.js')
  const card = billCard([{ id: 'm_' + Date.parse('2026-12-05T10:00:00Z'), month: 'ديسمبر 2026', total: 900, elec: 320, water: 90, gas: 40 }])
  assert.ok(card, 'فيه صف فالبطاقة بتطلع')
  assert.equal(card.id, 'me-bill-month')
  assert.match(card.body, /ديسمبر 2026 — كهربا 320/, 'الشهر والأرقام بينهم شرطة، مش نقطتين بيتفرقوا')
  assert.match(card.body, /كهربا 320/)
  assert.match(card.body, /مياه 90/)
  assert.equal(card.verifiedOn, '2026-12-05', 'تاريخ الصف هو تاريخ القراءة')
  assert.equal(billCard([]), null)
  assert.equal(billCard([{ id: 'm_' + Date.parse('2026-12-05T10:00:00Z'), month: 'ديسمبر', total: 900 }]), null, 'من غير فواتير مفيش بطاقة')
})

test('ورد الختمة: عدد الأيام المعلّمة في آخر 7 أيام، وما بيتعدّاش أسبوع', async () => {
  const { khatmahCard } = await import('../src/utils/dailyCardPersonal.js')
  const done = { '2026-12-09': true, '2026-12-08': true, '2026-12-03': true, '2026-11-30': true }
  const card = khatmahCard(done, '2026-12-09')
  assert.equal(card.id, 'me-khatmah-week')
  assert.match(card.body, /علّمت ورد الختمة في 3 من آخر 7 أيام/, 'تلات أيام في آخر 7 بس، واللي قبل كده ما بيتحسبش')
  assert.equal(khatmahCard({ '2026-11-30': true }, '2026-12-09'), null, 'مفيش ورد الأسبوع ده مفيش بطاقة')
  assert.equal(khatmahCard({ '2026-12-09': false }, '2026-12-09'), null, 'اليوم اللي اتشال ما بيتحسبش')
})

import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { DEVOTIONAL_EVERY, SOURCE_CAP, isDevotionalDay, pickRotationCard, readLabel, rotationPool, withReadLabel } from '../src/utils/dailyCardRotation.js'
import { budgetCard, goalCard, personalCards, transitCard } from '../src/utils/dailyCardPersonal.js'

const info = (id, source) => ({ id, kind: 'information', source, title: id, body: 'b', attribution: 'x · قراءة 2026-12-07', verifiedOn: '2026-12-07', sourceName: 'جهة', palette: 'nile' })
const verse = id => ({ id, kind: 'devotional', source: `https://quran.com/${id}`, title: id, body: 'b', attribution: 'قرآن · قراءة 2026-12-08', verifiedOn: '2026-12-08', sourceName: 'quran.com', palette: 'sand' })
const days = n => Array.from({ length: n }, (_, i) => new Date(Date.parse('2026-12-09T00:00:00Z') + i * 86400000).toISOString().slice(0, 10))

test('القرآن يوم من كل خمسة بالظبط، ولو الديك كبر أو صغر', () => {
  const pool = [...Array.from({ length: 12 }, (_, i) => verse('q' + i)), ...Array.from({ length: 40 }, (_, i) => info('i' + i, 'https://a'))]
  const picked = days(100).map(day => pickRotationCard(day, pool))
  const devotional = picked.filter(card => card.kind === 'devotional').length
  assert.equal(devotional, 20, `القرآن طلع ${devotional} من 100 — المفروض واحد من خمسة`)
  const week = days(5).map(day => isDevotionalDay(day))
  assert.equal(week.filter(Boolean).length, 1, 'في أي 5 أيام ورا بعض فيه يوم قرآن واحد بس')
})

test('البطاقة المحسوبة من بيانات المستخدم بتاخد اليوم، والقرآن ما بيتزحش', () => {
  const pool = [info('i1', 'https://a'), info('i2', 'https://b'), verse('q1')]
  const mine = [{ id: 'me-1', kind: 'personal' }, { id: 'me-2', kind: 'personal' }]
  const plain = days(20).map(day => pickRotationCard(day, pool))
  const withMine = days(20).map(day => pickRotationCard(day, pool, mine))
  const devotionalDays = days(20).filter(day => isDevotionalDay(day))
  for (const day of devotionalDays) {
    assert.equal(pickRotationCard(day, pool, mine).kind, 'devotional', `${day}: يوم قرآن واتغيّر`)
  }
  assert.equal(plain.length, 20)
  const mineInfo = withMine.filter(card => card.kind !== 'devotional').map(card => card.id)
  assert.ok(mineInfo.length > 0, 'فيه أيام عادية')
  assert.ok(mineInfo.every(id => id.startsWith('me-')), 'مفيش يوم عادي رجع بطاقة ثابتة مع وجود بيانات')
  assert.deepEqual([...new Set(mineInfo)].sort(), ['me-1', 'me-2'], 'بطاقات المستخدم بتلف بينها')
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
  assert.equal(fresh.attribution, 'جهة · قراءة 2026-12-07', 'القراءة الجديدة بتقول «قراءة»')
  assert.equal(old.attribution, 'جهة · آخر قراءة 2026-12-07', 'القديمة بتقول «آخر قراءة»')
  assert.equal(old.readStale, true)
  assert.equal(old.body, card.body, 'النص والرقم ما اتغيّرش')
  assert.equal(readLabel('2026-12-07', '2027-01-06'), 'قراءة 2026-12-07', '30 يوم بالظبط لسه «قراءة»')
  assert.equal(readLabel('2026-12-07', '2027-01-07'), 'آخر قراءة 2026-12-07', '31 يوم «آخر قراءة»')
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
  assert.match(app, /\},\[tab,appDataTick\]\)/, 'والاعتماديات فيها إشارة البيانات، مش التاب لوحده')
  assert.match(app, /personal=\{cardPersonal\}/, 'والنتيجة بتتسلّم للشاشة')
  assert.match(gallery, /personal=\[\]/, 'الشاشة بتاخد البطاقات كـprop')
  assert.match(gallery, /\.\.\.\(personal\|\|\[\]\)/, 'وبتدمجها مع بطاقات الجهاز')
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
  assert.match(card.body, /علّمت 3 من آخر 7 أيام/, 'تلات أيام في آخر 7 بس، واللي قبل كده ما بيتحسبش')
  assert.equal(khatmahCard({ '2026-11-30': true }, '2026-12-09'), null, 'مفيش ورد الأسبوع ده مفيش بطاقة')
  assert.equal(khatmahCard({ '2026-12-09': false }, '2026-12-09'), null, 'اليوم اللي اتشال ما بيتحسبش')
})

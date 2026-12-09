import assert from 'node:assert/strict'
import test from 'node:test'
import { msToNextCairoMidnight, subscribeAppData } from '../src/utils/appDataTick.js'

function fakeWindow() {
  const handlers = new Map()
  return {
    handlers,
    addEventListener(type, fn) { handlers.set(type, [...(handlers.get(type) || []), fn]) },
    removeEventListener(type, fn) { handlers.set(type, (handlers.get(type) || []).filter(item => item !== fn)) },
    fire(type) { for (const fn of [...(handlers.get(type) || [])]) fn({ type }) },
    count(type) { return (handlers.get(type) || []).length }
  }
}

function fakeDocument(state = 'visible') {
  const win = fakeWindow()
  return Object.assign(win, { visibilityState: state, show(next) { this.visibilityState = next } })
}

const cairoDay = time => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(time))

const setup = ({ state = 'visible', restored = 'rfq-restored', now = () => Date.parse('2026-12-09T10:00:00Z') } = {}) => {
  const win = fakeWindow()
  const doc = fakeDocument(state)
  const timers = { armed: [], cleared: [] }
  let ticks = 0
  const stop = subscribeAppData({
    win, doc, restoredEvent: restored, onChange: () => { ticks += 1 }, now,
    setTimer: (fn, ms) => { const id = { fn, ms }; timers.armed.push(id); return id },
    clearTimer: id => { timers.cleared.push(id) }
  })
  return { win, doc, timers, stop, ticks: () => ticks }
}

test('تاب تاني كتب في نفس المفاتيح بيخلّي الشاشة تعيد القراية', () => {
  const { win, ticks } = setup()
  win.fire('storage')
  assert.equal(ticks(), 1, 'حدث storage لازم يعيد الحساب')
  win.fire('storage')
  assert.equal(ticks(), 2, 'كل كتابة بتعيد الحساب، مش أول مرة بس')
})

test('المزامنة اللي رجّعت بيانات بتعيد القراية', () => {
  const { win, ticks } = setup()
  win.fire('rfq-restored')
  assert.equal(ticks(), 1, 'رجوع المزامنة ببيانات جديدة لازم يعيد الحساب')
})

test('التطبيق لما يرجع للمقدمة بيعيد القراية، ولما يبقى مخفي لأ', () => {
  const { doc, ticks } = setup({ state: 'hidden' })
  doc.fire('visibilitychange')
  assert.equal(ticks(), 0, 'وهو مخفي مفيش داعي نقرا')
  doc.show('visible')
  doc.fire('visibilitychange')
  assert.equal(ticks(), 1, 'رجوعه للمقدمة هو اللحظة اللي البيانات بتتغيّر فيها من برّه')
})

test('منتصف ليل القاهرة: من 12 الظهر لـ12 بالليل 12 ساعة', () => {
  assert.equal(msToNextCairoMidnight(Date.parse('2026-12-09T10:00:00Z')), 12 * 3600000, 'القاهرة +2 في الشتا')
  assert.equal(msToNextCairoMidnight(Date.parse('2026-07-15T09:00:00Z')), 12 * 3600000, 'والقاهرة +3 في الصيف')
})

test('منتصف ليل القاهرة: 23:59 بيرن بعد دقيقة، مش بعد ساعة', () => {
  assert.equal(msToNextCairoMidnight(Date.parse('2026-12-09T21:59:00Z')), 60000, '23:59 القاهرة')
})

test('منتصف ليل القاهرة بيتظبط على تغيير التوقيت اللي بيحصل عند نص الليل', () => {
  // 2026-04-24 20:30Z = 23:30 القاهرة (+2)، وبعدها بنص ساعة الساعة بتبقى 00:00 (+3).
  assert.equal(msToNextCairoMidnight(Date.parse('2026-04-24T20:30:00Z')), 30 * 60000, 'نص الليل اللي الساعة فيه بتتنطّ')
  // وبعد ما دخل التوقيت الصيفي، الـ23:30 بقت 20:30Z برضه بس اليوم اللي بعده.
  assert.equal(msToNextCairoMidnight(Date.parse('2026-04-25T20:30:00Z')), 30 * 60000, 'ونفس الحكاية بعد التغيير')
  // 2026-04-23 21:30Z = 23:30 القاهرة، ومنتصف ليل 24 مش موجود في الساعة المحلية أصلاً: الساعة بتتنطّ من 23:59
  // لـ01:00 (+3) عند 22:00Z. الحساب بالفرق كان بيرجّع هنا 1000 (الهدف وقع في الماضي)، فالمؤقّت كان يرن 3,600
  // مرة في الساعة 23:00-24:00 وكل رنّة تعيد رسم الشاشة. المطلوب إنه يرن على أول لحظة في 24 (01:00 محلي).
  assert.equal(msToNextCairoMidnight(Date.parse('2026-04-23T21:30:00Z')), 30 * 60000, 'الساعة اللي الساعة نطّت فوقها')
})

test('المؤقّت بيوصل دايمًا لأول لحظة في يوم قاهرة جديد', () => {
  // '2026-04-23T21:30:00Z' هي الساعة اللي الساعة نطّت فوقها، و'2026-04-23T10:00:00Z' هي نفس اليوم في نصّه: هناك
  // الهدف كان بيقع ميللي ثانية قبل التغيير، فالمؤقّت كان يرن على اليوم القديم. الاتنين اتضافوا 9 ديسمبر 2026.
  for (const iso of ['2026-12-09T10:00:00Z', '2026-12-09T21:59:00Z', '2026-04-24T20:30:00Z', '2026-01-01T00:00:00Z', '2026-06-30T22:15:00Z', '2026-04-23T21:30:00Z', '2026-04-23T10:00:00Z']) {
    const now = Date.parse(iso)
    const ms = msToNextCairoMidnight(now)
    assert.ok(ms > 0 && ms <= 25 * 3600000, `مدة معقولة عند ${iso}`)
    assert.notEqual(cairoDay(now + ms), cairoDay(now), `اليوم بيتغيّر عند ${iso}`)
  }
})

test('المؤقّت بيتسلّح على نص الليل، وبعد ما يرن بيتسلّح تاني', () => {
  const { timers, ticks } = setup()
  assert.equal(timers.armed.length, 1, 'مؤقّت واحد عند الاشتراك')
  assert.equal(timers.armed[0].ms, 12 * 3600000, 'على أقرب نص ليل')
  timers.armed[0].fn()
  assert.equal(ticks(), 1, 'الرنّة بتعيد الحساب')
  assert.equal(timers.armed.length, 2, 'وبتسلّح مؤقّت لليوم اللي بعده')
  assert.equal(timers.cleared.length, 0, 'ومش بتنضّف نفسها')
})

test('إلغاء الاشتراك بينضّف المؤقّت، والرنّة القديمة ما بتعملش حاجة', () => {
  const { timers, stop, ticks } = setup()
  const armed = timers.armed[0]
  stop()
  assert.equal(timers.cleared.length, 1, 'المؤقّت لازم يتنضّف')
  armed.fn()
  assert.equal(ticks(), 0, 'رنّة بعد الإلغاء ما تعيدش الحساب')
  assert.equal(timers.armed.length, 1, 'وما تسلّحش مؤقّت جديد')
})

test('إلغاء الاشتراك بيشيل المستمعين كلهم', () => {
  const { win, doc, stop, ticks } = setup()
  stop()
  assert.equal(win.count('storage'), 0, 'مستمع storage لازم يتشال')
  assert.equal(win.count('rfq-restored'), 0, 'مستمع المزامنة لازم يتشال')
  assert.equal(doc.count('visibilitychange'), 0, 'مستمع الرجوع للمقدمة لازم يتشال')
  win.fire('storage'); win.fire('rfq-restored'); doc.fire('visibilitychange')
  assert.equal(ticks(), 0, 'بعد الإلغاء مفيش إعادة حساب')
})

test('لو إعادة الحساب وقعت، المستمع بيفضل شغال', () => {
  const win = fakeWindow()
  const doc = fakeDocument()
  const timers = { armed: [], cleared: [] }
  let calls = 0
  const stop = subscribeAppData({
    win, doc, restoredEvent: 'rfq-restored', onChange: () => { calls += 1; throw new Error('boom') },
    setTimer: (fn, ms) => { const id = { fn, ms }; timers.armed.push(id); return id },
    clearTimer: id => { timers.cleared.push(id) }
  })
  win.fire('storage')
  win.fire('storage')
  assert.equal(calls, 2, 'خطأ في مرة ما يقفلش المستمع')
  stop()
  assert.equal(timers.cleared.length, 1, 'والمؤقّت بيتنضّف عادي')
})

test('من غير حدث مزامنة معروف، الباقي بيفضل شغال', () => {
  const win = fakeWindow()
  const doc = fakeDocument()
  const timers = { armed: [], cleared: [] }
  let ticks = 0
  const stop = subscribeAppData({
    win, doc, onChange: () => { ticks += 1 },
    setTimer: (fn, ms) => { const id = { fn, ms }; timers.armed.push(id); return id },
    clearTimer: id => { timers.cleared.push(id) }
  })
  win.fire('storage')
  assert.equal(ticks, 1, 'storage لوحده كفاية')
  assert.equal(win.count('rfq-restored'), 0, 'مفيش مستمع لحدث مزامنة مش معروف')
  stop()
})

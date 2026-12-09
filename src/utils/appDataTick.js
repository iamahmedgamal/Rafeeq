// بيانات الجهاز (مشاويري، «اللي معاك»، سجل المصاريف) بتتكتب من شاشات تانية، ومن المزامنة في الخلفية،
// ومن تاب تاني. الشاشة اللي بتقرا localStorage مش بتعرف لوحدها إن الحاجة اتغيّرت، فبنسجّل على الأحداث
// اللي التطبيق عنده فعلًا — رجوع التطبيق للمقدمة، مزامنة رجّعت بيانات، تاب تاني كتب — وبنسيب للمستدعي
// إنه يعيد الحساب. وفوقهم مؤقّت على أقرب منتصف ليل بتوقيت القاهرة: البطاقة اليومية وعدها إنها تتغيّر كل
// يوم، وواحد فاتح التطبيق بعد نص الليل لازم يشوف بطاقة النهاردة مش امبارح. الدالة صافية عشان تتختبر من
// غير React، والمؤقّت والمستمعين بيتحقنوا.
const cairoFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
})
const cairoParts = time => Object.fromEntries(cairoFormat.formatToParts(time).map(part => [part.type, part.value]))
// فرق التوقيت عن جرينتش في اللحظة دي، محسوب من ساعة القاهرة نفسها مش من تخمين.
const cairoOffsetMs = time => {
  const parts = cairoParts(time)
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second) - (time - ((time % 1000) + 1000) % 1000)
}

// يوم القاهرة للّحظة زي yyyy-mm-dd، للمقارنة بس.
const cairoDay = time => { const p = cairoParts(time); return p.year + '-' + p.month + '-' + p.day }

// المدة لحد أول لحظة التاريخ فيها بيتغيّر في القاهرة. بيتحسب مرتين: مرة بفرق توقيت دلوقتي، ومرة بفرق
// توقيت اللحظة اللي طلعت — كفاية عشان تظبيط التوقيت الصيفي اللي بيحصل عند نص الليل.
//
// وبعد الحساب بيتقاس على الساعة نفسها، لأن الحساب بالفرق بيتوه بالظبط في الليلة اللي الساعة بتتنطّ فيها عند
// نص الليل (أول التوقيت الصيفي): منتصف الليل مش موجود في الساعة المحلية، فالهدف ممكن يقع ميللي ثانية قبل ما
// اليوم يتغيّر، أو يبقى في الماضي خالص. وMath.max(1000, …) كان بيحوّل التانية دي لـ1000، فيرن المؤقّت 3,600
// مرة في الساعة دي وكل رنّة تعيد رسم الشاشة (App.jsx). فلما الهدف ميلاقيش يوم جديد، بنقيس أول لحظة يومها
// مختلف بين دلوقتي وبعد 26 ساعة، وأطول يوم في القاهرة 25 ساعة، فـ26 بتخرج برّه اليوم دايمًا.
export function msToNextCairoMidnight(now = Date.now()) {
  const parts = cairoParts(now)
  const wallNow = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second)
  const intoDay = ((+parts.hour % 24) * 3600 + +parts.minute * 60 + +parts.second) * 1000
  const wallMidnight = wallNow - intoDay + 86400000
  let target = wallMidnight - cairoOffsetMs(now)
  target = wallMidnight - cairoOffsetMs(target)
  const today = cairoDay(now)
  if (target - now <= 0 || cairoDay(target) === today) {
    let early = now, late = now + 26 * 3600000
    while (late - early > 1) {
      const mid = early + Math.floor((late - early) / 2)
      if (cairoDay(mid) === today) early = mid
      else late = mid
    }
    target = late
  }
  return Math.max(1000, target - now)
}

export function subscribeAppData({
  win, doc, restoredEvent, onChange,
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = id => clearTimeout(id)
} = {}) {
  let active = true
  let timer = null
  const bump = () => { try { onChange?.() } catch {} }
  const arm = () => {
    if (!active) return
    if (timer !== null) clearTimer(timer)
    timer = setTimer(() => { if (!active) return; timer = null; bump(); arm() }, msToNextCairoMidnight(now()))
  }
  const onVisible = () => { if (doc?.visibilityState === 'visible') bump() }
  win?.addEventListener?.('storage', bump)
  if (restoredEvent) win?.addEventListener?.(restoredEvent, bump)
  doc?.addEventListener?.('visibilitychange', onVisible)
  arm()
  return () => {
    active = false
    if (timer !== null) { clearTimer(timer); timer = null }
    win?.removeEventListener?.('storage', bump)
    if (restoredEvent) win?.removeEventListener?.(restoredEvent, bump)
    doc?.removeEventListener?.('visibilitychange', onVisible)
  }
}

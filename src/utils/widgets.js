import { ADHKAR } from '../data/worship'
import { getNextPrayer } from './worshipHelpers'

export const WIDGET_DEFS = [
  { id: 'prayer', title: '🕌 الصلاة القادمة', desc: 'يعرض اسم ووقت الصلاة القادمة والمحافظة على الشاشة الرئيسية' },
  { id: 'dhikr', title: '📿 ذكر اليوم', desc: 'يعرض ذكر أو دعاء يومي متجدد من حصن المسلم' },
  { id: 'med', title: '💊 متابعة الأدوية', desc: 'يعرض أقرب دواء مسجل للأسرة أو الأطفال' },
  { id: 'quick', title: '🚌 رفيق السريع', desc: 'ملخص سريع لحالة التذكير والوصول السريع للخدمات' }
]

export function buildWidgetSnapshot() {
  let prayerMain = 'مواقيت الصلاة'
  let prayerSub = 'افتح رفيق للتحديث'
  let prayerGov = 'القاهرة الكبرى'
  let prayerFajr = '', prayerDhuhr = '', prayerAsr = '', prayerMaghrib = '', prayerIsha = ''
  try {
    const raw = localStorage.getItem('rafeeq_prayer_times')
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed?.timings) {
      prayerGov = parsed.gov || 'القاهرة الكبرى'
      prayerFajr = String(parsed.timings.Fajr || '')
      prayerDhuhr = String(parsed.timings.Dhuhr || '')
      prayerAsr = String(parsed.timings.Asr || '')
      prayerMaghrib = String(parsed.timings.Maghrib || '')
      prayerIsha = String(parsed.timings.Isha || '')
      const nxt = getNextPrayer(parsed.timings)
      if (nxt) {
        prayerMain = `${nxt.name} · ${nxt.time}`
        prayerSub = prayerGov
      }
    }
  } catch {}

  const dayIdx = Math.floor(Date.now() / 86400000) % Math.max(1, ADHKAR.length)
  const dItem = ADHKAR[dayIdx] || { cat: 'أذكار رفيق', text: 'سبحان الله وبحمده، سبحان الله العظيم' }
  const dhikrMain = String(dItem.text || '').slice(0, 72)
  const dhikrSub = dItem.cat || 'أذكار المسلم'

  let medMain = 'لا توجد أدوية مسجلة'
  let medSub = 'أضف دواء من قسم بيتك'
  try {
    const meds = JSON.parse(localStorage.getItem('rfq_meds') || '[]')
    if (Array.isArray(meds) && meds.length) {
      const m = meds[0]
      medMain = `${m.name || 'دواء'}${m.dose ? ' · ' + m.dose : ''}`
      medSub = m.hrs ? `كل ${m.hrs} ساعات` : 'تذكير يومي'
    }
  } catch {}

  return {
    prayerTitle: '🕌 الصلاة القادمة',
    prayerMain,
    prayerSub,
    prayerGov,
    prayerFajr,
    prayerDhuhr,
    prayerAsr,
    prayerMaghrib,
    prayerIsha,
    dhikrTitle: '📿 ذكر اليوم',
    dhikrMain,
    dhikrSub,
    medTitle: '💊 متابعة الأدوية',
    medMain,
    medSub,
    quickTitle: '🚌 رفيق السريع',
    quickMain: 'المصالح · المواصلات · المصحف',
    quickSub: 'اضغط للفتح السريع'
  }
}

export async function syncAllWidgets() {
  try {
    const snap = buildWidgetSnapshot()
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    if (cap?.isNativePlatform?.() && cap?.Plugins?.WidgetBridge?.sync) {
      await cap.Plugins.WidgetBridge.sync(snap)
      return { ok: true, native: true, snap }
    }
    return { ok: true, native: false, snap }
  } catch {
    return { ok: false, native: false }
  }
}

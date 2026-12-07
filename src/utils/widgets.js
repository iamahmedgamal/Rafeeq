import {readCachedPrayerSchedule,prayerCityPreference} from './prayerSchedule'
import {PRAYER_CITY_COORDS} from './prayerCities'
import { ADHKAR, WORSHIP_META } from '../data/worship'
import { getDatedPrayerState } from './worshipHelpers'
import { expensesWidgetData } from './expensesStore'
import { HEALTH_FEATURES } from './features'
import { drainWidgetExpenses } from './widgetExpenseQueue'
import { widgetHijriRows } from './hijriEgypt'
import { dhikrFor } from './dhikrRotation'

export const WIDGET_DEFS = [
  { id: 'prayer', title: '🕌 الصلاة القادمة', desc: 'يعرض اسم ووقت الصلاة القادمة والمحافظة على الشاشة الرئيسية' },
  { id: 'dhikr', title: '📿 ذكر اليوم', desc: 'يعرض ذكر أو دعاء يومي متجدد من حصن المسلم' },
  ...(HEALTH_FEATURES ? [{ id: 'med', title: '💊 متابعة الأدوية', desc: 'يعرض أقرب دواء مسجل للأسرة أو الأطفال' }] : []),
  { id: 'expenses', title: '💸 مصروفاتك', desc: 'صرفت كام الشهر ده، وزرار تسجّل مصروف بسرعة' },
  { id: 'radio', title: 'إذاعة القرآن', desc: 'اضغط يشتغل البث واضغط تاني يوقف، من غير ما تفتح التطبيق' },
]

// The Quran radio widget plays the same stream the worship screen plays, through RafeeqAudioService.
function radioWidgetData() {
  const urls = [WORSHIP_META.radioStream, ...(WORSHIP_META.radioFallbacks || [])].filter(u => /^https:\/\//i.test(u || ''))
  return {
    radioTitle: 'إذاعة القرآن الكريم',
    radioUrl: urls[0] || '',
    radioAlts: JSON.stringify(urls.slice(1))
  }
}

function safeExpenses() {
  try { return expensesWidgetData() } catch { return {} }
}

export function buildWidgetSnapshot({ now = new Date() } = {}) {
  let prayerMain = 'مواقيت الصلاة'
  let prayerSub = 'افتح رفيق للتحديث'
  let prayerGov = ''
  let prayerDate = '', prayerTimezone = '', prayerCalendar = '[]'
  let prayerFajr = '', prayerDhuhr = '', prayerAsr = '', prayerMaghrib = '', prayerIsha = ''
  try {
    const {snapshot:cached,calendar:days}=readCachedPrayerSchedule()
    prayerCalendar = JSON.stringify(Array.isArray(days)?days:[])
    const { today: parsed, next: nxt } = getDatedPrayerState(cached, days, now)
    prayerDate = parsed?.dateKey || ''
    prayerTimezone = cached?.timezone || (Array.isArray(days) ? (days.find(d => d?.timezone)?.timezone || '') : '')
    prayerGov = cached?.gov || 'افتح رفيق لتحديث الموقع'
    if (parsed?.timings) {
      prayerFajr = String(parsed.timings.Fajr || '')
      prayerDhuhr = String(parsed.timings.Dhuhr || '')
      prayerAsr = String(parsed.timings.Asr || '')
      prayerMaghrib = String(parsed.timings.Maghrib || '')
      prayerIsha = String(parsed.timings.Isha || '')
    }
    if (nxt) {
      prayerMain = `${nxt.label} · ${nxt.time}`
      prayerSub = prayerGov
    }
  } catch {}

  // The dhikr rotates on the place's own date, the same rule the native widget uses, so the two
  // widgets agree and neither flips at midnight UTC. No place, no dhikr: never a UTC day count.
  const dItem = dhikrFor(prayerTimezone, now, ADHKAR)
  const dhikrMain = dItem ? String(dItem.text || '').slice(0, 72) : ''
  const dhikrSub = dItem ? (dItem.cat || 'أذكار المسلم') : ''

  let medMain = ''
  let medSub = ''
  if (HEALTH_FEATURES) try {
    medMain = 'لا توجد أدوية مسجلة'
    medSub = 'أضف دواءك من التطبيق'
    const meds = JSON.parse(localStorage.getItem('rfq_fam_meds') || '[]')
    if (Array.isArray(meds) && meds.length) {
      const active = meds.filter(m => !m.stopped)
      if (!active.length) {
        medMain = 'كل الأدوية متوقفة'
        medSub = ''
      } else {
        const m = active.find(m => m.ongoing) || active.find(m => (m.taken||0) < (m.total||1))
        if (m) {
          medMain = `${m.name || 'دواء'}${m.dose ? ' · ' + m.dose : ''}`
          medSub = m.ongoing ? 'دواء مستمر' : (m.hrs ? `كل ${m.hrs} ساعات` : 'تذكير يومي')
        } else {
          medMain = 'تم أخذ كل جرعات اليوم'
          medSub = ''
        }
      }
    }
  } catch {}

  let prayerLat='',prayerLng=''
  try{const sn=readCachedPrayerSchedule().snapshot;const m=String(sn?.coordTag||'').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);if(m){prayerLat=m[1];prayerLng=m[2]}else if(sn){const c=PRAYER_CITY_COORDS[sn.city];if(c){prayerLat=String(c[0]);prayerLng=String(c[1])}}}catch{}
  let weatherLat='',weatherLng=''
  try{
    const gps=readCachedPrayerSchedule().snapshot
    const m=gps?.locationIsGps&&String(gps?.coordTag||'').match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/)
    if(m){weatherLat=m[1];weatherLng=m[2]}
    else{const c=PRAYER_CITY_COORDS[prayerCityPreference()];if(c){weatherLat=String(c[0]);weatherLng=String(c[1])}}
  }catch{}
  return {
    weatherLat,weatherLng,prayerLat,prayerLng,
    prayerDate,
    prayerTimezone,
    prayerCalendar,
    prayerTitle: '🕌 الصلاة القادمة',
    prayerMain,
    prayerSub,
    prayerGov,
    prayerFajr,
    prayerDhuhr,
    prayerAsr,
    prayerMaghrib,
    prayerIsha,
    // The same Egypt month table the app's own date comes from, so the widget and the app cannot show
    // different Hijri dates on the same day. Only the fields the widget needs travel.
    hijriMonths: JSON.stringify(widgetHijriRows()),
    dhikrTitle: '📿 ذكر اليوم',
    dhikrMain,
    dhikrSub,
    ...(HEALTH_FEATURES ? { medTitle: '💊 متابعة الأدوية', medMain, medSub } : {}),
    ...safeExpenses(),
    ...radioWidgetData()
  }
}

export async function syncAllWidgets() {
  try {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    // Expenses added from the widget while the app was closed move into the app's list first, so the snapshot below includes them.
    if (cap?.isNativePlatform?.()) await drainWidgetExpenses(cap.Plugins?.WidgetBridge).catch(() => {})
    const snap = buildWidgetSnapshot()
    if (cap?.isNativePlatform?.() && cap?.Plugins?.WidgetBridge?.sync) {
      await cap.Plugins.WidgetBridge.sync(snap)
      return { ok: true, native: true, snap }
    }
    return { ok: true, native: false, snap }
  } catch {
    return { ok: false, native: false }
  }
}

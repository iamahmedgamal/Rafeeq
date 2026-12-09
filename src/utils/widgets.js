import {readCachedPrayerSchedule,prayerCityPreference} from './prayerSchedule'
import {PRAYER_CITY_COORDS} from './prayerCities'
import { ADHKAR, WORSHIP_META } from '../data/worship'
import { getDatedPrayerState } from './worshipHelpers'
import { expensesWidgetData } from './expensesStore'
import { HEALTH_FEATURES } from './features'
import { drainWidgetExpenses } from './widgetExpenseQueue'
import { egyptHijri, widgetHijriRows } from './hijriEgypt'
import { HIJRI_MONTHS_AR } from './dateFormat'
import { localDateKey } from './prayerCalendar'

export const WIDGET_DEFS = [
  { id: 'prayer', title: '🕌 الصلاة القادمة', desc: 'يعرض اسم ووقت الصلاة القادمة والمحافظة على الشاشة الرئيسية' },
  { id: 'dhikr', title: '📿 ذكر اليوم', desc: 'يعرض ذكر أو دعاء يومي متجدد من حصن المسلم' },
  ...(HEALTH_FEATURES ? [{ id: 'med', title: '💊 متابعة الأدوية', desc: 'يعرض أقرب دواء مسجل للأسرة أو الأطفال' }] : []),
  { id: 'expenses', title: '💸 مصروفاتك', desc: 'صرفت كام الشهر ده، وزرار تسجّل مصروف بسرعة' },
  { id: 'radio', title: 'إذاعة القرآن', desc: 'اضغط يشتغل البث واضغط تاني يوقف، من غير ما تفتح التطبيق' },
  { id: 'hijri', title: '🌙 التاريخ الهجري', desc: 'تاريخ النهارده الهجري من نفس الجدول اللي التطبيق بيستخدمه، ويتحدّث لوحده' },
  { id: 'tasbih', title: '📿 السبحة', desc: 'عدّاد تسبيح بضغطة واحدة، بيتحفظ من غير ما تفتح التطبيق' },
  { id: 'ramadan', title: '🌙 فاضل كام لرمضان', desc: 'عدّ تنازلي لرمضان، بيتحدّث كل يوم لوحده' },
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

export function buildWidgetSnapshot() {
  let prayerMain = 'مواقيت الصلاة'
  let prayerSub = 'افتح رفيق للتحديث'
  let prayerGov = ''
  let prayerDate = '', prayerTimezone = '', prayerCalendar = '[]'
  let prayerFajr = '', prayerDhuhr = '', prayerAsr = '', prayerMaghrib = '', prayerIsha = ''
  try {
    const {snapshot:cached,calendar:days}=readCachedPrayerSchedule()
    prayerCalendar = JSON.stringify(Array.isArray(days)?days:[])
    const { today: parsed, next: nxt } = getDatedPrayerState(cached, days)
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

  const dayIdx = Math.floor(Date.now() / 86400000) % Math.max(1, ADHKAR.length)
  const dItem = ADHKAR[dayIdx] || { cat: 'أذكار رفيق', text: 'سبحان الله وبحمده، سبحان الله العظيم' }
  const dhikrMain = String(dItem.text || '').slice(0, 72)
  const dhikrSub = dItem.cat || 'أذكار المسلم'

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
  // The Hijri date, the tasbih and the Ramadan countdown. The Hijri date comes from the same Egypt table the app
  // and the prayer widget read, so the home screen cannot show a different day from the app.
  const zone = prayerTimezone || 'Africa/Cairo'
  const todayKey = localDateKey(new Date(), zone)
  let hijriMain = '—', hijriSub = ''
  try {
    const hijri = egyptHijri(todayKey, widgetHijriRows())
    if (hijri) {
      hijriMain = `${hijri.day} ${HIJRI_MONTHS_AR[(Number(hijri.month) - 1 + 12) % 12] || ''} ${hijri.year}`
      hijriSub = hijri.estimated ? 'تقدير' : ''
    }
  } catch {}
  // The next first of Ramadan the announced table covers. The widget counts down to it itself, one refresh a day.
  let ramadanStart = '', ramadanDate = ''
  try {
    const rows = widgetHijriRows()
    const next = rows.filter(r => Number(r.hm) === 9 && String(r.start) >= todayKey).sort((a, b) => String(a.start).localeCompare(String(b.start)))[0]
    if (next) { ramadanStart = String(next.start); ramadanDate = `1 رمضان ${next.hy}` }
  } catch {}
  return {
    hijriTitle: '🌙 التاريخ الهجري',
    hijriMain,
    hijriSub,
    hijriDate: todayKey,
    tasbihTitle: '📿 السبحة',
    tasbihLabel: 'سبحان الله وبحمده',
    tasbihTarget: '33',
    ramadanTitle: '🌙 رمضان',
    ramadanDate,
    ramadanStart,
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

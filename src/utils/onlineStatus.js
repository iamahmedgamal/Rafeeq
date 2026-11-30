import { HEALTH_FEATURES } from './features.js'
// Connectivity state plus the offline essentials contract: which sections keep
// working from on-device data when there is no network, and which need the net.
// Pure logic + one React hook; unit-testable with node --test.
import { useEffect, useState } from 'react'

export function isOfflineNow() {
  try { return typeof navigator !== 'undefined' && navigator.onLine === false } catch { return false }
}

// cb(offline:boolean) on every connectivity flip. Returns an unsubscribe function.
export function subscribeOnlineStatus(cb) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
  const on = () => cb(false)
  const off = () => cb(true)
  window.addEventListener('online', on)
  window.addEventListener('offline', off)
  return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
}

export function useOnlineStatus() {
  const [offline, setOffline] = useState(isOfflineNow)
  useEffect(() => subscribeOnlineStatus(setOffline), [])
  return offline
}

// Essentials that keep working offline, and why: everything listed reads bundled
// app data or a local cache (prayer schedule, mushaf pages, reference cache), never the net.
export const OFFLINE_ESSENTIALS = Object.freeze([
  { id: 'prayer',   tab: 'worship',  ar: 'مواقيت الصلاة من آخر جدول محفوظ',        en: 'Prayer times from the last saved schedule' },
  { id: 'mushaf',   tab: 'worship',  ar: 'صفحات المصحف اللي نزّلتها قبل كده',       en: 'Mushaf pages you downloaded before' },
  { id: 'adhkar',   tab: 'worship',  ar: 'الأذكار والمسبحة',                        en: 'Adhkar and tasbih' },
  { id: 'transit',  tab: 'transit',  ar: 'المواصلات: مترو وقطارات ومواقف وخطوط',     en: 'Transport: metro, trains, stops and lines' },
  { id: 'services', tab: 'services', ar: 'أدلة المصالح الحكومية والرسوم',            en: 'Government service guides and fees' },
  { id: 'products', tab: 'products', ar: 'دليل المنتجات والبدائل',                   en: 'Products and alternatives directory' },
  { id: 'schools',  tab: 'schools',  ar: 'دليل المدارس',                            en: 'Schools directory' },
  { id: 'bills',    tab: 'bills',    ar: 'حاسبة الفواتير',                          en: 'Bill calculator' },
  { id: 'local',    tab: 'expenses', ar: (HEALTH_FEATURES?'بياناتك على الموبايل: مصروفاتك والخزنة وبيتك وولادك':'بياناتك على الموبايل: مصروفاتك والخزنة'), en: (HEALTH_FEATURES?'On-device data: expenses, vault and family':'On-device data: expenses and vault') }
])

// Features that genuinely need a connection.
export const OFFLINE_NEEDS_NET = Object.freeze([
  { id: 'community', tab: 'community', ar: 'اسأل مجرّب',                       en: 'Community' },
  { id: 'ask',       tab: 'ask',       ar: 'اسأل رفيق',                       en: 'Ask Rafeeq assistant' },
  { id: 'rates',     tab: 'abroad',    ar: 'أسعار العملات والدهب الحية',        en: 'Live currency and gold rates' },
  { id: 'refresh',   tab: 'worship',   ar: 'تحديث المواقيت والطقس والبيانات الجديدة', en: 'Refreshing schedules, weather and new data' }
])

export function offlineEssentials(lang = 'ar') {
  const pick = list => list.map(x => ({ id: x.id, tab: x.tab, label: lang === 'en' ? x.en : x.ar }))
  return { works: pick(OFFLINE_ESSENTIALS), needsNet: pick(OFFLINE_NEEDS_NET) }
}

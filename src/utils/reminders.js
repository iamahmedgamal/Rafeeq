import { ANDROID_NOTIFICATION_BRAND } from './notificationBrand.js'
import { APP_TONES } from './notificationPrefs.js'
import { HEALTH_FEATURES } from './features.js'
import { LocalNotifications } from '@capacitor/local-notifications'
// محرك التذكيرات: أوفلاين كامل داخل تطبيق الأندرويد (Capacitor)، ومؤقتات أثناء فتح التطبيق على الويب.
export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
const lsGet = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? f } catch { return f } }
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (Math.abs(h) % 2000000000) + 1 }
const timers = {}
// Why the last sync for a group scheduled nothing. A bare count cannot tell «nothing to schedule» from
// «the OS would not let us schedule», and the family sheet was telling people who do have meds that they
// had no appointments whenever notifications were refused.
const lastBlock = {}
export function syncBlocked(group) { return lastBlock[group] || null }

// The reminders line, built from the sync result instead of a guess about it.
export function reminderSyncMessage({ count = 0, blocked = null, native = false, countText = '' }) {
  if (count > 0) return native ? `تمت جدولة ${countText} على الجهاز.` : `هتوصلك ${countText} وانت فاتح التطبيق.`
  if (blocked === 'denied' || blocked === 'prompt') return 'الإشعارات مش مسموحة، فمفيش تذكير اتجدول. اسمح بيها من «أذونات التطبيق» وأنا هجدولها.'
  return 'مفيش مواعيد مسجلة للتذكير. أضف موعد دواء أو تطعيم.'
}
// never `await` the plugin object: it is a thenable Proxy and the await would hang on Android
const ln = () => LocalNotifications

function getFamilyChannelId() {
  try {
    const p = JSON.parse(localStorage.getItem('rfq_notif_prefs') || '{}')
    const r = JSON.parse(localStorage.getItem('rfq_remote_audio_cfg') || '{}')
    const t = p?.appTone || r?.defaultAppTone || 'default'
    const sfx = p?.vibration === false ? '_novib' : ''
    if (t === 'default') return 'rafeeq_family_default_v2' + sfx
    // tones 2-5 were pruned on Dec 2 2026 and their channels are deleted on next launch, so a device
    // that still has one saved falls back to the phone's default tone instead of a channel that no
    // longer exists (Android drops a notification posted to a deleted channel).
    if (t === 'tone2' || t === 'tone3' || t === 'tone4' || t === 'tone5') return 'rafeeq_family_default_v2' + sfx
    // tones 1 and 6 were removed on 05/12/2026: any saved tone falls back to the phone's default sound
    return 'rafeeq_family_default_v2' + sfx
  } catch { return 'rafeeq_family_default_v2' }
}

async function ensureFamilyChannels(p) {
  try {
    for (const vib of [true, false]) {
      const sfx = vib ? '' : '_novib'
      const lbl = vib ? '' : ' (بدون هزاز)'
      await p.createChannel({ id: 'rafeeq_family_v1' + sfx, name: (HEALTH_FEATURES?'تذكيرات الأسرة (نغمة الجهاز)':'تذكيرات رفيق (نغمة الجهاز)') + lbl, description: 'تنبيهات عالية الأهمية بنغمة الجهاز', importance: 5, visibility: 1, vibration: vib })
      await p.createChannel({ id: 'rafeeq_family_default_v2' + sfx, name: 'إشعارات رفيق (افتراضي)' + lbl, description: 'يستخدم نغمة النظام الافتراضية', importance: 4, visibility: 1, vibration: vib })
      // Only the tones the picker still offers get a channel: creating one for a pruned tone would
      // point at an audio file that no longer ships and would re-create a channel we just deleted.
      for (const tone of APP_TONES) {
        if (!tone.raw) continue
        const n = tone.id.replace('tone', '')
        await p.createChannel({ id: tone.channelId + sfx, name: (HEALTH_FEATURES?`تذكيرات الأسرة (نغمة ${n})${lbl}`:`تذكيرات رفيق (نغمة ${n})${lbl}`), description: `تنبيهات بنغمة ${n}`, importance: 5, visibility: 1, sound: tone.raw, vibration: vib })
      }
    }
  } catch {}
}

const webShow = async (title, body) => {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg?.showNotification) await reg.showNotification(title, { body, icon: '/icon-512.png', dir: 'rtl', lang: 'ar' })
    else new Notification(title, { body, dir: 'rtl', lang: 'ar' })
  } catch {}
}

export async function ensurePermission() {
  if (isNative()) {
    const p = ln()
    let r = await p.checkPermissions()
    if (r.display !== 'granted') r = await p.requestPermissions()
    if (r.display !== 'granted') return { ok: false, msg: 'الإذن مقفول. فعّل إشعارات رفيق من إعدادات الموبايل.' }
    await ensureFamilyChannels(p)
    try {
      const e = await p.checkExactNotificationSetting()
      if (e.exact_alarm !== 'granted' && !lsGet('rfq_exact_asked', false)) { lsSet('rfq_exact_asked', true); await p.changeExactNotificationSetting() }
    } catch {}
    return { ok: true, msg: 'تمام. التذكيرات شغالة حتى لو التطبيق مقفول والنت مقفول.' }
  }
  if (!('Notification' in window)) return { ok: false, msg: 'المتصفح ده مش بيدعم الإشعارات.' }
  let perm = Notification.permission
  if (perm === 'default') perm = await Notification.requestPermission()
  return perm === 'granted'
    ? { ok: true, msg: 'التذكيرات شغالة طول ما التطبيق مفتوح. للتذكير والموبايل مقفول استخدم نسخة التطبيق (APK).' }
    : { ok: false, msg: 'الإذن مقفول من إعدادات المتصفح.' }
}

// items: [{key,title,body,at:Date}]. بيستبدل كل تذكيرات المجموعة بالقائمة الجديدة.
export async function syncGroup(group, items) {
  const now = Date.now()
  const prefs = lsGet('rfq_notif_prefs', {})
  const groupEnabled = group === 'fam' ? prefs.family !== false : group === 'vault' ? prefs.general !== false : true
  const list = (groupEnabled && Array.isArray(items) ? items : []).filter(i => i?.at instanceof Date && Number.isFinite(i.at.getTime()) && i.at.getTime() > now + 2000).sort((a, b) => a.at - b.at).slice(0, 150)
  lastBlock[group] = list.length === 0 ? 'empty' : null
  if (isNative()) {
    const p = ln()
    const prev = lsGet('rfq_rem_ids', {})
    const saveIds = ids => lsSet('rfq_rem_ids', { ...lsGet('rfq_rem_ids', {}), [group]: ids })
    try { if (prev[group]?.length) await p.cancel({ notifications: prev[group].map(id => ({ id })) }) } catch {}
    const perm = await p.checkPermissions().catch(() => ({}))
    if (perm?.display !== 'granted') { saveIds([]); lastBlock[group] = perm?.display === 'denied' ? 'denied' : 'prompt'; return 0 }
    await ensureFamilyChannels(p)
    let canExact = true
    try { const ex = await p.checkExactNotificationSetting?.(); if (ex?.exact_alarm && ex.exact_alarm !== 'granted') canExact = false } catch {}
    const notifs = list.map(i => ({
      id: hash(group + ':' + i.key),
      title: i.title,
      body: i.body,
      ...ANDROID_NOTIFICATION_BRAND,
      channelId: getFamilyChannelId(),
          extra: i.extra || { targetTab: group === 'wor' ? 'worship' : group === 'vault' ? 'services' : 'family', serviceId: i.serviceId || '' },
      schedule: canExact ? { at: i.at, allowWhileIdle: true } : { at: i.at }
    }))
    if (notifs.length) {
      try { await p.schedule({ notifications: notifs }) }
      catch {
        await p.schedule({ notifications: notifs.map(n => ({ ...n, schedule: { at: n.schedule.at } })) })
      }
    }
    saveIds(notifs.map(n => n.id))
    return notifs.length
  }
  ;(timers[group] || []).forEach(clearTimeout); timers[group] = []
  list.forEach(i => { const d = i.at.getTime() - now; if (d < 2147483000) timers[group].push(setTimeout(() => webShow(i.title, i.body), d)) })
  lsSet('rfq_rem_web_' + group, list.map(i => ({ t: i.at.getTime(), title: i.title, body: i.body })))
  return list.length
}

export function takeMissed(group) {
  if (isNative()) return []
  const last = lsGet('rfq_rem_seen_' + group, Date.now()), now = Date.now()
  const missed = lsGet('rfq_rem_web_' + group, []).filter(x => x.t > last && x.t <= now)
  lsSet('rfq_rem_seen_' + group, now)
  return missed
}

export async function testReminder() {
  const perm = await ensurePermission()
  if (!perm.ok) return perm.msg
  const at = new Date(Date.now() + 5000)
  if (isNative()) {
    const p = ln()
    await ensureFamilyChannels(p)
    await p.cancel({ notifications: [{ id: 7 }] }).catch(() => {})
    const notif = { ...ANDROID_NOTIFICATION_BRAND, id: 7,
      channelId: getFamilyChannelId(), title: 'رفيق — تجربة التذكير', body: 'التذكير التجريبي وصل بنجاح! إشعارات الأسرة والأدوية شغالة.', schedule: { at, allowWhileIdle: true } }
    let exact = true
    try { const ex = await p.checkExactNotificationSetting?.(); if (ex?.exact_alarm && ex.exact_alarm !== 'granted') exact = false } catch {}
    try {
      await p.schedule({ notifications: [notif] })
      if (!exact) return { ok: false, needsExact: true, msg: 'التذكير اتجدول، بس ممكن يتأخر دقايق لأن «المنبهات والتذكيرات» مقفولة لرفيق. فعّلها عشان مواعيد الدوا توصل بالظبط.' }
      return 'هيوصلك إشعار تجريبي بعد 5 ثواني. اقفل الشاشة وشوف.'
    } catch {
      try {
        await p.schedule({ notifications: [{ ...notif, schedule: { at } }] })
        return 'هيوصلك إشعار تجريبي بعد 5 ثواني.'
      } catch (e) {
        return 'مقدرتش أجدول التذكير التجريبي: ' + (e?.message || '')
      }
    }
  }
  setTimeout(() => webShow('رفيق — تجربة التذكير', 'التذكير التجريبي وصل بنجاح!'), 5000)
  return 'هيوصلك إشعار تجريبي بعد 5 ثواني (سيب التطبيق مفتوح).'
}

// محرك التذكيرات: أوفلاين كامل داخل تطبيق الأندرويد (Capacitor)، ومؤقتات أثناء فتح التطبيق على الويب.
export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
const lsGet = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? f } catch { return f } }
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (Math.abs(h) % 2000000000) + 1 }
const timers = {}
let LN = null
const ln = async () => LN || (LN = (await import('@capacitor/local-notifications')).LocalNotifications)

function getFamilyChannelId() {
  try {
    const p = JSON.parse(localStorage.getItem('rfq_notif_prefs') || '{}')
    const r = JSON.parse(localStorage.getItem('rfq_remote_audio_cfg') || '{}')
    const t = p?.appTone || r?.defaultAppTone || 'rafeeq'
    if (t === 'default') return 'rafeeq_family_v1'
    if (t === 'bell') return 'rafeeq_family_bell_v4'
    if (t === 'soft') return 'rafeeq_family_soft_v4'
    if (t === 'pulse') return 'rafeeq_family_pulse_v4'
    return 'rafeeq_family_chime_v3'
  } catch { return 'rafeeq_family_chime_v3' }
}

async function ensureFamilyChannels(p) {
  try {
    await p.createChannel({ id: 'rafeeq_family_v1', name: 'تذكيرات الأسرة (نغمة الجهاز)', description: 'تنبيهات عالية الأهمية بنغمة الجهاز', importance: 5, visibility: 1, vibration: true })
    await p.createChannel({ id: 'rafeeq_family_chime_v3', name: 'تذكيرات الأسرة (نغمة رفيق)', description: 'تنبيهات بنغمة رفيق الكلاسيكية', importance: 5, visibility: 1, sound: 'rafeeq_chime.mp3', vibration: true })
    await p.createChannel({ id: 'rafeeq_family_bell_v4', name: 'تذكيرات الأسرة (جرس ناعم)', description: 'تنبيهات بنغمة الجرس الناعم', importance: 5, visibility: 1, sound: 'rafeeq_bell.mp3', vibration: true })
    await p.createChannel({ id: 'rafeeq_family_soft_v4', name: 'تذكيرات الأسرة (تنبيه دافئ)', description: 'تنبيهات بنغمة دافئة', importance: 5, visibility: 1, sound: 'rafeeq_soft.mp3', vibration: true })
    await p.createChannel({ id: 'rafeeq_family_pulse_v4', name: 'تذكيرات الأسرة (نبضة واضحة)', description: 'تنبيهات بنغمة مزدوجة', importance: 5, visibility: 1, sound: 'rafeeq_pulse.mp3', vibration: true })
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
    const p = await ln()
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
  const list = (Array.isArray(items) ? items : []).filter(i => i?.at instanceof Date && Number.isFinite(i.at.getTime()) && i.at.getTime() > now + 2000).sort((a, b) => a.at - b.at).slice(0, 150)
  if (isNative()) {
    const p = await ln()
    const perm = await p.checkPermissions().catch(() => ({}))
    if (perm?.display !== 'granted') {
      const req = await p.requestPermissions().catch(() => ({}))
      if (req?.display !== 'granted') return 0
    }
    await ensureFamilyChannels(p)
    let canExact = true
    try { const ex = await p.checkExactNotificationSetting?.(); if (ex?.exact_alarm && ex.exact_alarm !== 'granted') canExact = false } catch {}
    const prev = lsGet('rfq_rem_ids', {})
    try { if (prev[group]?.length) await p.cancel({ notifications: prev[group].map(id => ({ id })) }) } catch {}
    const notifs = list.map(i => ({
      id: hash(group + ':' + i.key),
      title: i.title,
      body: i.body,
      channelId: getFamilyChannelId(),
      schedule: canExact ? { at: i.at, allowWhileIdle: true } : { at: i.at }
    }))
    if (notifs.length) {
      try { await p.schedule({ notifications: notifs }) }
      catch {
        await p.schedule({ notifications: notifs.map(n => ({ ...n, schedule: { at: n.schedule.at } })) })
      }
    }
    prev[group] = notifs.map(n => n.id); lsSet('rfq_rem_ids', prev)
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
    const p = await ln()
    await ensureFamilyChannels(p)
    const notif = { id: 7, channelId: getFamilyChannelId(), title: 'رفيق — تجربة التذكير', body: 'التذكير التجريبي وصل بنجاح! إشعارات الأسرة والأدوية شغالة.', schedule: { at, allowWhileIdle: true } }
    try {
      await p.schedule({ notifications: [notif] })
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

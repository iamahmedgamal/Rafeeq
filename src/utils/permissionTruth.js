// One reading of "can Rafeeq actually notify this person", shared by every screen that says
// something about it. Android has two switches that both have to be on: the notification grant
// (POST_NOTIFICATIONS) and the app's own notification switch in the system settings. A screen that
// reads only the first one ends up telling a person «كل حاجة جاهزة» while Android drops every alert,
// and a screen that reads them in two separate renders ends up with a red «مقفولة» chip above a
// sentence that says everything is fine. So the reading is one snapshot and one verdict.
import { getNotificationPermissionState } from './notificationPrefs.js'
import { getDeviceNotificationInfo, isAggressiveOem, isNativeApp } from './nativeSystem.js'

export const NOTIFICATION_PERMISSION_EVENT = 'rfq:notification-permission'

/** Tell every screen that the permission was just read or just changed. */
export function announceNotificationPermission() {
  try { window.dispatchEvent(new Event(NOTIFICATION_PERMISSION_EVENT)) } catch {}
}

/** Listen for those announcements. Returns the unsubscribe function. */
export function onNotificationPermission(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(NOTIFICATION_PERMISSION_EVENT, fn)
  return () => window.removeEventListener(NOTIFICATION_PERMISSION_EVENT, fn)
}

/**
 * One verdict from one snapshot.
 * state: what the OS says about the grant ('granted' | 'denied' | 'prompt' | 'unknown' | 'unsupported')
 * info: what the device says about the rest of the chain, or null when the native plugin is absent.
 * status: granted | blocked | denied | ask | unsupported | unknown
 */
export function judgeNotificationPermission(state, info) {
  const native = isNativeApp()
  const blocked = Array.isArray(info?.blockedChannels) ? info.blockedChannels.length : 0
  // The grant can be on while the app's own notification switch is off. In that state Android
  // delivers nothing, so the honest answer is «مقفولة», not «مفعّلة».
  const appSwitchOff = !!info && info.notificationsEnabled === false
  let status
  if (state === 'unsupported') status = 'unsupported'
  else if (state === 'granted' && appSwitchOff) status = 'blocked'
  else if (state === 'granted') status = 'granted'
  else if (state === 'denied') status = 'denied'
  else if (state === 'unknown') status = 'unknown'
  else status = 'ask'

  const label = status === 'granted' ? 'مفعّلة'
    : status === 'blocked' ? 'مقفولة'
      : status === 'denied' ? 'مقفولة'
        : status === 'unsupported' ? 'غير مدعومة'
          : status === 'unknown' ? 'بنتأكد…'
            : 'مش مفعّلة'

  const note = status === 'granted' ? ''
    : status === 'blocked' ? 'الإشعارات مقفولة لرفيق من إعدادات أندرويد، فمفيش تنبيه بيوصل. افتح الإعدادات وفعّلها.'
      : status === 'denied' ? (native ? 'الطلب اترفض قبل كده، فأندرويد مش هيسأل تاني. فعّلها من الإعدادات.' : 'الإشعارات مقفولة من إعدادات المتصفح.')
        : status === 'unsupported' ? 'الجهاز ده مش بيدعم الإشعارات.'
          : status === 'unknown' ? 'بنقرأ حالة الإذن من الجهاز دلوقتي.'
            : (native ? 'لسه مطلبش منك إذن الإشعارات.' : 'لسه مطلبش منك إذن المتصفح.')

  return {
    status,
    label,
    note,
    granted: status === 'granted',
    // the system dialog can still be raised
    canAsk: status === 'ask',
    // only Android's own settings screen can change it now
    needsSettings: status === 'blocked' || status === 'denied',
    appSwitchOff,
    blockedChannels: blocked,
    // false means the device could not be read; the card then shows no row for it instead of a green tick
    hasDeviceInfo: !!info,
    sdk: Number(info?.sdk) || 0,
    manufacturer: info?.manufacturer || '',
    exactAlarms: info ? info.exactAlarms !== false : true,
    batteryUnrestricted: info ? info.batteryUnrestricted !== false : true,
    aggressiveOem: isAggressiveOem(info?.manufacturer),
    native
  }
}

/** Read the grant and the device chain once and judge them together. */
export async function readNotificationPermission() {
  let state = 'unknown'
  try { state = await getNotificationPermissionState() } catch {}
  let info = null
  try { info = await getDeviceNotificationInfo() } catch {}
  return judgeNotificationPermission(state, info)
}

/**
 * The one rule for asking again: only while the verdict says it is not granted, and only when the
 * person has not already said «مش دلوقتي» or been asked before. A grant that lands anywhere in the
 * app makes this false on the next read, so the request cannot come back from the top.
 */
export function shouldAskForNotifications({ verdict, dismissed, shown, snoozeUntil, now = Date.now() }) {
  if (!verdict) return false
  if (verdict.granted) return false
  if (verdict.status === 'unsupported') return false
  if (dismissed) return false
  if (shown) return false
  if (Number(snoozeUntil) > now) return false
  return true
}

/**
 * The summary line of the account card. «كل حاجة جاهزة» is allowed only when the permission is
 * granted and every other link the card lists is green too; otherwise the line names what is left.
 */
export function notificationSummary(verdict, { blockedChannels = 0, fixNote = '' } = {}) {
  if (!verdict) return ''
  const chainOk = !verdict.hasDeviceInfo || (verdict.exactAlarms && verdict.batteryUnrestricted)
  const allGood = verdict.granted && chainOk && !(blockedChannels || verdict.blockedChannels)
  if (allGood) return 'كل حاجة جاهزة، والتنبيهات هتوصلك زي ما هي مضبوطة.'
  if (!verdict.granted) return verdict.note
  return fixNote || 'عشان توصلك أوقات الصلاة وتذكيرات تجديد أوراقك، راجع البنود اللي تحت.'
}

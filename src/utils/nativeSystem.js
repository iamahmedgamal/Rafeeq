// Bridge to the small native RafeeqSystem plugin (android-src/). Every call resolves, never throws,
// so an older APK without the plugin simply reports "unavailable" instead of breaking the screen.
import { registerPlugin } from '@capacitor/core'

const RafeeqSystem = registerPlugin('RafeeqSystem')
export const isNativeApp = () => !!(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.())

const safe = async (fn, fallback = null) => {
  if (!isNativeApp()) return fallback
  try { return await fn() } catch { return fallback }
}

/** { sdk, release, manufacturer, model, notificationsEnabled, exactAlarms, batteryUnrestricted, channelCount, blockedChannels } or null */
export const getDeviceNotificationInfo = () => safe(() => RafeeqSystem.getInfo())
export const openNotificationSettings = () => safe(() => RafeeqSystem.openNotificationSettings().then(() => true), false)
export const openExactAlarmSettings = () => safe(() => RafeeqSystem.openExactAlarmSettings().then(() => true), false)
export const openAppSettings = () => safe(() => RafeeqSystem.openAppSettings().then(() => true), false)
export const showNativeNow = (title, body) => safe(() => RafeeqSystem.showNow({ title, body }).then(() => true), false)

/** Subscribe this install to the "updates" FCM topic (new-version pushes). Resolves true/false, never throws. */
export const subscribeUpdatesTopic = () => safe(async () => !!(await RafeeqSystem.subscribeUpdatesTopic())?.ok, false)

// Chinese-OEM skins kill scheduled alarms unless the app is allowed to run in the background.
export const AGGRESSIVE_OEMS = ['xiaomi', 'redmi', 'poco', 'oppo', 'realme', 'vivo', 'huawei', 'honor', 'oneplus', 'infinix', 'tecno', 'itel', 'transsion']
export const isAggressiveOem = m => AGGRESSIVE_OEMS.some(x => String(m || '').toLowerCase().includes(x))

/** Play install referrer string such as "ref=AB12CD", or "" when there is none. */
export const getInstallReferrer = () => safe(async () => (await RafeeqSystem.getInstallReferrer())?.referrer || '', '')

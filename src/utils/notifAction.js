// Ahmed, 9 Dec: on «حسابي» a button said «اسمح» in a state where Android would not show a dialog at all - a button
// promising something that cannot happen. The question is not «what is the permission state» but «have we already
// asked on this install». Never asked and not granted: ask, the dialog is real. Asked before and still not granted:
// go straight to settings. The flag is persisted so a reload cannot make the app forget and promise again.
const NOTIF_ASKED_KEY = 'rfq_notif_asked'

export const askedBefore = () => { try { return localStorage.getItem(NOTIF_ASKED_KEY) === '1' } catch { return false } }
export const markAsked = () => { try { localStorage.setItem(NOTIF_ASKED_KEY, '1') } catch {} }

/** 'settings' when Android settings is the only way forward, 'ask' when a real request is still possible, null when granted. */
export function notifAction({ granted, needsSettings, native, asked }) {
  if (granted) return null
  if (native && (needsSettings || asked)) return 'settings'
  return 'ask'
}

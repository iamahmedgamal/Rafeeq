// Apps managed from this dashboard. Add a new app here: its sections and data source plug in
// without touching the shell. `ready:false` entries show in the switcher as "قريباً" and cannot be opened.
export const ADMIN_APPS = [
  { id: 'rafeeq', name: 'رفيق', subtitle: 'لوحة التحكم', icon: '/icon.svg', ready: true, previewUrl: '/?admin_preview=1' }
]
// previewUrl: page that renders the real app for a signed-in admin (the app itself enforces the sign-in).
const KEY = 'rafeeqAdminApp'
export function readAdminApp(storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  let id = ''
  try { id = storage?.getItem(KEY) || '' } catch {}
  return ADMIN_APPS.find(a => a.id === id && a.ready) || ADMIN_APPS[0]
}
export function saveAdminApp(id, storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!ADMIN_APPS.some(a => a.id === id && a.ready)) return false
  try { storage?.setItem(KEY, id); return true } catch { return false }
}

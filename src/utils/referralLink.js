// Adds the user's invite code to a share link. Play URLs get the install referrer parameter,
// web URLs get ?ref=. No code means the link is returned unchanged.
export function withReferral(url = '', code = '') {
  const clean = String(code || '').trim().toUpperCase()
  if (!url || !/^[A-Z0-9_-]{3,32}$/.test(clean)) return url
  try {
    const u = new URL(url)
    if (u.hostname === 'play.google.com') u.searchParams.set('referrer', `ref=${clean}`)
    else u.searchParams.set('ref', clean)
    return u.toString()
  } catch { return url }
}
export function referralFromInstallReferrer(raw = '') {
  try {
    const v = new URLSearchParams(decodeURIComponent(String(raw))).get('ref') || ''
    const c = v.trim().toUpperCase()
    return /^[A-Z0-9_-]{3,32}$/.test(c) ? c : ''
  } catch { return '' }
}
// Web visit: ?ref=CODE in the address bar. Remembered locally until the invite is claimed.
export function referralFromSearch(search = '') {
  try {
    const c = (new URLSearchParams(String(search)).get('ref') || '').trim().toUpperCase()
    return /^[A-Z0-9_-]{3,32}$/.test(c) ? c : ''
  } catch { return '' }
}
// The signed-in user's own code is kept locally so share buttons anywhere can attach it.
export function rememberOwnReferral(code = '') {
  try { const c = String(code || '').trim().toUpperCase(); if (/^[A-Z0-9_-]{3,32}$/.test(c)) localStorage.setItem('rf_myref', c); else localStorage.removeItem('rf_myref') } catch { /* storage blocked */ }
}
export function ownReferral() {
  try { return localStorage.getItem('rf_myref') || '' } catch { return '' }
}

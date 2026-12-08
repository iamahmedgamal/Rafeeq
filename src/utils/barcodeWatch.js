// Opt-in «ابلغني لما يتضاف»: stores the barcode with the account id so we can send one thank-you notification
// when the product is added. Only runs after the person taps the button. Delete the document to stop it.
import { validMissCode } from './barcodeMiss.js'
export const BARCODE_WATCH_KEY = 'rfq_bc_watch'
export const watchDocId = (uid, code) => `${uid}_${code}`
export function readWatched(storage = typeof localStorage === 'undefined' ? null : localStorage) {
  try { const v = JSON.parse(storage?.getItem(BARCODE_WATCH_KEY) || '[]'); return Array.isArray(v) ? v.filter(validMissCode) : [] } catch { return [] }
}
function remember(code, storage) { try { storage?.setItem(BARCODE_WATCH_KEY, JSON.stringify([...readWatched(storage).filter(c => c !== code), code].slice(-100))) } catch {} }
// Returns 'watching' | 'already' | 'invalid' | 'failed'. Never throws.
export async function watchBarcode(code, { storage = typeof localStorage === 'undefined' ? null : localStorage, send, getUid, enablePush } = {}) {
  if (!validMissCode(code)) return 'invalid'
  if (readWatched(storage).includes(code)) return 'already'
  try {
    let uid
    if (getUid) uid = await getUid()
    else { const { ensureAuth } = await import('../firebase'); uid = (await ensureAuth()).uid }
    if (!uid) return 'failed'
    if (send) await send(watchDocId(uid, code), { gtin: code, uid })
    else {
      const [{ doc, setDoc, serverTimestamp }, { db }] = await Promise.all([import('firebase/firestore'), import('../firebase')])
      await setDoc(doc(db, 'barcodeWatchers', watchDocId(uid, code)), { gtin: code, uid, ts: serverTimestamp() })
    }
    remember(code, storage)
    if (enablePush) { try { await enablePush() } catch {} }
    else { try { const { registerNativePushToken } = await import('../firebase'); await registerNativePushToken(true) } catch {} }
    return 'watching'
  } catch (error) {
    if (error?.code === 'permission-denied') { remember(code, storage); return 'already' }
    return 'failed'
  }
}

import { VAULT_KEY_NAMES, getVaultScope, vaultDbName, vaultKey } from './vaultScope.js'

// Vault encryption: documents are encrypted with AES-GCM using a key derived from the user's PIN
// (PBKDF2-SHA256). The PIN itself is never stored — only a random salt and an encrypted check value.
const enc = new TextEncoder()
const dec = new TextDecoder()
export const PBKDF2_ITERATIONS = 310000
// A tampered meta must not weaken the key: same floor the native derive enforces.
export const PBKDF2_MIN_ITERATIONS = 100000
export const VERIFIER_TEXT = 'rafeeq-vault-ok'
export const VAULT_META_KEY = VAULT_KEY_NAMES.meta
export const LEGACY_PIN_KEY = VAULT_KEY_NAMES.legacyPin
export const ATTEMPTS_KEY = VAULT_KEY_NAMES.attempts

const toB64 = buf => {
  const bytes = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const fromB64 = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0))

export function randomSaltB64() {
  return toB64(crypto.getRandomValues(new Uint8Array(16)))
}

export async function deriveVaultKey(pin, saltB64, iterations = PBKDF2_ITERATIONS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(saltB64), iterations: Math.max(Number(iterations) || PBKDF2_ITERATIONS, PBKDF2_MIN_ITERATIONS), hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable: the raw key can never be read back out of the browser
    ['encrypt', 'decrypt']
  )
}

export async function encryptJSON(key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)))
  return { iv: toB64(iv), ct: toB64(ct) }
}

export async function decryptJSON(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct))
  return JSON.parse(dec.decode(pt))
}

// Creates the stored metadata for a new PIN.
export async function createVaultMeta(pin, iterations = PBKDF2_ITERATIONS) {
  const salt = randomSaltB64()
  const key = await deriveVaultKey(pin, salt, iterations)
  const verifier = await encryptJSON(key, VERIFIER_TEXT)
  return { key, meta: { v: 2, salt, iterations, verifier } }
}

// Returns the key when the PIN is right, null when it is wrong.
export async function openVault(pin, meta) {
  try {
    const key = await deriveVaultKey(pin, meta.salt, meta.iterations || PBKDF2_ITERATIONS)
    return (await decryptJSON(key, meta.verifier)) === VERIFIER_TEXT ? key : null
  } catch {
    return null
  }
}

export async function checkKey(key, meta) {
  try { return (await decryptJSON(key, meta.verifier)) === VERIFIER_TEXT } catch { return false }
}

// A stored document is either plain {cat,title,expiry,images} or encrypted {enc:{iv,ct}}.
const SECRET_FIELDS = ['cat', 'title', 'expiry', 'images', 'front', 'back']
export async function sealDoc(key, doc) {
  if (doc.enc) return doc
  const secret = {}
  for (const f of SECRET_FIELDS) if (doc[f] !== undefined) secret[f] = doc[f]
  return { id: doc.id, createdAt: doc.createdAt, enc: await encryptJSON(key, secret) }
}
export async function unsealDoc(key, doc) {
  if (!doc.enc) return doc
  return { id: doc.id, createdAt: doc.createdAt, ...(await decryptJSON(key, doc.enc)) }
}

// Wrong-PIN throttling: 5 free tries, then 30s, 60s, 120s… (capped at 1 hour).
export function lockoutRemainingMs(state, nowMs = Date.now()) {
  const fails = Number(state?.fails || 0)
  if (fails < 5) return 0
  const wait = Math.min(3600000, 30000 * 2 ** (fails - 5))
  return Math.max(0, Number(state?.lastFail || 0) + wait - nowMs)
}

// Legacy (v1) check: unsalted SHA-256 of the PIN. Used once, to migrate to v2.
export async function legacyPinHash(pin) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(String(pin).trim()))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// The scoped storage key of the account in scope, for a caller that holds only the base name (the local
// proof harness reads these keys straight out of localStorage).
export function currentVaultKey(base) {
  return vaultKey(base, getVaultScope())
}

// The device-wide database name, kept only so the migration and older tests can name it.
export const VAULT_DB_NAME = 'rafeeq_vault_db'
// Wipes one account's vault documents, lock and settings from this device (used by account deletion).
// Another account's vault on the same device is not touched.
export function wipeVault(scope = getVaultScope()) {
  try { for (const name of Object.values(VAULT_KEY_NAMES)) localStorage.removeItem(vaultKey(name, scope)) } catch {}
  return new Promise(res => {
    try { const r = indexedDB.deleteDatabase(vaultDbName(scope)); r.onsuccess = r.onerror = r.onblocked = () => res() } catch { res() }
  })
}


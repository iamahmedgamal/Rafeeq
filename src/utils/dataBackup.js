import { randomSaltB64, deriveVaultKey, encryptJSON, decryptJSON } from './vaultCrypto.js'
import { HEALTH_FEATURES } from './features.js'
import { EXPENSES_KEY, EXPENSES_SETTINGS_KEY } from './expensesStore.js'

// Encrypted on-device backup of Family (full build only) and Expenses data, so people can move to a new phone.
// Nothing is uploaded. The vault has its own backup and is not included here.
export const BACKUP_KEYS = Object.freeze([
  ...(HEALTH_FEATURES ? ['rfq_fam_members', 'rfq_fam_meds', 'rfq_fam_growth', 'rfq_fam_labs', 'rfq_fam_fevers', 'rfq_fam_vitals', 'rfq_fam_self_role'] : []),
  EXPENSES_KEY, EXPENSES_SETTINGS_KEY
])
const FORMAT = 'rafeeq-data-backup'
const ITER = 310000
const MIN_PASS = 6

export async function createDataBackup(password, storage = globalThis.localStorage) {
  if (String(password || '').length < MIN_PASS) throw new Error('short_password')
  const data = {}
  for (const k of BACKUP_KEYS) { const v = storage.getItem(k); if (v != null) data[k] = v }
  const salt = randomSaltB64()
  const key = await deriveVaultKey(password, salt, ITER)
  const box = await encryptJSON(key, { at: new Date().toISOString(), data })
  return JSON.stringify({ format: FORMAT, v: 1, salt, iter: ITER, ...box })
}

export async function restoreDataBackup(text, password, storage = globalThis.localStorage) {
  let file
  try { file = JSON.parse(String(text)) } catch { throw new Error('bad_file') }
  if (!file || file.format !== FORMAT || file.v !== 1 || file.iter !== ITER || !file.salt || !file.iv || !file.ct) throw new Error('bad_file')
  let payload
  try { payload = await decryptJSON(await deriveVaultKey(password, file.salt, file.iter), file) } catch { throw new Error('wrong_password') }
  const data = payload?.data
  if (!data || typeof data !== 'object') throw new Error('bad_file')
  let restored = 0
  for (const k of BACKUP_KEYS) {
    if (typeof data[k] !== 'string') continue
    try { JSON.parse(data[k]) } catch { continue }
    storage.setItem(k, data[k]); restored++
  }
  return restored
}

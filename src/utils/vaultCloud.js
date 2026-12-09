// The cloud copy of the vault: upload only. Pulling is its own patch.
//
// Opt-in and off by default: nothing leaves the device until the person turns it on. What goes up is
// the sealed row exactly as the device stored it, plus the vault lock's public parts (the salt, the
// iteration count and an encrypted verifier). The PIN never leaves the device, so the server cannot
// read a single document, and there is no recovery: a forgotten PIN means the cloud copy is
// unreadable forever.
//
// Two rules hold everywhere in this file. A local save never waits on the network and never fails
// because of it: every call returns a result and swallows its own errors. And a failed upload is
// queued in localStorage, scoped to the account, so the next call or the next unlock retries it.
//
// firebase/firestore is injected (and only imported lazily when it is not) so the tests run in node
// against a fake and nothing here needs a browser or a network to be checked.

import { GUEST_SCOPE, getVaultScope, vaultKey } from './vaultScope.js'
import { vaultTransaction, VAULT_DOCUMENTS } from './vaultStorage.js'

export const CLOUD_FLAG = 'rfq_vault_cloud'
export const CLOUD_QUEUE = 'rfq_vault_cloud_queue'
export const CLOUD_ROOT = 'users'
export const CLOUD_DOCS = 'vaultDocs'
export const CLOUD_LOCK = 'vaultLock'
export const CLOUD_LOCK_ID = 'lock'

// Firestore's ceiling is 1 MiB per document. 700 KB leaves room for the envelope and for the encoded
// strings, and a document that would not fit is refused with a clear reason instead of failing at the
// network with an error nobody can read.
export const MAX_CLOUD_DOC_BYTES = 700 * 1024
export const MAX_QUEUE = 60
// Where a deleted document leaves a line behind. One tombstone per document: an id and the moment it was
// deleted, no content and nothing the server could turn back into a document. It exists because a delete
// that only removes the cloud copy leaves every other phone holding a copy nobody will ever remove, and
// the person who deleted it has no way to know: the screen said it was gone and it was not.
export const CLOUD_DELETES = 'vaultDeletes'

const loadFirestore = () => import('firebase/firestore')
// The database the app writes to. A test injects it; the app does not, and before this every call from
// the vault screen passed no database at all, so every upload, every pull and every lock write failed on
// the very first argument: uploads were filed as "queued" and never sent, and the restore always answered
// "unreachable". Imported lazily, so this module still needs no browser to be checked.
const loadDb = () => import('../firebase').then(module => module.db)
const connect = async (api, db) => {
  const fs = api || (await loadFirestore())
  // A test injects the API and may not care which database its fake is handed; the app injects neither,
  // and that is the case this has to get right.
  return { fs, db: db || (api ? undefined : await loadDb()) }
}
const store = () => (typeof localStorage === 'undefined' ? null : localStorage)
const bytesOf = value => new TextEncoder().encode(JSON.stringify(value)).length

// A refusal by the server's rules is not a network failure. Retrying it forever is silent and pointless,
// and the person needs to hear that it is about the account, not about their connection. Firestore
// reports it as `permission-denied` (with an older message wording still in the wild), and nothing else
// in this file produces that code, so nothing else is read as a refusal.
const isDenied = error => {
  const code = String(error?.code || '')
  const message = String(error?.message || '')
  return code === 'permission-denied' || /permission-denied|insufficient permissions/i.test(message)
}

export const cloudFlagKey = (scope = getVaultScope()) => vaultKey(CLOUD_FLAG, scope)
export const cloudQueueKey = (scope = getVaultScope()) => vaultKey(CLOUD_QUEUE, scope)

// A guest has no account and an anonymous uid is a stranger's uid. Both are refused here, so nothing
// is ever written under an identity that is not the person's own.
export function cloudUidFor(scope = getVaultScope()) {
  const value = String(scope || '').trim()
  return !value || value === GUEST_SCOPE ? '' : value
}

export function cloudEnabled(scope = getVaultScope()) {
  try { return store()?.getItem(cloudFlagKey(scope)) === 'on' } catch { return false }
}

export function setCloudEnabled(scope = getVaultScope(), on = false) {
  try {
    const s = store()
    if (!s) return false
    if (on) s.setItem(cloudFlagKey(scope), 'on')
    else s.removeItem(cloudFlagKey(scope))
    return true
  } catch { return false }
}

// What a document looks like on its way up: the sealed row and nothing else. A plain document has no
// `enc`, so it is refused rather than uploaded in the clear.
//
// The row's own updatedAt is what the document actually says about itself: a document written three
// days ago and uploaded now must not look newer than one written yesterday on another phone. A row with
// no usable time of its own goes up with no time at all. The moment of upload is not a time the
// document has: a document saved before updatedAt existed (sealDoc never wrote one, and every row from
// an older build has none) would otherwise be stamped "now" by the first upload after this update, and
// that invented stamp would outrank a genuinely newer edit made on another phone, so the merge would
// put the older content back. With no time on the row, the merge counts the copy as ambiguous and
// raises a conflict, exactly as it already does for a local row with no time. Nothing here invents one.
export function planCloudDoc(row) {
  if (!row || typeof row.id !== 'string' || !row.id) return { ok: false, reason: 'no-id' }
  if (typeof row.createdAt !== 'number') return { ok: false, reason: 'no-created-at' }
  const enc = row.enc
  if (!enc || typeof enc.iv !== 'string' || typeof enc.ct !== 'string') return { ok: false, reason: 'not-sealed' }
  const stamp = typeof row.updatedAt === 'string' && row.updatedAt.length > 0 && row.updatedAt.length <= 40 ? row.updatedAt : ''
  const doc = { id: row.id, createdAt: row.createdAt, enc: { iv: enc.iv, ct: enc.ct } }
  if (stamp) doc.updatedAt = stamp
  const bytes = bytesOf(doc)
  if (bytes > MAX_CLOUD_DOC_BYTES) return { ok: false, reason: 'too-large', bytes }
  return { ok: true, doc, bytes }
}

// The lock is the one document that lets a new device derive the same key from the same PIN. It holds
// no key of its own: only how the key was derived and a verifier the phone can check a PIN against.
export function planCloudLock(meta) {
  if (!meta || typeof meta.salt !== 'string' || !meta.salt) return { ok: false, reason: 'bad-lock' }
  if (!Number.isFinite(meta.iterations) || meta.iterations < 1000) return { ok: false, reason: 'bad-lock' }
  const verifier = meta.verifier
  if (!verifier || typeof verifier.iv !== 'string' || typeof verifier.ct !== 'string') return { ok: false, reason: 'bad-lock' }
  return { ok: true, doc: { salt: meta.salt, iterations: meta.iterations, verifier: { iv: verifier.iv, ct: verifier.ct } } }
}

function readQueue(scope) {
  try {
    const raw = store()?.getItem(cloudQueueKey(scope))
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter(item => item && typeof item.id === 'string') : []
  } catch { return [] }
}

function writeQueue(scope, list) {
  try {
    const s = store()
    if (!s) return
    if (!list.length) s.removeItem(cloudQueueKey(scope))
    else s.setItem(cloudQueueKey(scope), JSON.stringify(list.slice(-MAX_QUEUE)))
  } catch {}
}

// One entry per document: the newest attempt for an id replaces the older one, so a document saved
// three times offline is uploaded once.
function enqueue(scope, entry) {
  const list = readQueue(scope).filter(item => item.id !== entry.id)
  list.push(entry)
  writeQueue(scope, list)
}

export function queuedCount(scope = getVaultScope()) {
  return readQueue(scope).length
}

export function clearQueue(scope = getVaultScope()) {
  writeQueue(scope, [])
}

const docRef = (fs, db, ...parts) => fs.doc(db, CLOUD_ROOT, ...parts)

const timeOf = row => (typeof row?.updatedAt === 'string' && row.updatedAt.length > 0 && row.updatedAt.length <= 40 ? row.updatedAt : '')

// The write is a transaction, not a blind set: it reads the cloud copy first and refuses when that copy
// is newer than what this device holds. An edit made offline at 09:00 and flushed at 11:00 must not put
// the cloud back to 09:00 over a copy another phone edited at 10:00. The rule is the one the pull side
// already uses: the same ciphertext is nothing to do, both sides carrying a time means only a strictly
// later one writes, and no usable time on either side is ambiguous, so it refuses instead of writing.
//
// The lock is written under the same strictly-later rule and is NOT the exception it used to be. It now
// carries its own written-at time, stamped when the PIN changed rather than when the upload happened, so
// a lock flushed late from an offline phone cannot replace the lock another phone wrote after it. Do not
// "fix" this back into a blind write: a lock that refuses to update is worse than a lock that can be
// replayed, because a PIN change that never reaches the cloud leaves the next phone deriving the old key
// and finding every document unreadable, which is silent data loss wearing the costume of a safeguard.
// A cloud lock with no time at all was written by a build before this rule, so it is stale by definition
// and must not block the write; the alternative is the same trap by a different route.
async function writeDoc({ uid, collection, id, doc, api, db }) {
  const { fs, db: database } = await connect(api, db)
  const reference = docRef(fs, database, uid, collection, id)
  return await fs.runTransaction(database, async run => {
    const snapshot = await run.get(reference)
    const cloud = snapshot && snapshot.exists?.() ? snapshot.data() : null
    const mine = timeOf(doc), theirs = timeOf(cloud)
    if (cloud && collection === CLOUD_DOCS) {
      const same = cloud.enc && typeof cloud.enc.iv === 'string' && typeof cloud.enc.ct === 'string'
        && cloud.enc.iv === doc.enc.iv && cloud.enc.ct === doc.enc.ct
      if (same) return { ok: true, same: true }
      if (!mine || !theirs || mine <= theirs) return { ok: false, reason: 'conflict' }
    } else if (cloud && theirs && !(mine && mine > theirs)) return { ok: false, reason: 'conflict' }
    run.set(reference, doc, collection === CLOUD_DOCS && mine ? { merge: true } : {})
    return { ok: true }
  })
}

async function removeDoc({ uid, id, api, db }) {
  const { fs, db: database } = await connect(api, db)
  await fs.deleteDoc(docRef(fs, database, uid, CLOUD_DOCS, id))
}

export async function pushVaultDoc({ uid, row, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in' }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off' }
  const plan = planCloudDoc(row)
  if (!plan.ok) return plan
  try {
    const written = await writeDoc({ uid: account, collection: CLOUD_DOCS, id: plan.doc.id, doc: plan.doc, api, db })
    // A refusal is not a failure to retry: the cloud copy is newer and the device in the person's hand
    // keeps its own content, exactly as the pull side does when it counts a conflict.
    if (!written.ok) return { ok: false, reason: written.reason, id: plan.doc.id }
    return { ok: true, id: plan.doc.id }
  } catch (error) {
    enqueue(scope, { kind: 'put', id: plan.doc.id, doc: plan.doc })
    // The document is kept for a later try either way. What changes is what the screen is told: a
    // refusal is not "no connection", and saying so would send someone to check their Wi-Fi.
    return { ok: false, reason: isDenied(error) ? 'denied' : 'queued', error: error?.message || 'upload failed' }
  }
}

// The newest action wins, the same rule every other vault write follows: a copy whose own time is strictly
// later than the tombstone is an edit made after the delete, and it survives. Anything else is deleted.
export function planTombstone(id, deletedAt) {
  if (typeof id !== 'string' || !id) return { ok: false, reason: 'no-id' }
  const at = typeof deletedAt === 'string' && deletedAt.length > 0 && deletedAt.length <= 40 ? deletedAt : ''
  if (!at) return { ok: false, reason: 'no-time' }
  return { ok: true, doc: { id, deletedAt: at } }
}

async function writeTombstone({ uid, id, deletedAt, api, db }) {
  const { fs, db: database } = await connect(api, db)
  const reference = docRef(fs, database, uid, CLOUD_DELETES, id)
  return await fs.runTransaction(database, async run => {
    const snapshot = await run.get(reference)
    const cloud = snapshot && snapshot.exists?.() ? snapshot.data() : null
    const theirs = typeof cloud?.deletedAt === 'string' ? cloud.deletedAt : ''
    // A tombstone is never moved back in time: the later delete is the one that counts, and a late flush
    // from a phone that deleted earlier must not undo it.
    if (cloud && theirs && deletedAt <= theirs) return { ok: true, same: true }
    run.set(reference, { id, deletedAt })
    return { ok: true }
  })
}

export async function pushVaultDelete({ uid, id, deletedAt, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in' }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off' }
  const plan = planTombstone(id, deletedAt)
  if (!plan.ok) return { ok: false, reason: plan.reason }
  try {
    const written = await writeTombstone({ uid: account, id, deletedAt: plan.doc.deletedAt, api, db })
    return written.ok ? { ok: true, id } : { ok: false, reason: written.reason || 'conflict', id }
  } catch (error) {
    enqueue(scope, { kind: 'del', id, deletedAt: plan.doc.deletedAt })
    return { ok: false, reason: isDenied(error) ? 'denied' : 'queued', error: error?.message || 'delete failed', id }
  }
}

export async function pullCloudDeletes({ uid, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in', deletes: [] }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off', deletes: [] }
  try {
    const { fs, db: database } = await connect(api, db)
    const snapshot = await fs.getDocs(fs.collection(database, CLOUD_ROOT, account, CLOUD_DELETES))
    const deletes = snapshot.docs.map(item => item.data())
      .filter(row => row && typeof row.id === 'string' && row.id.length > 0 && typeof row.deletedAt === 'string' && row.deletedAt.length > 0 && row.deletedAt.length <= 40)
      .map(row => ({ id: row.id, deletedAt: row.deletedAt }))
    return { ok: true, deletes }
  } catch (error) {
    return { ok: false, reason: isDenied(error) ? 'denied' : 'unreachable', deletes: [], error: error?.message || 'pull failed' }
  }
}

// A tombstone exists so a phone that still holds a deleted document removes it, and it is worth nothing once
// every phone has had that chance. They are pruned from the flush, oldest first, after this many days: the
// merge reads the whole collection on every run, so a collection that grows for the life of the account is
// a read cost that grows with it. The trade is deliberate and accepted: a phone that stays offline longer
// than this window can put a deleted document back, because the delete it would have seen is gone.
export const TOMBSTONE_KEEP_DAYS = 180
export const TOMBSTONE_PRUNE_LIMIT = 50

export async function pruneOldDeletes({ uid, scope = getVaultScope(), api, db, now = Date.now(), keepDays = TOMBSTONE_KEEP_DAYS, limit = TOMBSTONE_PRUNE_LIMIT } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in', removed: 0 }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off', removed: 0 }
  const cutoff = new Date(now - keepDays * 86400000).toISOString()
  try {
    const { fs, db: database } = await connect(api, db)
    const old = fs.query(fs.collection(database, CLOUD_ROOT, account, CLOUD_DELETES), fs.where('deletedAt', '<', cutoff), fs.limit(limit))
    const snapshot = await fs.getDocs(old)
    let removed = 0
    for (const item of snapshot.docs) {
      await fs.deleteDoc(fs.doc(database, CLOUD_ROOT, account, CLOUD_DELETES, item.id))
      removed += 1
    }
    return { ok: true, removed, cutoff }
  } catch (error) {
    return { ok: false, reason: isDenied(error) ? 'denied' : 'unreachable', removed: 0, cutoff, error: error?.message || 'prune failed' }
  }
}

export async function deleteVaultDoc({ uid, id, deletedAt, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in' }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off' }
  if (typeof id !== 'string' || !id) return { ok: false, reason: 'no-id' }
  // The tombstone goes first. If it cannot be written the document stays everywhere, which is a delete that
  // did not happen rather than a delete that half happened: the other phones still have a copy and so does
  // the account, and the next flush writes the line.
  const at = planTombstone(id, deletedAt || new Date().toISOString())
  if (!at.ok) return { ok: false, reason: at.reason }
  try {
    await writeTombstone({ uid: account, id, deletedAt: at.doc.deletedAt, api, db })
    await removeDoc({ uid: account, id, api, db })
    return { ok: true, id, deletedAt: at.doc.deletedAt }
  } catch (error) {
    enqueue(scope, { kind: 'del', id, deletedAt: at.doc.deletedAt })
    return { ok: false, reason: isDenied(error) ? 'denied' : 'queued', error: error?.message || 'delete failed' }
  }
}

export async function pushVaultLock({ uid, meta, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in' }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off' }
  const plan = planCloudLock(meta)
  if (!plan.ok) return plan
  // The lock's own time is stamped here, when the PIN changed, and the queue stores it as it is: a lock
  // flushed hours later carries the moment it was written, not the moment it was flushed.
  const doc = { ...plan.doc, updatedAt: new Date().toISOString() }
  try {
    const written = await writeDoc({ uid: account, collection: CLOUD_LOCK, id: CLOUD_LOCK_ID, doc, api, db })
    if (!written.ok) return { ok: false, reason: written.reason }
    return { ok: true }
  } catch (error) {
    enqueue(scope, { kind: 'lock', id: CLOUD_LOCK_ID, doc })
    return { ok: false, reason: isDenied(error) ? 'denied' : 'queued', error: error?.message || 'upload failed' }
  }
}

// Retries what failed before, oldest first, and keeps whatever still fails. Called on unlock and after
// a successful upload, never in the middle of a save.
export async function flushCloudQueue({ uid, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in', sent: 0, left: 0, pruned: 0 }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off', sent: 0, left: 0, pruned: 0 }
  // The oldest tombstones go first, and this runs even when the queue is empty: the queue is usually empty,
  // and a sweep that only ran on a failed upload would never run at all. A prune that cannot run never
  // fails the flush; the tombstones simply stay, which is the safe direction.
  let pruned = 0
  try {
    const sweep = await pruneOldDeletes({ uid: account, scope, api, db })
    pruned = sweep.removed || 0
  } catch { pruned = 0 }
  const list = readQueue(scope)
  if (!list.length) return { ok: true, reason: 'empty', sent: 0, left: 0, pruned }
  let sent = 0, conflicts = 0, denied = 0
  const left = []
  for (const entry of list) {
    try {
      if (entry.kind === 'del') {
        if (typeof entry.deletedAt === 'string' && entry.deletedAt) await writeTombstone({ uid: account, id: entry.id, deletedAt: entry.deletedAt, api, db })
        await removeDoc({ uid: account, id: entry.id, api, db })
      } else {
        const written = await writeDoc({ uid: account, collection: entry.kind === 'lock' ? CLOUD_LOCK : CLOUD_DOCS, id: entry.id, doc: entry.doc, api, db })
        // Refused because the cloud copy moved on: it is not kept for another try, and the person hears
        // about it once, the same way a pull reports what it would not overwrite.
        if (!written.ok) { conflicts += 1; continue }
      }
      sent += 1
    } catch (error) {
      if (isDenied(error)) denied += 1
      left.push(entry)
    }
  }
  writeQueue(scope, left)
  const result = { ok: left.length === 0, sent, left: left.length, conflicts, pruned }
  // Only present when the server actually refused, so an ordinary network failure reads exactly as it
  // did before and no caller has to learn a new field it never sees.
  if (denied) { result.denied = denied; result.reason = 'denied' }
  return result
}

// ---- pulling (item 3) -------------------------------------------------------------------------
//
// What comes down is the same sealed row that went up. A document this device does not have is added.
// A document it already has is never replaced by the cloud copy: two devices that both edited one
// document are counted as a conflict and left alone, because the device in the person's hand is the
// one they are looking at, and silently overwriting either side is how a document disappears.
//
// Nothing here runs on its own. A pull happens when the vault is unlocked with the cloud copy on, and
// it can fail without costing anything: the local vault is already open and complete before it starts.

// Two ISO strings, both from a phone's own clock. Only a strictly later one counts, so an equal or
// missing time never wins and never loses a document.
const newerThan = (theirs, mine) => typeof theirs === 'string' && typeof mine === 'string'
  && theirs.length <= 40 && mine.length <= 40 && theirs > mine

const isCloudRow = row => Boolean(row) && typeof row.id === 'string' && row.id
  && typeof row.createdAt === 'number'
  && row.enc && typeof row.enc.iv === 'string' && typeof row.enc.ct === 'string'

export async function pullCloudDocs({ uid, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in', docs: [] }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off', docs: [] }
  try {
    const { fs, db: database } = await connect(api, db)
    const snapshot = await fs.getDocs(fs.collection(database, CLOUD_ROOT, account, CLOUD_DOCS))
    const docs = snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(isCloudRow)
    return { ok: true, docs }
  } catch (error) {
    return { ok: false, reason: isDenied(error) ? 'denied' : 'unreachable', docs: [], error: error?.message || 'pull failed' }
  }
}

export async function pullCloudLock({ uid, scope = getVaultScope(), api, db } = {}) {
  const account = uid ?? cloudUidFor(scope)
  if (!account) return { ok: false, reason: 'not-signed-in', meta: null }
  if (!cloudEnabled(scope)) return { ok: false, reason: 'off', meta: null }
  try {
    const { fs, db: database } = await connect(api, db)
    const snapshot = await fs.getDoc(fs.doc(database, CLOUD_ROOT, account, CLOUD_LOCK, CLOUD_LOCK_ID))
    if (!snapshot || snapshot.exists?.() === false) return { ok: true, meta: null }
    const plan = planCloudLock(snapshot.data())
    return plan.ok ? { ok: true, meta: plan.doc } : { ok: false, reason: 'bad-lock', meta: null }
  } catch (error) {
    return { ok: false, reason: isDenied(error) ? 'denied' : 'unreachable', meta: null, error: error?.message || 'pull failed' }
  }
}

// Whether the account already holds a vault lock, asked without this phone's own cloud flag: that flag
// lives in this phone's storage and a reinstall clears it, so "off on this phone" says nothing about the
// account. The setup screen must not guess at this one — a new lock written over an account that already
// has one leaves every document already there unopenable by any PIN, because the salt that derived their
// key is gone. ok:false means the answer could not be had, which is not the same as "there is none".
export async function cloudLockState({ uid, api, db } = {}) {
  const account = uid ?? cloudUidFor(getVaultScope())
  if (!account) return { ok: false, reason: 'not-signed-in', exists: false, meta: null }
  try {
    const { fs, db: database } = await connect(api, db)
    const snapshot = await fs.getDoc(fs.doc(database, CLOUD_ROOT, account, CLOUD_LOCK, CLOUD_LOCK_ID))
    if (!snapshot || snapshot.exists?.() === false) return { ok: true, exists: false, meta: null }
    const plan = planCloudLock(snapshot.data())
    return plan.ok
      ? { ok: true, exists: true, meta: plan.doc }
      : { ok: false, reason: 'bad-lock', exists: true, meta: null }
  } catch (error) {
    return { ok: false, reason: 'unreachable', exists: false, meta: null, error: error?.message || 'read failed' }
  }
}

export async function mergeCloudIntoVault({ uid, scope = getVaultScope(), api, db, docs = null, deletes = null } = {}) {
  const pulled = docs ? { ok: true, docs } : await pullCloudDocs({ uid, scope, api, db })
  if (!pulled.ok) return { ok: false, reason: pulled.reason, added: 0, same: 0, replaced: 0, conflicts: 0, deleted: 0, restored: 0 }
  // The tombstones are read before anything is written, so a document deleted on another phone is never
  // added back in the same pass. A tombstone that cannot be read does not stop the merge: the documents
  // come down as they always did, and the delete is applied the next time the account answers.
  const pulledDeletes = deletes ? { ok: true, deletes } : await pullCloudDeletes({ uid, scope, api, db })
  const tombs = new Map((pulledDeletes.deletes || []).map(row => [row.id, row.deletedAt]))
  let local = []
  try { local = (await vaultTransaction(VAULT_DOCUMENTS, 'readonly', s => s.getAll(), scope)) || [] } catch { local = [] }
  const byId = new Map(local.map(row => [row.id, row]))
  let added = 0, same = 0, replaced = 0, conflicts = 0, deleted = 0, restored = 0
  // The newest action wins. A copy written strictly after the delete is an edit made later, so it stays and
  // goes back up; anything else is deleted here, because the person was already told it was gone.
  for (const [id, at] of tombs) {
    const mine = byId.get(id)
    if (!mine) continue
    if (newerThan(mine.updatedAt, at)) {
      restored += 1
      try { await writeDoc({ uid: uid ?? cloudUidFor(scope), collection: CLOUD_DOCS, id, doc: mine, api, db }) } catch {}
      continue
    }
    try {
      await vaultTransaction(VAULT_DOCUMENTS, 'readwrite', s => s.delete(id), scope)
      deleted += 1
    } catch { conflicts += 1 }
    byId.delete(id)
  }
  for (const row of pulled.docs) {
    const tomb = tombs.get(row.id)
    if (tomb && !newerThan(row.updatedAt, tomb)) continue
    const mine = byId.get(row.id)
    const theirs = { id: row.id, createdAt: row.createdAt, enc: { iv: row.enc.iv, ct: row.enc.ct } }
    if (typeof row.updatedAt === 'string' && row.updatedAt) theirs.updatedAt = row.updatedAt
    if (!mine) {
      try {
        await vaultTransaction(VAULT_DOCUMENTS, 'readwrite', s => s.put(theirs), scope)
        added += 1
      } catch { conflicts += 1 }
    } else if (mine.enc && mine.enc.iv === row.enc.iv && mine.enc.ct === row.enc.ct) same += 1
    else if (newerThan(row.updatedAt, mine.updatedAt)) {
      // Only a document that says it was written later may replace this one, and only when both sides
      // carry a time. A missing time on either side is ambiguous and counts as a conflict, so a copy
      // with no time of its own can never overwrite a newer edit made on another phone.
      try {
        await vaultTransaction(VAULT_DOCUMENTS, 'readwrite', s => s.put(theirs), scope)
        replaced += 1
      } catch { conflicts += 1 }
    } else conflicts += 1
  }
  return { ok: true, added, same, replaced, conflicts, deleted, restored }
}

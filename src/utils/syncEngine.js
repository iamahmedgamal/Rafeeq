// One sync pass over the phone's documents, cheap enough for the free Firestore tier.
//
// The phone reads one index document (`users/{uid}/sync/meta`) and skips every group whose `updatedAt` has not moved,
// instead of reading nine documents on every open. This is the same pass with the same document names, so the two
// builds cannot disagree about which copy is newer (Ahmed, 20 Dec 2026).
//
// Firestore is injected: `readDoc(docId)` and `writeDoc(docId, data)`. Nothing in here opens a connection, so the rules
// below are testable offline and the adapter is the only place that knows about the SDK.

import {
  SYNC_DOCS, SYNC_ORDER, MAX_PAYLOAD_CHARS, buildPayload, applyPayload, makeEnvelope, readEnvelope,
} from './syncShape.js'

export const LOCAL_META_KEY = 'rfq_sync_meta_v1'
export const LOCAL_OWNER_KEY = 'rfq_sync_owner_uid_v1'

// Change detection only, never integrity: the index compares this to decide whether a group moved. A collision would
// cost one skipped upload of identical bytes, and the next real edit moves the hash again.
export function fingerprint(text) {
  let hash = 0x811c9dc5
  const source = String(text ?? '')
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `${source.length}:${hash.toString(16)}`
}

function readLocalMeta(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(LOCAL_META_KEY) || '{}')
    const docs = parsed && typeof parsed.docs === 'object' && parsed.docs ? parsed.docs : {}
    const clean = {}
    for (const [docId, entry] of Object.entries(docs)) {
      if (!entry || typeof entry !== 'object') continue
      clean[docId] = { updatedAt: Number(entry.updatedAt) || 0, sha: String(entry.sha || '') }
    }
    return { docs: clean }
  } catch {
    return { docs: {} }
  }
}

function writeLocalMeta(storage, meta) {
  storage.setItem(LOCAL_META_KEY, JSON.stringify({ docs: meta.docs }))
}

/**
 * One pass. Returns what it did, per document, so the caller can show a status and a test can assert the read count.
 *
 * `remoteMeta` is the parsed `meta` document, or null on a first sync. A document whose remote `updatedAt` is newer than
 * the copy this device last synced is downloaded; a group that changed here is uploaded; a group that did not move on
 * either side is neither read nor written.
 */
export async function syncOnce({ uid, readDoc, writeDoc, storage, now = Date.now() }) {
  if (!uid || !storage) return { ok: false, reason: 'missing-uid' }
  const owner = storage.getItem(LOCAL_OWNER_KEY)
  if (owner && owner !== uid) {
    // Another account's data is in this browser. Writing it up would hand one person's expenses to another.
    return { ok: false, reason: 'other-owner' }
  }
  storage.setItem(LOCAL_OWNER_KEY, uid)

  const meta = readLocalMeta(storage)
  let remoteMeta = null
  try {
    remoteMeta = readEnvelope(await readDoc(SYNC_DOCS.META))
  } catch {
    remoteMeta = null
  }
  const remoteDocs = remoteMeta && typeof remoteMeta.payload === 'string' ? safeJson(remoteMeta.payload) : null
  const remoteTimes = remoteDocs && typeof remoteDocs.docs === 'object' && remoteDocs.docs ? remoteDocs.docs : {}

  const result = { ok: true, pulled: [], pushed: [], skipped: [], failed: [], reads: 1, writes: 0 }
  const metaNext = { docs: { ...meta.docs } }
  let metaDirty = false

  for (const docId of SYNC_ORDER) {
    const localPayload = buildPayload(docId, storage)
    const localSha = localPayload === null ? '' : fingerprint(localPayload)
    const last = meta.docs[docId] || { updatedAt: 0, sha: '' }
    const remoteAt = Number((remoteTimes[docId] || {}).updatedAt) || 0

    if (remoteAt > last.updatedAt) {
      let envelope = null
      try {
        envelope = readEnvelope(await readDoc(docId))
        result.reads += 1
      } catch {
        result.failed.push({ docId, step: 'read' })
        continue
      }
      if (!envelope || envelope.updatedAt <= last.updatedAt) {
        result.skipped.push(docId)
        continue
      }
      const applied = applyPayload(docId, envelope.payload, storage)
      if (!applied) {
        // A payload this build cannot read is left alone: overwriting it with the local copy would delete the other
        // device's newer data, and applying half of it would leave the group in neither shape.
        result.failed.push({ docId, step: 'apply' })
        continue
      }
      metaNext.docs[docId] = { updatedAt: envelope.updatedAt, sha: fingerprint(envelope.payload) }
      metaDirty = true
      result.pulled.push(docId)
      continue
    }

    if (localPayload === null || localPayload === 'null' || localPayload.length > MAX_PAYLOAD_CHARS) {
      result.skipped.push(docId)
      continue
    }
    if (localSha === last.sha) {
      result.skipped.push(docId)
      continue
    }
    const updatedAt = Math.max(now, last.updatedAt + 1)
    try {
      await writeDoc(docId, makeEnvelope(localPayload, updatedAt))
      result.writes += 1
    } catch {
      result.failed.push({ docId, step: 'write' })
      continue
    }
    metaNext.docs[docId] = { updatedAt, sha: localSha }
    metaDirty = true
    result.pushed.push(docId)
  }

  if (metaDirty) {
    const payload = JSON.stringify({ docs: metaNext.docs })
    try {
      await writeDoc(SYNC_DOCS.META, makeEnvelope(payload, now))
      result.writes += 1
      writeLocalMeta(storage, metaNext)
    } catch {
      // The local record stays behind on purpose: the next pass compares against the last copy this device is sure
      // landed, and an index that lies about a write would skip that document forever.
      result.failed.push({ docId: SYNC_DOCS.META, step: 'write' })
    }
  }

  return result
}

function safeJson(text) {
  try { return JSON.parse(text) } catch { return null }
}

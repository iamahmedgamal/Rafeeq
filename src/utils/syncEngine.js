// One sync pass over the phone's documents, cheap enough for the free Firestore tier.
//
// The phone reads one index document (`users/{uid}/sync/meta`) and skips every group whose `updatedAt` has not moved,
// instead of reading every document in SYNC_ORDER on every open - the list's own size, not a number typed here.
// This is the same pass with the same document names, so the two
// builds cannot disagree about which copy is newer (Ahmed, 20 Dec 2026).
//
// Firestore is injected: `readDoc(docId)` and `writeDoc(docId, data)`. Nothing in here opens a connection, so the rules
// below are testable offline and the adapter is the only place that knows about the SDK.

import {
  SYNC_DOCS, SYNC_ORDER, MAX_PAYLOAD_CHARS, buildPayload, applyPayload, makeEnvelope, readEnvelope, readMetaDoc,
  makeMetaEnvelope, mergePayload, fingerprint, snapshotOf, payloadFingerprint,
} from './syncShape.js'

export const LOCAL_META_KEY = 'rfq_sync_meta_v1'
export const LOCAL_OWNER_KEY = 'rfq_sync_owner_uid_v1'

export const isNotFound = error => Boolean(error && (error.code === 'not-found' || error.notFound === true))

// Change detection only, never integrity, and it lives in syncShape so the payload builder can compare one key to its
// last synced value without importing this module. Re-exported because callers and tests import it from here.
export { fingerprint }

function readLocalMeta(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(LOCAL_META_KEY) || '{}')
    const docs = parsed && typeof parsed.docs === 'object' && parsed.docs ? parsed.docs : {}
    const clean = {}
    for (const [docId, entry] of Object.entries(docs)) {
      if (!entry || typeof entry !== 'object') continue
      const keys = {}
      if (entry.keys && typeof entry.keys === 'object') {
        for (const [key, value] of Object.entries(entry.keys)) {
          if (!value || typeof value !== 'object') continue
          keys[key] = { sha: String(value.sha || ''), at: Number(value.at) || 0 }
        }
      }
      clean[docId] = { updatedAt: Number(entry.updatedAt) || 0, sha: String(entry.sha || ''), keys }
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
  let remoteTimes = {}
  try {
    remoteTimes = readMetaDoc(await readDoc(SYNC_DOCS.META)) || {}
  } catch {
    // No index yet, or no permission to read it: the pass still works, it just cannot skip a group by time.
    remoteTimes = {}
  }

  const result = { ok: true, pulled: [], pushed: [], skipped: [], failed: [], reads: 1, writes: 0 }
  const metaNext = { docs: { ...meta.docs } }
  let metaDirty = false

  for (const docId of SYNC_ORDER) {
    const last = meta.docs[docId] || { updatedAt: 0, sha: '', keys: {} }
    // The snapshot of what this device last agreed with the account about, per key: it is what lets a removed key become
    // a tombstone instead of silence, and what stops a tombstone from deleting a value edited after the delete.
    const localPayload = buildPayload(docId, storage, { snapshot: last.keys || null, now })
    const localSha = localPayload === null ? '' : payloadFingerprint(localPayload)
    const remoteAt = Number(remoteTimes[docId]) || 0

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
      const times = {}
      for (const [key, value] of Object.entries(last.keys || {})) times[key] = Number(value?.at) || 0
      const applied = applyPayload(docId, envelope.payload, storage, { times })
      if (!applied) {
        // A payload this build cannot read is left alone: overwriting it with the local copy would delete the other
        // device's newer data, and applying half of it would leave the group in neither shape.
        result.failed.push({ docId, step: 'apply' })
        continue
      }
      metaNext.docs[docId] = {
        updatedAt: envelope.updatedAt,
        sha: payloadFingerprint(envelope.payload),
        keys: snapshotOf(envelope.payload),
      }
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
    // Read-modify-write, always. The payload is one string and the phone writes the same document: uploading ours
    // as-is would delete every key the phone wrote and never told this browser about. A failed read means no write -
    // a write we cannot merge into is the same deletion, just quieter.
    let remotePayload = null
    try {
      const current = readEnvelope(await readDoc(docId))
      result.reads += 1
      remotePayload = current ? current.payload : null
    } catch (error) {
      if (!isNotFound(error)) {
        result.failed.push({ docId, step: 'read-before-write' })
        continue
      }
      remotePayload = null
    }
    const merged = mergePayload(docId, localPayload, remotePayload)
    if (merged.length > MAX_PAYLOAD_CHARS) {
      result.failed.push({ docId, step: 'too-large' })
      continue
    }
    const updatedAt = Math.max(now, last.updatedAt + 1)
    try {
      await writeDoc(docId, makeEnvelope(merged, updatedAt))
      result.writes += 1
    } catch {
      result.failed.push({ docId, step: 'write' })
      continue
    }
    metaNext.docs[docId] = { updatedAt, sha: payloadFingerprint(merged), keys: snapshotOf(merged) }
    metaDirty = true
    result.pushed.push(docId)
  }

  if (metaDirty) {
    const merged = {}
    for (const docId of Object.keys(metaNext.docs)) merged[docId] = metaNext.docs[docId].updatedAt
    try {
      // One write for the whole index, and only when a document moved: the phone writes it the same way.
      await writeDoc(SYNC_DOCS.META, makeMetaEnvelope(merged, now))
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


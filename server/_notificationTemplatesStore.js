// The notification copy the panel owns, in settings/notificationTemplates, read on the paths that send a message.
//
// The code string is the floor: a template the panel never touched, a document that does not exist, a read that
// fails, or a stored row that no longer validates all end the same way, with the copy that is in the repo. A person
// receiving a message never depends on this store being healthy.
import { randomUUID } from 'node:crypto'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, partialUpdateWrite } from './_firebaseAdmin.js'
import { normalizeNotificationTemplates, renderNotification } from '../src/utils/notificationTemplates.js'

export const TEMPLATES_DOC = 'notificationTemplates'
const CACHE_MS = 60_000
let cache = { at: 0, templates: {}, revision: null }

async function firestore() {
  const account = getServiceAccount()
  if (!account) return null
  const root = `projects/${account.project_id}/databases/(default)/documents`
  const token = await getGoogleAccessToken(account, ['https://www.googleapis.com/auth/datastore'])
  return { root, base: 'https://firestore.googleapis.com/v1/' + root, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' } }
}

// The overrides as stored. `fresh` skips the minute of cache, for the screen that is about to write.
export async function readNotificationTemplates({ fresh = false } = {}) {
  if (!fresh && cache.at && Date.now() - cache.at < CACHE_MS) return { available: true, templates: cache.templates, revision: cache.revision }
  const fs = await firestore()
  if (!fs) return { available: false, templates: {}, revision: null }
  try {
    const response = await fetch(`${fs.base}/settings/${TEMPLATES_DOC}`, { headers: fs.headers })
    if (response.status === 404) {
      cache = { at: Date.now(), templates: {}, revision: null }
      return { available: true, templates: {}, revision: null }
    }
    if (!response.ok) return { available: false, templates: {}, revision: null }
    const document = await response.json()
    const value = fromFsDoc(document)
    const normalized = normalizeNotificationTemplates(value?.templates)
    cache = { at: Date.now(), templates: normalized.ok ? normalized.templates : {}, revision: document.updateTime || null }
    return { available: true, templates: cache.templates, revision: cache.revision }
  } catch {
    return { available: false, templates: {}, revision: null }
  }
}

// What the change log says about one save. Pure, so the shape is testable without a database, and the store
// commits it with the templates themselves.
export function notificationTemplateAudit({ actor = '', changedKeys = [], at }) {
  return { action: 'save_notification_templates', detail: TEMPLATES_DOC, by: actor, ts: at, changedKeys: [...changedKeys] }
}

// One write of the whole set, conditional on the revision the screen read, so a second editor is told to look again
// instead of silently losing the first one's change.
//
// The audit entry travels in the same commit (19 Dec 2026): the panel's promise is that every edit is in the change
// log, and a log written after the fact can be lost while the change it describes has already landed.
export async function saveNotificationTemplates(templates, baseRevision = null, { actor = '' } = {}) {
  const fs = await firestore()
  if (!fs) return { ok: false, unavailable: true }
  const current = await readNotificationTemplates({ fresh: true })
  if (!current.available) return { ok: false, unavailable: true }
  if (String(baseRevision || '') !== String(current.revision || '')) return { ok: false, conflict: true }
  const changedKeys = Object.keys(templates || {}).filter(key => JSON.stringify(templates[key]) !== JSON.stringify(current.templates[key]))
  const auditId = randomUUID(), publishedAt = new Date().toISOString()
  const write = partialUpdateWrite(`${fs.root}/settings/${TEMPLATES_DOC}`, {
    schemaVersion: 1, templates, updatedAt: publishedAt
  }, current.revision ? { updateTime: current.revision } : { exists: false })
  const audit = partialUpdateWrite(`${fs.root}/auditLog/${auditId}`, notificationTemplateAudit({ actor, changedKeys, at: publishedAt }), { exists: false })
  audit.update.fields.ts = { timestampValue: publishedAt }
  const response = await fetch(`${fs.base}:commit`, { method: 'POST', headers: fs.headers, body: JSON.stringify({ writes: [write, audit] }) })
  if (!response.ok) return { ok: false, conflict: response.status === 409 || response.status === 412 }
  cache = { at: 0, templates: {}, revision: null }
  const after = await readNotificationTemplates({ fresh: true })
  return { ok: true, revision: after.revision, changedKeys }
}

// What the message says. Never throws and never returns null for a known key.
export async function storedNotification(key, params = {}) {
  const { templates } = await readNotificationTemplates()
  return renderNotification(key, params, templates)
}

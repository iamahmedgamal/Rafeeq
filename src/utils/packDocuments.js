// Published settings documents that travel as packs: appContent and brandReference. The read is the same shape as
// the Firestore one, so the hook that consumes it does not know which transport answered.
//
// It lives in its own module rather than inside publishedConfig.js because publishedConfig pulls React and the
// Firebase client in, and this logic has to be testable on its own. The validators are imported lazily for the same
// reason: a hook that only reads liveControl must not load the whole services catalogue to get here.
import { packClient } from './packClient.js'
import { packDocumentAcceptable } from './packValidation.js'

export const PACK_DOCUMENT_KINDS = Object.freeze(['appContent', 'brandReference', 'cairoBusTariff', 'prayerCard'])

async function acceptFor(kind) {
  if (kind === 'appContent') {
    const { validateContentDocument } = await import('./appContent.js')
    return packDocumentAcceptable(validateContentDocument)
  }
  if (kind === 'brandReference') {
    const { normalizeBrandOverlay } = await import('./brandOverlay.js')
    return packDocumentAcceptable(normalizeBrandOverlay)
  }
  if (kind === 'cairoBusTariff') {
    const { normalizeTransitFares } = await import('./transitFarePublication.js')
    return packDocumentAcceptable(normalizeTransitFares)
  }
  // The prayer card's background is a settings document like the others, so it travels as a pack: an edit in the
  // dashboard reaches a phone on the next manifest check instead of waiting for a Firestore read, and the image the
  // owner uploaded is already inside it, so there is no second request for the picture.
  if (kind === 'prayerCard') {
    const { prayerCardBackgrounds } = await import('./prayerCardBackground.js')
    return packDocumentAcceptable(prayerCardBackgrounds)
  }
  return null
}

// A packed document is revalidated against the manifest on every open, even inside the one-shot window: the whole point
// of the manifest is that a dashboard edit is minutes away, not hours. Only a document no pack carries may use the copy
// on the device for the full window without asking. The check is cheap - the manifest is cached for five minutes, and a
// version that matches is answered from the stored pack with no request at all.
export function storedCopyIsEnough(kind, fresh) {
  return Boolean(fresh) && !PACK_DOCUMENT_KINDS.includes(kind)
}

// Returns { document, publishedAt, source } or null. Null means "no pack answered", and the caller falls back to the
// document read it does today, so a build with no endpoint deployed behaves exactly as before.
export async function readPackDocument(kind, { loader, validator } = {}) {
  if (!PACK_DOCUMENT_KINDS.includes(kind)) return null
  let accept
  if (typeof validator === 'function') accept = packDocumentAcceptable(validator)
  else {
    try { accept = await acceptFor(kind) } catch { return null }
  }
  if (!accept) return null
  const load = loader || ((name, acceptBody) => packClient.load(name, { accept: acceptBody }))
  try {
    const result = await load(kind, accept)
    const value = result && result.value
    if (value && value.document && typeof value.document === 'object') {
      return { document: value.document, publishedAt: value.publishedAt, source: result.source }
    }
  } catch {}
  return null
}

// The shape usePublishedConfig already knows how to apply, so the pack path goes through the same last-good and
// refusal rules as the Firestore path rather than around them.
export const snapshotOf = document => ({ exists: () => true, data: () => document })

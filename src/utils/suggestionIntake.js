import { SUGGESTION_LIMITS, shortHash } from './suggestions.js'

// Only categories allowed for direct-user creates by the currently deployed rule.
export const MANUAL_TARGET_KINDS = Object.freeze(['product', 'route', 'service', 'school', 'app'])
const collapse = value => String(value || '').replace(/\s+/g, ' ').trim()
export function manualSuggestionTarget(kind, label) {
  const clean = collapse(label).slice(0, SUGGESTION_LIMITS.targetLabelMax)
  const key = MANUAL_TARGET_KINDS.includes(kind) ? kind : 'app'
  return { kind: key, id: clean.length >= 2 ? 'manual_' + shortHash(key + '|' + clean.toLowerCase()) : '', label: clean }
}
export function correctionText(description, evidence) {
  const source = collapse(evidence)
  return collapse(description) + (source ? ' — مصدر أو تفاصيل التحقق: ' + source : '')
}
async function bounded(promise, ms, fallback) {
  let timer
  try {
    return await Promise.race([promise, new Promise(resolve => { timer = setTimeout(() => resolve(fallback), ms) })])
  } finally {
    clearTimeout(timer)
  }
}

// Firestore's create-only rules protect review fields. A missing document is
// not readable via an owner-only rule; trying to read it before create falsely
// denied first submissions. On a denial, prove an existing own server row first.
export async function createOnlySuggestion({ create, existingOnServer, timeoutMs = 15_000 }) {
  try {
    return await bounded(Promise.resolve().then(create).then(() => 'sent'), timeoutMs, 'pending')
  } catch (error) {
    if (error?.code !== 'permission-denied' && error?.code !== 'already-exists') return 'failed'
    try {
      const exists = await bounded(Promise.resolve().then(existingOnServer), Math.min(timeoutMs, 5_000), false)
      return exists === true ? 'already' : 'failed'
    } catch { return 'failed' }
  }
}

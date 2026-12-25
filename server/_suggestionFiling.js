// Filing a question the assistant could not answer as a row the reviewer will see.
//
// The write is the one step between a real gap and the queue, and it used to end in `.catch(() => null)`: a refusal
// looked exactly like success, so the row was gone with no log, no counter and no screen (owner, 21 Dec 2026). The
// person's answer is never the place to report a filing problem - it is their answer, not our bookkeeping - so the
// failure is recorded where it can be counted and the response carries on untouched.
//
// Kept out of the request handler so the failure path can be exercised with a patch that throws, instead of being
// asserted from the shape of the source.
export const FILING_FAILURE_REASON = 'suggestion_write_failed'

/**
 * @param {object} o
 * @param {{id: string, doc: object}} o.filed  what missingSuggestion() produced
 * @param {(base: string, path: string, doc: object, headers: object, options: object) => Promise<any>} o.patch
 * @param {(entry: object) => Promise<any>} o.log   the usage log (reason, id, kind, ts)
 * @param {(message: string, id: string, error: string) => void} [o.warn]
 * @returns {Promise<{written: boolean, error?: string}>} never throws
 */
export async function fileMissingSuggestion({ filed, base, fsHeaders, patch, log, warn = () => {}, now = () => new Date().toISOString() }) {
  if (!filed || !filed.id) return { written: false, error: 'no-row' }
  try {
    await patch(base, `suggestions/${encodeURIComponent(filed.id)}`, { ...filed.doc, id: filed.id }, fsHeaders, { mustExist: false, serverTimestamp: ['createdAt'] })
    return { written: true }
  } catch (error) {
    const text = String((error && (error.message || error)) || error).slice(0, 200)
    warn('suggestion filing failed:', filed.id, text)
    // The usage log is the countable place: one entry per refusal, with its own reason, so "how many questions did we
    // lose this week" has an answer. A logging failure must not become a second unhandled rejection.
    await Promise.resolve()
      .then(() => log({
        ok: false,
        fallbackUsed: false,
        reason: FILING_FAILURE_REASON,
        suggestionId: filed.id,
        // missingSuggestion() files the kind under target.kind; a row built by hand may carry missing.kind. Reading
        // only the second left every counted failure with an empty kind, which is the one thing the counter is for.
        missingKind: String((filed.doc && ((filed.doc.missing && filed.doc.missing.kind) || (filed.doc.target && filed.doc.target.kind))) || ''),
        ts: now()
      }))
      .catch(() => {})
    return { written: false, error: text }
  }
}

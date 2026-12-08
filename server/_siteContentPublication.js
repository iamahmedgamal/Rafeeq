import { createContentPublicationHandler } from './_contentPublication.js'
import { validateSiteContentPublication, SITE_FEATURE_IDS, SITE_LIMITS } from '../src/utils/siteContent.js'
// The validator requires provenance on every new publication, including the reviewer's staff address. That
// address is internal: it belongs in the audit row, never in settings/siteContent, which is read by every client.
// So the reviewer is removed from the value that gets published, and only there: reviewedAt stays (a date carries
// no person) and source stays (it points at the authority, not at the reviewer).
const withoutReviewer = (candidate) => {
  if (!candidate || !candidate.features) return candidate
  return {
    ...candidate,
    features: Object.fromEntries(Object.entries(candidate.features).map(([id, row]) => {
      if (!row || typeof row !== 'object') return [id, row]
      const { reviewedBy, ...rest } = row
      return [id, rest]
    }))
  }
}

export const handleSiteContentPublication = createContentPublicationHandler({
  kind: 'siteContent', auditName: 'site_content', validate: validateSiteContentPublication, publicValue: withoutReviewer,
  fields: ['schemaVersion', 'features', 'trainNotes'],
  empty: () => ({ schemaVersion: 1, features: {}, trainNotes: {} }),
  count: value => Object.keys(value.features).length + Object.keys(value.trainNotes).length,
  maxCount: SITE_FEATURE_IDS.length + SITE_LIMITS.trains
})

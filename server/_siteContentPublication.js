import { createContentPublicationHandler } from './_contentPublication.js'
import { validateSiteContentPublication, SITE_FEATURE_IDS, SITE_LIMITS } from '../src/utils/siteContent.js'
export const handleSiteContentPublication = createContentPublicationHandler({
  kind: 'siteContent', auditName: 'site_content', validate: validateSiteContentPublication,
  fields: ['schemaVersion', 'features', 'trainNotes'],
  empty: () => ({ schemaVersion: 1, features: {}, trainNotes: {} }),
  count: value => Object.keys(value.features).length + Object.keys(value.trainNotes).length,
  maxCount: SITE_FEATURE_IDS.length + SITE_LIMITS.trains
})

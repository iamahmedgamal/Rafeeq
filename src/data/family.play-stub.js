// The Play build and the landing build must not ship the family health data: the Play health sentinel rejects the
// build if a vaccine name reaches any asset, and the landing page has no family screens at all. vite.config.js
// aliases src/data/family.js to this file in those two builds, so the importers stay exactly as they are and none of
// the strings enter the bundle. The web and dashboard builds keep the real file.
export const FAMILY_VACCINES = []
export const LEGACY_VACCINE_RECORDS = {}
export const WHO_GROWTH = []
export const PARENTING_QA = []
export const PARENTING_TIPS = []
export const FIRST_AID_GUIDES = []

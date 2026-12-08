import { embassyCityId } from './appContent.js'
// Only existing diplomatic identities. Coordinates and verification flags are never editable here.
export function embassyDetailsFor(items, cityEn) { return (items || []).find(row => row.kind === 'embassyDetails' && row.cityId === embassyCityId(cityEn)) || null }

// An address override cannot validate the original fixed coordinates. Phone/hours-only edits leave the existing map policy unchanged.
export function embassyMapAllowed(check,override){return !check?.hideMap&&!override?.patch?.address}

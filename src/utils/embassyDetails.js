import { embassyCityId } from './appContent.js'
// Only existing diplomatic identities. Coordinates and verification flags are never editable here.
export function embassyDetailsFor(items, cityEn) { return (items || []).find(row => row.kind === 'embassyDetails' && row.cityId === embassyCityId(cityEn)) || null }

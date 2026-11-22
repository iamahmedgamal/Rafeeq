import { createContentPublicationHandler } from './_contentPublication.js'
import { validateAppContentPublication, embassyCityId } from '../src/utils/appContent.js'
import { VARIANTS } from '../src/data/variants.js'
import { EMBASSIES } from '../src/data/abroad.js'
import { VISA_GUIDES } from '../src/data/visaGuides.js'

import { FAMILY_VACCINES } from '../src/data/family.js'

const variants = new Set(Object.entries(VARIANTS).flatMap(([service, rows]) => rows.filter(row => !row.goto).map(row => JSON.stringify([service, row.id]))))
const embassies = new Set(EMBASSIES.map(row => embassyCityId(row.cityEn)))
const visas = new Set(VISA_GUIDES.flatMap(guide => guide.types.map(type => JSON.stringify([guide.id, type.id]))))
const vaccines = new Set(FAMILY_VACCINES.flatMap(stage => [...stage.mandatory, ...stage.optional]).map(row => row.id))
export function validateEditableAppContent(input) {
  const value = validateAppContentPublication(input)
  if (!value || value.items.some(item => ['variants','variantLogistics'].includes(item.kind) ? !variants.has(JSON.stringify([item.serviceId, item.variantId])) : ['embassyNote','embassyDetails'].includes(item.kind) ? !embassies.has(item.cityId) : item.kind === 'visaNote' ? !visas.has(JSON.stringify([item.countryId, item.typeId])) : item.kind === 'familyVaccines' ? !vaccines.has(item.itemId) : true)) return null
  return value
}
export const handleAppContentPublication = createContentPublicationHandler({ kind: 'appContent', auditName: 'app_content', validate: validateEditableAppContent, fields: ['schemaVersion', 'items'], empty: () => ({ schemaVersion: 1, items: [] }), count: value => value.items.length })

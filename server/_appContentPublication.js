import {EDITABLE_PLACES} from '../src/data/places.js'
import { createContentPublicationHandler } from './_contentPublication.js'
import { validateAppContentPublication, embassyCityId } from '../src/utils/appContent.js'
import { VARIANTS } from '../src/data/variants.js'
import { EMBASSIES, CONSULAR_SERVICES_GUIDE } from '../src/data/abroad.js'
import { visaPreparation, visaRowId } from '../src/utils/visaPreparation.js'
import { VISA_GUIDES } from '../src/data/visaGuides.js'

import { SCHOOL_FLOWS } from '../src/data/schoolFlows.js'
import { EDUCATION_GUIDE } from '../src/data/schools.js'
import { FAMILY_VACCINES } from '../src/data/family.js'

const places=new Set(EDITABLE_PLACES.map(row=>row.id))
const schoolFlows=new Set(SCHOOL_FLOWS.map(row=>row.id)),schoolGuides=new Set(EDUCATION_GUIDE.map(row=>row.id))
const variants = new Set(Object.entries(VARIANTS).flatMap(([service, rows]) => rows.filter(row => !row.goto).map(row => JSON.stringify([service, row.id]))))
const embassies = new Set(EMBASSIES.map(row => embassyCityId(row.cityEn)))
const visas = new Set(VISA_GUIDES.flatMap(guide => guide.types.map(type => JSON.stringify([guide.id, type.id]))))
const visaRows = new Set(VISA_GUIDES.flatMap(g => g.types.flatMap(t => { const p = visaPreparation(g.id, t); return [...p.documents, ...p.guidance].map(row => JSON.stringify([g.id, t.id, visaRowId(row)])) })))
const consular = new Set(CONSULAR_SERVICES_GUIDE.map(row => row.id))
const countries = new Map(VISA_GUIDES.map(g=>[g.id,g]))
const centers = new Map(VISA_GUIDES.flatMap(g=>[...(g.medicalCenters||[]),...(g.visaCenters||[])].map(row=>[JSON.stringify([g.id,row.id]),row])))
const contacts = new Set(VISA_GUIDES.flatMap(g=>g.types.filter(t=>t.contact).map(t=>JSON.stringify([g.id,t.id]))))
const vaccines = new Set(FAMILY_VACCINES.flatMap(stage => [...stage.mandatory, ...stage.optional]).map(row => row.id))
export function validateEditableAppContent(input) {
  const value = validateAppContentPublication(input)
  if (!value || value.items.some(item => ['variants','variantLogistics'].includes(item.kind) ? !variants.has(JSON.stringify([item.serviceId, item.variantId])) : ['embassyNote','embassyDetails'].includes(item.kind) ? !embassies.has(item.cityId) : ['visaNote','visaProcedure','visaEligibility','visaPractical'].includes(item.kind) ? !visas.has(JSON.stringify([item.countryId, item.typeId])) : item.kind === 'travelOverview' ? (!countries.has(item.countryId) || ('visaCentersNote' in item.patch && !countries.get(item.countryId).visaCentersNote)) : item.kind === 'travelCenter' ? !centers.has(JSON.stringify([item.countryId,item.centerId])) : item.kind === 'visaContact' ? !contacts.has(JSON.stringify([item.countryId,item.typeId])) : item.kind === 'visaDocument' ? !visaRows.has(JSON.stringify([item.countryId, item.typeId, item.rowId])) : item.kind === 'consularGuide' ? !consular.has(item.itemId) : item.kind === 'placeDetails' ? !places.has(item.itemId) : item.kind === 'schoolFlow' ? !schoolFlows.has(item.itemId) : item.kind === 'schoolGuide' ? !schoolGuides.has(item.itemId) : item.kind === 'familyVaccines' ? !vaccines.has(item.itemId) : true)) return null
  return value
}
export const handleAppContentPublication = createContentPublicationHandler({ kind: 'appContent', auditName: 'app_content', validate: validateEditableAppContent, fields: ['schemaVersion', 'items'], empty: () => ({ schemaVersion: 1, items: [] }), count: value => value.items.length })

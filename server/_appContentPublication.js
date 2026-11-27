import {schoolDocumentId} from '../src/utils/schoolContent.js'
import { BUILTIN, EMERGENCY } from '../src/data/services.js'
import {EDITABLE_PLACES} from '../src/data/places.js'
import { createContentPublicationHandler } from './_contentPublication.js'
import { validateAppContentPublication, embassyCityId, emergencyRowId, schoolPortalRowId, abroadServiceRowId, metroSubscriptionRowId, metroStationRowId } from '../src/utils/appContent.js'
import { VARIANTS } from '../src/data/variants.js'
import { EMBASSIES, CONSULAR_SERVICES_GUIDE, ABROAD_SERVICES } from '../src/data/abroad.js'
import { METRO_SUBSCRIPTIONS, METRO_LINES, METRO_STATIONS } from '../src/data/transit.js'
import { visaPreparation, visaRowId } from '../src/utils/visaPreparation.js'
import { VISA_GUIDES } from '../src/data/visaGuides.js'

import { SCHOOL_FLOWS } from '../src/data/schoolFlows.js'
import { EDUCATION_GUIDE, SCHOOL_PORTALS } from '../src/data/schools.js'
import { FAMILY_VACCINES } from '../src/data/family.js'

const services=new Set(BUILTIN.map(row=>row.id))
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
// Official-list rows: ids are derived from built-in content. Duplicate derived ids are dropped from the allowed set, so they are rejected instead of ambiguous.
const uniqueMap = pairs => { const seen = new Map(), dup = new Set(); for (const [id, row] of pairs) { if (seen.has(id)) dup.add(id); else seen.set(id, row) } for (const id of dup) seen.delete(id); return seen }
const emergencyRows = uniqueMap(EMERGENCY.map(row => [emergencyRowId(row[1]), row]))
const portalRows = uniqueMap(SCHOOL_PORTALS.map(row => [schoolPortalRowId(row.url), row]))
const abroadRows = uniqueMap(ABROAD_SERVICES.map(row => [abroadServiceRowId(row.url), row]))
const metroRows = uniqueMap(METRO_SUBSCRIPTIONS.flatMap(group => group.items.map(row => [metroSubscriptionRowId(group.group, row.label), row])))
const metroLineIds = new Set(Object.keys(METRO_LINES))
const metroStationIds = new Set(METRO_STATIONS.map(row => metroStationRowId(row.name)))
const hostOf = url => { try { return new URL(url).hostname.toLowerCase() } catch { return '' } }
const officialHost = host => host === 'gov.eg' || host.endsWith('.gov.eg')
const digitRuns = text => String(text).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).match(/\d{3,}/g) || []
// A replacement link must be a Egyptian government host, or (abroad services only) an official consulate domain, or the same host the built-in row already uses.
const linkAllowed = (kind, url, row) => { const host = hostOf(url); return officialHost(host) || host === hostOf(row.url) || (kind === 'abroadService' && (host === 'egyptconsulates.org' || host.endsWith('.egyptconsulates.org'))) }
const officialListsOk = items => items.every(item => {
  if (item.kind === 'emergencyNumbers') { const row = emergencyRows.get(item.itemId); return !!row && Object.values(item.patch).every(text => digitRuns(text).every(run => run === String(row[1]))) }
  if (item.kind === 'schoolPortal') { const row = portalRows.get(item.itemId); return !!row && (!item.patch.url || linkAllowed('schoolPortal', item.patch.url, row)) }
  if (item.kind === 'abroadService') { const row = abroadRows.get(item.itemId); return !!row && (!item.patch.url || linkAllowed('abroadService', item.patch.url, row)) }
  if (item.kind === 'metroSubscription') return metroRows.has(item.itemId)
  if (item.kind === 'metroLine') return metroLineIds.has(item.itemId)
  if (item.kind === 'metroStation') return metroStationIds.has(item.itemId)
  return true
})
const vaccines = new Set(FAMILY_VACCINES.flatMap(stage => [...stage.mandatory, ...stage.optional]).map(row => row.id))
export function validateEditableAppContent(input) {
  const value = validateAppContentPublication(input)
  if(value){const labels=new Map();for(const item of value.items.filter(x=>x.kind==='visaCreate')){const base=VISA_GUIDES.find(g=>g.id===item.countryId);if(base&&(base.country!==item.patch.country||base.countryEn!==item.patch.countryEn||base.types.some(t=>t.id===item.typeId)))return null;if(!base&&!/^custom-[a-z0-9][a-z0-9-]{0,39}$/.test(item.countryId))return null;const label=JSON.stringify([item.patch.country,item.patch.countryEn,item.patch.intro]);if(labels.has(item.countryId)&&labels.get(item.countryId)!==label)return null;labels.set(item.countryId,label)}}
  if (value && !officialListsOk(value.items)) return null
  if (!value || value.items.some(item => item.kind==='placeServices' ? (!places.has(item.itemId)||item.patch.serviceIds.some(id=>!services.has(id))) : item.kind==='placeCreate' ? !services.has(item.patch.serviceId) : item.kind==='schoolDocumentCreate' ? (!schoolFlows.has(item.itemId)||(item.patch.serviceId&&!services.has(item.patch.serviceId))) : item.kind==='schoolDocument' ? (!SCHOOL_FLOWS.some(flow=>flow.id===item.itemId&&flow.docs.some((row,index)=>schoolDocumentId(row,index)===item.rowId))||(item.patch.serviceId&&!services.has(item.patch.serviceId))) : item.kind==='visaCreate' ? false : item.kind==='variantCreate' ? (!services.has(item.serviceId) || (VARIANTS[item.serviceId]||[]).some(v=>v.id===item.variantId)) : ['variants','variantLogistics'].includes(item.kind) ? (!variants.has(JSON.stringify([item.serviceId, item.variantId])) && !(item.kind==='variantLogistics'&&value.items.some(row=>row.kind==='variantCreate'&&row.serviceId===item.serviceId&&row.variantId===item.variantId))) : ['embassyNote','embassyDetails'].includes(item.kind) ? !embassies.has(item.cityId) : ['visaNote','visaProcedure','visaEligibility','visaPractical'].includes(item.kind) ? !visas.has(JSON.stringify([item.countryId, item.typeId])) : item.kind === 'travelOverview' ? (!countries.has(item.countryId) || ('visaCentersNote' in item.patch && !countries.get(item.countryId).visaCentersNote)) : item.kind === 'travelCenter' ? !centers.has(JSON.stringify([item.countryId,item.centerId])) : item.kind === 'visaContact' ? !contacts.has(JSON.stringify([item.countryId,item.typeId])) : item.kind === 'visaDocument' ? !visaRows.has(JSON.stringify([item.countryId, item.typeId, item.rowId])) : item.kind === 'consularGuide' ? !consular.has(item.itemId) : item.kind === 'placeDetails' ? !places.has(item.itemId) : item.kind === 'schoolFlow' ? !schoolFlows.has(item.itemId) : item.kind === 'schoolGuide' ? !schoolGuides.has(item.itemId) : ['emergencyNumbers','schoolPortal','abroadService','metroSubscription'].includes(item.kind) ? false : item.kind === 'metroLine' ? !metroLineIds.has(item.itemId) : item.kind === 'metroStation' ? !metroStationIds.has(item.itemId) : item.kind === 'familyVaccines' ? !vaccines.has(item.itemId) : true)) return null
  return value
}
export const handleAppContentPublication = createContentPublicationHandler({ kind: 'appContent', auditName: 'app_content', validate: validateEditableAppContent, fields: ['schemaVersion', 'items'], empty: () => ({ schemaVersion: 1, items: [] }), count: value => value.items.length })

import { BUILTIN } from '../data/services.js'
import { PLACES_BY_SERVICE } from '../data/places.js'
import { SCHOOLS } from '../data/schools.js'
import { normalizePlace, validatePlaceRecord } from './placesSchema.js'
import { catalogEvidence } from './catalogEvidence.js'
import { OFFICIAL_OPERATORS } from './officialSources.js'

export const VERIFIED_PORTAL_SOURCES = [
  { domain: 'digital.gov.eg', label: 'بوابة مصر الرقمية', category: 'gov_services', url: 'https://digital.gov.eg' },
  { domain: 'nat.gov.eg', label: 'الهيئة القومية للأنفاق', category: 'metro_lrt_monorail', url: 'https://www.nat.gov.eg' },
  { domain: 'cairometro.gov.eg', label: 'مترو القاهرة', category: 'metro', url: 'https://cairometro.gov.eg' },
  { domain: 'enr.gov.eg', label: 'سكك حديد مصر', category: 'trains', url: 'https://obs.enr.gov.eg' },
  // Bus operators come from the one official-source list the fare editor also reads, so the portal list and the
  // fare gate can never drift apart.
  ...OFFICIAL_OPERATORS.map(operator => ({ domain: operator.domain, label: operator.label, category: 'intercity_bus', kind: 'operator', url: 'https://' + operator.domain })),
  { domain: 'egyptschools.info', label: 'دليل المدارس المصرية', category: 'schools', url: 'https://egyptschools.info' },
  { domain: 'moi.gov.eg', label: 'وزارة الداخلية المصرية', category: 'civil_passports_traffic', url: 'https://moi.gov.eg' },
  { domain: 'moj.gov.eg', label: 'وزارة العدل والشهر العقاري', category: 'notary', url: 'https://www.moj.gov.eg' },
  { domain: 'mohp.gov.eg', label: 'وزارة الصحة والسكان', category: 'health_vaccines', url: 'https://www.mohp.gov.eg' },
  { domain: 'eehc.gov.eg', label: 'الشركة القابضة لكهرباء مصر', category: 'electricity_tariffs', url: 'http://www.eehc.gov.eg' },
  { domain: 'cbe.org.eg', label: 'البنك المركزي المصري', category: 'currency_banking', url: 'https://www.cbe.org.eg' }
]

export {AUTOMATION_JOBS} from './automationJobs.js'
import {AUTOMATION_JOBS} from './automationJobs.js'

export function runDeterministicWatchdog() {
  const servicesCount = Array.isArray(BUILTIN) ? BUILTIN.length : 0
  const servicesMissingLinks = (BUILTIN || []).filter(s => !s.link || !/^https?:\/\//i.test(s.link)).map(s => s.id)

  let totalPlaces = 0
  let invalidPlaces = 0
  let stalePlaces = 0
  for (const [cat, list] of Object.entries(PLACES_BY_SERVICE || {})) {
    for (const raw of list || []) {
      totalPlaces++
      const norm = normalizePlace(raw, { category: cat })
      const v = validatePlaceRecord(norm)
      if (!v.valid) invalidPlaces++
      if (catalogEvidence(raw).state !== 'recorded') stalePlaces++
    }
  }

  const schoolsCount = Array.isArray(SCHOOLS) ? SCHOOLS.length : 0
  return {
    jobId:'data_watchdog',status:'local_fallback',executedAt:new Date().toISOString(),durationMs:0,processedCount:servicesCount+totalPlaces+schoolsCount,
    jobsCount: AUTOMATION_JOBS.length,
    portalsMonitored: VERIFIED_PORTAL_SOURCES.length,
    summary: {
      servicesCount,
      servicesMissingLinks: servicesMissingLinks.length,
      totalPlaces,
      invalidPlaces,
      stalePlaces,
      schoolsCount,
      note:'فحص بنية محلي فقط، مش تحقق من الأسعار أو التوفر أو صلاحية الروابط على الشبكة.'
    }
  }
}

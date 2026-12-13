import { INDEPENDENCE_TEXT_AR, INDEPENDENCE_TEXT_EN, INDEPENDENCE_SHORT_AR, INDEPENDENCE_SHORT_EN, INDEPENDENCE_CHECK_AR, INDEPENDENCE_CHECK_EN } from './independenceText'
import { NILE_BUS } from '../data/nileBus'
import { HOLIDAYS_2026_REST, HOLIDAYS_2027, HOLIDAYS_LEFT_OUT } from '../data/egyptHolidays'
import { holidaysFromHijriRows, stillUnknownLeftOut } from './occasions'
import { egyptStartRows } from './hijriEgypt'
import { VACCINE_EVIDENCE, OPTIONAL_VACCINE_EVIDENCE_KEYS, VACCINE_EVIDENCE_CHECKED_AT } from '../data/vaccineEvidence'
import { mergeIndependenceOverrides, mergeNileBusOverrides, mergeHolidayOverrides, mergeVaccineEvidenceOverrides, mergeOfficialSourceOverrides, mergeSocialLinkOverrides, normalizeAppContent } from './appContent'
import { usePublishedConfig } from './publishedConfig'
import { OFFICIAL_SOURCE_DEFAULTS, SOCIAL_PROFILE_DEFAULTS } from '../data/publishedAreaDefaults'

const useItems = () => usePublishedConfig('appContent', normalizeAppContent)?.items
export function usePublishedIndependence() {
  return mergeIndependenceOverrides({ textAr: INDEPENDENCE_TEXT_AR, textEn: INDEPENDENCE_TEXT_EN, shortAr: INDEPENDENCE_SHORT_AR, shortEn: INDEPENDENCE_SHORT_EN, checkAr: INDEPENDENCE_CHECK_AR, checkEn: INDEPENDENCE_CHECK_EN }, useItems())
}
export function usePublishedSources() { return mergeOfficialSourceOverrides(OFFICIAL_SOURCE_DEFAULTS, useItems()) }
export function usePublishedProfiles() { return mergeSocialLinkOverrides(SOCIAL_PROFILE_DEFAULTS, useItems()) }
export function usePublishedNileBus() { return mergeNileBusOverrides(NILE_BUS, useItems()) }
// The Islamic days off are built from the announced months, never typed in and never calculated: the month row
// that fixes 1 Shawwal is the same row the app dates the day from, so the card and the date cannot disagree, and a
// year whose month is not announced yet produces nothing at all (and stays in «لسه ما اتعلنش»).
export function usePublishedHolidays() {
  const rows = egyptStartRows()
  const announced = holidaysFromHijriRows(rows)
  return {
    holidays: mergeHolidayOverrides([...HOLIDAYS_2026_REST, ...HOLIDAYS_2027, ...announced], useItems()),
    holidaysLeftOut: stillUnknownLeftOut(HOLIDAYS_LEFT_OUT, rows).map(row => row.label)
  }
}
export function usePublishedVaccineEvidence() { return {vaccineEvidence:mergeVaccineEvidenceOverrides(VACCINE_EVIDENCE,useItems()),vaccineKeys:OPTIONAL_VACCINE_EVIDENCE_KEYS,vaccineCheckedAt:VACCINE_EVIDENCE_CHECKED_AT} }

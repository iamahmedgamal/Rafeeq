// The data watchdog reads what the build already worked out. The audit itself runs in scripts/audit-data.mjs, on the
// static files, before a deploy exists; nothing here normalises a place or compares two of them, so a request costs
// one object read. This module is loaded lazily by api/automation.js, so the other automation jobs never pay for it.
import { DATA_AUDIT_REPORT } from '../src/data/dataAuditReport.generated.js'
import { getPlaceFreshness } from '../src/utils/placesSchema.js'

// Freshness is the one number that cannot be frozen at build time: a service crosses the 180-day line on its own
// clock. The report carries the dates that exist, so the count is worked out here over that short list.
export function summarizeServiceFreshness(services, now = new Date()) {
  const states = services.map(service => getPlaceFreshness({ verifiedAt: service.verifiedAt }, now).status)
  return { staleServicesCount: states.filter(state => state === 'stale').length, unverifiedServicesCount: states.filter(state => state === 'unverified').length }
}

export function runDataWatchdog(jobId = 'data_watchdog', now = new Date()) {
  const started = Date.now()
  const data = DATA_AUDIT_REPORT
  const freshness = summarizeServiceFreshness(data.services.dated, now)
  const failed = data.errors.count > 0
  return {
    jobId,
    status: failed ? 'warning' : 'success',
    // Where the numbers come from. A report that says «build» was produced by the same commit that shipped the data,
    // which is the whole point of moving the audit off the request path.
    source: 'build',
    durationMs: Math.max(1, Date.now() - started),
    processedCount: data.totals.places + data.totals.services,
    summary: {
      totalPlacesAudited: data.totals.places,
      totalServicesAudited: data.totals.services,
      invalidCoordinatesCount: data.places.invalidCoordinates.count,
      duplicatePlacesCount: data.places.duplicateCandidates.count,
      copiedPlaceRowsCount: data.places.copiedRows.count,
      staleServicesCount: freshness.staleServicesCount,
      unverifiedServicesCount: freshness.unverifiedServicesCount + data.services.undatedCount,
      verifiedSourcesCount: data.totals.verifiedSources,
      buildErrorsCount: data.errors.count,
      note: 'التدقيق اتعمل وقت البناء على ملفات الداتا الثابتة (مش على السيرفر)، والتقرير بيوصف نفس النسخة اللي اتنشرت.'
    },
    duplicates: data.places.duplicateCandidates.sample,
    errors: data.errors.sample,
    dataFingerprint: data.dataFingerprint,
    executedAt: new Date().toISOString()
  }
}

// The two catalog numbers system_health prints, without loading the catalogs to count them.
export function catalogCounts() {
  return { places: DATA_AUDIT_REPORT.totals.places, services: DATA_AUDIT_REPORT.totals.services, verifiedSources: DATA_AUDIT_REPORT.totals.verifiedSources }
}

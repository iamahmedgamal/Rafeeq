// Data audit at build time, not inside the API request.
//
// /api/automation used to run this audit on every call: it normalised 1,104 places and compared every place with
// every other place (O(n²), about 2.5 s of CPU) against a 10 ms free-plan budget, so the endpoint answered 503 with
// Cloudflare error 1102. The data is static and ships from this repo, so the audit belongs to the build. This script
// reads the same files, writes src/data/dataAuditReport.generated.js, and exits non-zero when a record is broken,
// which stops the build. The request then reads the report instead of recomputing it: no CPU on the server.
//
// Errors (stop the build):
//   - a place without a usable name
//   - a place without coordinates, or coordinates outside Egypt
//   - the same place id twice inside one service category
//   - two rows in one category with the same name within 200 m (a copy of a row, not a second branch)
// Warnings (reported, never fatal):
//   - duplicate candidates: the same name, one name inside the other, or the same first word within 120 m. Two
//     branches of one office chain share a name without being a mistake, so a person decides, not the build.
//   - a service without an http(s) link, or without a verification date.
//   - a fee row that shows a price without the http(s) source that states it. A card that prints a number has
//     to name the page the number comes from; a row whose source went missing reads as an official price
//     with nothing behind it.
//
// Usage: node scripts/audit-data.mjs          rewrite the report, then exit 1 if the data has an error
//        node scripts/audit-data.mjs --check  write nothing, fail when the committed report is out of date
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { BUILTIN } from '../src/data/services.js'
import { detectDuplicatePlaces, normalizePlace, normalizePlaceName } from '../src/utils/placesSchema.js'
import { VERIFIED_SOURCES } from '../api/radar.js'

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const REPORT_PATH = path.join(repo, 'src/data/dataAuditReport.generated.js')
const SAMPLE = 10
// The box the app draws on: every pin has to fall inside Egypt, the same box the watchdog already used.
const EGYPT = { latMin: 21.5, latMax: 32.0, lngMin: 24.5, lngMax: 37.0 }
const SAME_ROW_KM = 0.2

const report = (value) => JSON.stringify(value, null, 2)

function collectPlaces() {
  return Object.entries(PLACES_BY_SERVICE).flatMap(([category, rows]) =>
    (rows || []).map(row => normalizePlace(row, { category }))
  )
}

function auditPlaces(places) {
  const errors = []
  const invalidCoordinates = []
  const seenIds = new Map()

  for (const place of places) {
    if (!place.name) errors.push({ kind: 'missing_name', id: place.id, category: place.category })
    const outside =
      place.latitude === null || place.longitude === null ||
      place.latitude < EGYPT.latMin || place.latitude > EGYPT.latMax ||
      place.longitude < EGYPT.lngMin || place.longitude > EGYPT.lngMax
    if (outside) {
      invalidCoordinates.push({ id: place.id, category: place.category, name: place.name, latitude: place.latitude, longitude: place.longitude })
      errors.push({ kind: 'invalid_coordinates', id: place.id, category: place.category })
    }
    const key = `${place.category}\u0000${place.id}`
    seenIds.set(key, (seenIds.get(key) || 0) + 1)
  }

  const repeatedIds = [...seenIds].filter(([, count]) => count > 1)
  for (const [key, count] of repeatedIds) {
    const [category, id] = key.split('\u0000')
    errors.push({ kind: 'duplicate_id', id, category, count })
  }

  // A place that serves two services is one row in two categories, so the same pair comes back once per
  // category: office-1620 and office-1632 sit in `driving` and `driving-renew`, and the report counted one
  // duplicate pair as two. The reader sees one pair, so the report carries one.
  const seenPairs = new Set()
  const candidates = detectDuplicatePlaces(places).filter(pair => {
    const key = [pair.primaryId, pair.duplicateId].sort().join('\u0000')
    if (seenPairs.has(key)) return false
    seenPairs.add(key)
    return true
  })
  const byId = new Map(places.map(place => [`${place.category}\u0000${place.id}`, place]))
  const copiedRows = []
  for (const pair of candidates) {
    const first = byId.get(`${pair.primaryId}`) || places.find(place => place.id === pair.primaryId)
    const second = places.find(place => place.id === pair.duplicateId)
    if (!first || !second) continue
    const sameName = normalizePlaceName(first.name) === normalizePlaceName(second.name)
    if (sameName && pair.distanceKm !== null && pair.distanceKm <= SAME_ROW_KM) {
      copiedRows.push({ ...pair, category: first.category })
      errors.push({ kind: 'duplicate_row', primaryId: pair.primaryId, duplicateId: pair.duplicateId, category: first.category })
    }
  }

  return { errors, invalidCoordinates, candidates, copiedRows }
}

function auditServices(services) {
  const missingLinks = []
  const feesWithoutSource = []
  const dated = []
  for (const service of services) {
    if (!service.link || !/^https?:\/\//i.test(service.link)) missingLinks.push({ id: service.id, name: service.name })
    for (const fee of service.fees || []) {
      if (!fee || !fee.price) continue
      if (!fee.source || !/^https?:\/\//i.test(fee.source)) {
        feesWithoutSource.push({ id: service.id, name: service.name, price: String(fee.price) })
      }
    }
    // The catalogue records the day the source was read as checkedAt; nothing ever wrote verifiedAt, so the audit
    // counted all 103 services as undated while every one of them carried a date the app already shows.
    const readAt = service.verifiedAt || service.checkedAt
    if (readAt) dated.push({ id: service.id, verifiedAt: readAt })
  }
  return { missingLinks, feesWithoutSource, dated, undatedCount: services.length - dated.length }
}

function buildReport() {
  const places = collectPlaces()
  const placeAudit = auditPlaces(places)
  const serviceAudit = auditServices(BUILTIN || [])
  const errors = [...placeAudit.errors]
  const warnings = [
    ...placeAudit.candidates.map(pair => ({ kind: 'duplicate_candidate', ...pair })),
    ...serviceAudit.missingLinks.map(row => ({ kind: 'service_missing_link', ...row })),
    ...serviceAudit.feesWithoutSource.map(row => ({ kind: 'fee_without_source_link', ...row })),
    ...(serviceAudit.undatedCount ? [{ kind: 'services_without_verification_date', count: serviceAudit.undatedCount }] : [])
  ]

  // A warning that is allowed to grow is a warning nobody reads. `services_without_verification_date` is one row today
  // - family-record, whose reading day was removed on 20 December 2026 because it had no field list to go with it - and
  // one is the ceiling: a second undated service is a regression, not a known state (Ahmed, 20 Dec 2026).
  const CEILINGS = { services_without_verification_date: 1 }
  for (const warning of warnings) {
    const ceiling = CEILINGS[warning.kind]
    if (ceiling === undefined) continue
    if (warning.count > ceiling) {
      console.error(`audit: ${warning.kind} is ${warning.count}, above its recorded ceiling of ${ceiling}`)
      process.exitCode = 1
    }
  }

  return {
    version: 1,
    // The report is a function of these two files. The fingerprint is how a reader checks that the numbers belong
    // to the data in front of them, and how the --check run spots a report left behind by an earlier edit.
    dataFingerprint: `sha256:${createHash('sha256').update(JSON.stringify({ places: PLACES_BY_SERVICE, services: BUILTIN })).digest('hex')}`,
    totals: {
      places: places.length,
      placeCategories: Object.keys(PLACES_BY_SERVICE).length,
      services: (BUILTIN || []).length,
      verifiedSources: VERIFIED_SOURCES.length
    },
    errors: { count: errors.length, sample: errors.slice(0, SAMPLE) },
    warnings: { count: warnings.length, sample: warnings.slice(0, SAMPLE) },
    places: {
      invalidCoordinates: { count: placeAudit.invalidCoordinates.length, sample: placeAudit.invalidCoordinates.slice(0, SAMPLE) },
      duplicateCandidates: { count: placeAudit.candidates.length, sample: placeAudit.candidates.slice(0, SAMPLE) },
      copiedRows: { count: placeAudit.copiedRows.length, sample: placeAudit.copiedRows.slice(0, SAMPLE) }
    },
    services: {
      missingLinks: { count: serviceAudit.missingLinks.length, sample: serviceAudit.missingLinks.slice(0, SAMPLE) },
      feesWithoutSource: { count: serviceAudit.feesWithoutSource.length, sample: serviceAudit.feesWithoutSource.slice(0, SAMPLE) },
      undatedCount: serviceAudit.undatedCount,
      dated: serviceAudit.dated
    }
  }
}

function renderModule(data) {
  return [
    '// GENERATED by scripts/audit-data.mjs from src/data/places.js and src/data/services.js.',
    '// Do not edit by hand. Run `npm run audit:data` after changing either file; `npm run build` runs it too.',
    `export const DATA_AUDIT_REPORT = ${report(data)}`,
    ''
  ].join('\n')
}

const checkOnly = process.argv.includes('--check')
const data = buildReport()
const rendered = renderModule(data)
const errors = data.errors.count
const warnings = data.warnings.count
const headline = `${data.totals.places} places · ${data.totals.services} services · ${errors} errors · ${warnings} warnings · ${data.dataFingerprint.slice(7, 19)}`

if (checkOnly) {
  const committed = (() => {
    try { return readFileSync(REPORT_PATH, 'utf8') } catch { return '' }
  })()
  if (committed !== rendered) {
    console.error('src/data/dataAuditReport.generated.js is out of date with the data. Run: npm run audit:data')
    console.error(`  ${headline}`)
    process.exit(1)
  }
  console.log(`data audit report matches the data (${headline})`)
} else {
  writeFileSync(REPORT_PATH, rendered)
  console.log(`data audit report written (${headline})`)
}

if (errors) {
  console.error(`data audit found ${errors} error(s); the build stops here.`)
  for (const row of data.errors.sample) console.error(`  ${row.kind} ${row.id || row.primaryId || ''} ${row.category || ''}`.trim())
  if (errors > data.errors.sample.length) console.error(`  ... ${errors - data.errors.sample.length} more in src/data/dataAuditReport.generated.js`)
  process.exit(1)
}

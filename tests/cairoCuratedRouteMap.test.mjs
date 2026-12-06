import test from 'node:test'
import assert from 'node:assert/strict'
import { CAIRO_CTA_ROUTES } from '../src/data/cairoCtaRoutes.js'
import { CTA_PRINTED_ROUTES } from '../src/data/ctaPrintedRoutes.js'
import {
  CAIRO_CURATED_ROUTE_MAP,
  CAIRO_CURATED_ROUTE_MAP_STATS,
  cairoCuratedRowForRead,
  cairoReadRowForCurated,
} from '../src/data/cairoCuratedRouteMap.js'

const norm = (s) => String(s || '')
  .replace(/\u0640/g, '').replace(/[\u064B-\u0652]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[\u2013\u2014]/g, '-').replace(/\s*-\s*/g, '-')
  .replace(/[()\."]/g, ' ').replace(/\s+/g, '').trim()
const digits = (no) => String(no || '').replace(/[^\d]/g, '')
const readById = new Map(CTA_PRINTED_ROUTES.map((row) => [row.id, row]))

// Frozen on purpose: these ids are what the picker and anything else reference, so a change here is a
// breaking change and not a tidy-up.
const CURATED_IDS = ["cta_59","cta_73","cta_118","cta_122","cta_166","cta_170","cta_200","cta_215","cta_321","cta_323","cta_351","cta_353","cta_401","cta_411","cta_568","cta_828","cta_910","cta_930","cta_1003","cta_1004","cta_1005","cta_1006","cta_1007","cta_1013","cta_1020","cta_1023","cta_1025","cta_1029","cta_1030","cta_1032","cta_1034","cta_1036","cta_1047","cta_1050","cta_1053","cta_1054","cta_1056","cta_1057","cta_1060","cta_1073","cta_1082","cta_1083","cta_1089","cta_1092","cta_1095","cta_1100","cta_1101","cta_1102","cta_1106","cta_1108","cta_1109","cta_1117","cta_1118","cta_1124","cta_1134","cta_1137","cta_1150","cta_1160","cta_17_t","cta_31_slash","cta_104_slash","cta_105_slash","cta_109_slash","cta_134_slash","cta_500_slash","cta_943_slash","cta_1032_slash","cta_1043_slash","cta_173_slash2"]

test('every curated id is still there, in the same order, and nothing was renamed', () => {
  assert.deepEqual(CAIRO_CTA_ROUTES.map((row) => row.id), CURATED_IDS)
  assert.equal(CAIRO_CTA_ROUTES.length, 69)
})

test('the map joins every curated row to a printed row on page and number', () => {
  assert.equal(CAIRO_CURATED_ROUTE_MAP.length, CAIRO_CTA_ROUTES.length)
  assert.deepEqual(CAIRO_CURATED_ROUTE_MAP.map((entry) => entry.curatedId), CURATED_IDS)
  for (const entry of CAIRO_CURATED_ROUTE_MAP) {
    const curated = CAIRO_CTA_ROUTES.find((row) => row.id === entry.curatedId)
    assert.ok(curated, `${entry.curatedId} is not a curated row`)
    assert.ok(entry.readId, `${entry.curatedId} has no printed row`)
    const printed = readById.get(entry.readId)
    assert.ok(printed, `${entry.curatedId} points at ${entry.readId}, which is not in the read`)
    assert.equal(entry.page, curated.documentPage)
    assert.equal(printed.page, curated.documentPage)
    assert.equal(digits(printed.no), digits(curated.no), `${entry.curatedId} number disagrees with ${entry.readId}`)
    assert.equal(cairoReadRowForCurated(entry.curatedId).readId, entry.readId)
  }
  const readIds = CAIRO_CURATED_ROUTE_MAP.map((entry) => entry.readId)
  assert.equal(new Set(readIds).size, readIds.length, 'two curated rows point at the same printed row')
})

test('every curated row now carries the printed text, and none of them is a reconstruction', () => {
  for (const entry of CAIRO_CURATED_ROUTE_MAP) {
    const curated = CAIRO_CTA_ROUTES.find((row) => row.id === entry.curatedId)
    const printed = readById.get(entry.readId)
    const carries = norm(curated.route) === norm(printed.path) || norm(curated.routePrinted || '') === norm(printed.path)
    assert.ok(carries, `${entry.curatedId} does not carry the printed text of ${entry.readId}`)
    assert.equal(entry.matchesPrintedText, true)
    assert.equal(curated.reconstructed, undefined, `${entry.curatedId} still carries a reconstruction flag`)
    assert.equal(curated.reconstructionNote, undefined)
  }
})

test('the replaced rows name the printed row they came from and keep its ends', () => {
  const replaced = CAIRO_CURATED_ROUTE_MAP.filter((entry) => entry.wasReconstructed)
  assert.equal(replaced.length, 17)
  for (const entry of replaced) {
    const curated = CAIRO_CTA_ROUTES.find((row) => row.id === entry.curatedId)
    const printed = readById.get(entry.readId)
    assert.equal(curated.verbatimFrom, entry.readId)
    assert.equal(curated.routePrinted, printed.path)
    assert.equal(curated.route, printed.path)
    assert.equal(curated.from, printed.segments[0])
    assert.equal(curated.to, printed.segments[printed.segments.length - 1])
  }
  for (const curated of CAIRO_CTA_ROUTES) {
    if (replaced.some((entry) => entry.curatedId === curated.id)) continue
    assert.equal(curated.verbatimFrom, undefined, `${curated.id} claims a verbatim source but was not replaced`)
  }
})

test('the row that had lost a printed waypoint has it back', () => {
  const entry = cairoReadRowForCurated('cta_1032_slash')
  const printed = readById.get(entry.readId)
  assert.equal(printed.no, '/1032')
  const curated = CAIRO_CTA_ROUTES.find((row) => row.id === 'cta_1032_slash')
  assert.ok(printed.segments.includes('الدائري'), 'the printed row should name the ring road')
  assert.ok(curated.route.includes('الدائري'), 'the curated row must not drop the ring road')
  assert.deepEqual(curated.route.split(/\s*[–-]\s*/), printed.segments)
})

test('the stats are recounted from the map', () => {
  assert.equal(CAIRO_CURATED_ROUTE_MAP_STATS.curatedRows, CAIRO_CTA_ROUTES.length)
  assert.equal(CAIRO_CURATED_ROUTE_MAP_STATS.resolved, CAIRO_CURATED_ROUTE_MAP.filter((entry) => entry.readId).length)
  assert.equal(CAIRO_CURATED_ROUTE_MAP_STATS.unresolved, 0)
  assert.equal(CAIRO_CURATED_ROUTE_MAP_STATS.carryingPrintedText, CAIRO_CURATED_ROUTE_MAP.filter((entry) => entry.matchesPrintedText).length)
  assert.equal(CAIRO_CURATED_ROUTE_MAP_STATS.replacedReconstructed, 17)
  assert.equal(cairoCuratedRowForRead('cta_route/12/155').curatedId, 'cta_1032_slash')
})

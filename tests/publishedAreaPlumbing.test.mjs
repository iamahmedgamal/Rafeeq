import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { officesFor } from '../src/utils/nearestOffices.js'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { normalizeAppContent } from '../src/utils/appContent.js'

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')

// Nearest office and the life timeline already had published keys behind their data. What they lacked was the merge:
// both imported the compiled data and never read the override, so a correction made in the panel silently did not
// reach them. These two areas are plumbing, not new content.
test('the nearest-office list is built from the merged places, so a published rename reaches it', () => {
  const serviceId = Object.keys(PLACES_BY_SERVICE).find(id => (PLACES_BY_SERVICE[id] || []).some(p => p && p.id && p.name))
  const base = PLACES_BY_SERVICE[serviceId].find(p => p && p.id && p.name)
  const builtIn = officesFor(null)
  const hit = builtIn.find(row => row.id === base.id)
  assert.ok(hit, 'the built-in office is in the list')

  const published = normalizeAppContent({ schemaVersion: 1, items: [{
    kind: 'placeDetails', itemId: base.id, sourceUrl: 'https://example.gov.eg/office', sourceDate: '2026-12-01',
    patch: { name: 'اسم معدّل من اللوحة' }
  }] })
  assert.equal(published.items.length, 1, 'the override validates')
  const merged = officesFor(published.items)
  const changed = merged.find(row => row.id === base.id)
  assert.equal(changed.name, 'اسم معدّل من اللوحة')
  assert.equal(changed.serviceId, serviceId)
  assert.equal(merged.filter(row => row.id === base.id).length, 1, 'one entry per physical office')
  assert.equal(merged.length, builtIn.length, 'a rename never adds or drops an office')
})

test('a bad place override is ignored and the built-in office stands', () => {
  const serviceId = Object.keys(PLACES_BY_SERVICE).find(id => (PLACES_BY_SERVICE[id] || []).some(p => p && p.id))
  const base = PLACES_BY_SERVICE[serviceId].find(p => p && p.id)
  const builtIn = officesFor(null).find(row => row.id === base.id)
  // No source URL: the placeDetails kind requires one, so this never reaches the merge.
  const bad = normalizeAppContent({ schemaVersion: 1, items: [{ kind: 'placeDetails', itemId: base.id, patch: { name: 'اسم من غير مصدر' } }] })
  assert.equal(bad.items.length, 0)
  assert.equal(officesFor(bad.items).find(row => row.id === base.id).name, builtIn.name)
})

test('the nearest-office screen reads the published place keys rather than the compiled file alone', () => {
  const source = read('src/components/NearestOffice.jsx')
  assert.match(source, /import \{ officesFor \} from '\.\.\/utils\/nearestOffices'/)
  assert.match(source, /usePublishedConfig\('appContent', normalizeAppContent\)/)
  assert.match(source, /officesFor\(content\?\.items\)/)
  assert.doesNotMatch(source, /const ALL_OFFICES/, 'no module-level list built once from the compiled data')
})

test('the life timeline reads the merged vaccines and metro stations', () => {
  const source = read('src/components/LifeTimeline.jsx')
  assert.match(source, /mergeFamilyVaccineOverrides\(FAMILY_VACCINES, content\?\.items\)/)
  assert.match(source, /mergeMetroStationOverrides\(METRO_STATIONS, content\?\.items\)/)
  assert.match(source, /for \(const st of vaccines\)/, 'the pending-vaccine list walks the merged stages')
  assert.match(source, /Object\.entries\(metroCoords\)/, 'the nearest station uses the merged coordinates')
  assert.doesNotMatch(source, /METRO_STATION_COORDS/, 'the compiled coordinate map is no longer read directly')
})

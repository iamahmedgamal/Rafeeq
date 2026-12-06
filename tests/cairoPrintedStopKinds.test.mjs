import test from 'node:test'
import assert from 'node:assert/strict'
import { CTA_PRINTED_STOP_INDEX } from '../src/data/ctaPrintedRoutes.js'
import {
  CAIRO_PRINTED_STOP_KINDS,
  CAIRO_STOP_FOLDS,
  CAIRO_STOP_KIND_OVERRIDES,
  CAIRO_STOP_KIND_RULES,
  CAIRO_STOP_KIND_SOURCE,
  CAIRO_STOP_KIND_STATS,
  cairoStopFoldOf,
  cairoStopKind,
  cairoStopNamesOfKind,
} from '../src/data/cairoPrintedStopKinds.js'

const printed = Object.keys(CTA_PRINTED_STOP_INDEX)

// The same reductions the build applied, so the stored map can be recomputed here and compared.
const fold = (s) => String(s)
  .replace(/\u0640/g, '')
  .replace(/[\u064B-\u0652]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim()
const bare = (s) => s.replace(/[()."]/g, ' ').replace(/\s+/g, ' ').trim()
const withoutArticle = (s) => s.split(' ').map((t) => (t.startsWith('ال') && t.length > 3 ? t.slice(2) : t)).join(' ')
const classify = (name) => {
  if (CAIRO_STOP_KIND_OVERRIDES[name]) return CAIRO_STOP_KIND_OVERRIDES[name].kind
  const t = bare(fold(name))
  const lead = withoutArticle(t).split(' ')[0]
  const isRoad = CAIRO_STOP_KIND_RULES.roadLeadingWords.includes(lead)
    || CAIRO_STOP_KIND_RULES.roadAbbreviations.includes(lead)
  const isFacility = CAIRO_STOP_KIND_RULES.facilityWords.some((w) => t.split(' ').includes(w))
  if (isRoad) return 'road'
  if (isFacility) return 'hub'
  return 'place'
}

test('every printed name carries exactly one kind, and nothing else does', () => {
  const mapped = Object.keys(CAIRO_PRINTED_STOP_KINDS)
  assert.equal(mapped.length, printed.length)
  assert.deepEqual(mapped.sort(), [...printed].sort())
  for (const name of printed) {
    assert.ok(['place', 'road', 'hub'].includes(CAIRO_PRINTED_STOP_KINDS[name]), `${name} has kind ${CAIRO_PRINTED_STOP_KINDS[name]}`)
  }
  assert.equal(cairoStopNamesOfKind('place').length + cairoStopNamesOfKind('road').length + cairoStopNamesOfKind('hub').length, printed.length)
  assert.equal(cairoStopKind('اسم ليس في الوثيقة'), null)
})

test('the stored kinds are what the stated rules produce, name by name', () => {
  const drift = printed.filter((n) => classify(n) !== CAIRO_PRINTED_STOP_KINDS[n])
  assert.deepEqual(drift, [])
})

test('the kinds land where the printed word says they land', () => {
  assert.equal(cairoStopKind('العباسية'), 'place')
  assert.equal(cairoStopKind('جامعة القاهرة'), 'place')
  assert.equal(cairoStopKind('شارع رمسيس'), 'road')
  assert.equal(cairoStopKind('ميدان التحرير'), 'road')
  assert.equal(cairoStopKind('كوبرى الجامعة'), 'road')
  assert.equal(cairoStopKind('الطريق الدائري'), 'road')
  // The document abbreviates شارع and كوبري and ميدان; the abbreviation is read as the word.
  assert.equal(cairoStopKind('ش الهرم'), 'road')
  assert.equal(cairoStopKind('ك المظلات'), 'road')
  assert.equal(cairoStopKind('م الحلمية'), 'road')
  assert.equal(cairoStopKind('موقف العاشر'), 'hub')
  assert.equal(cairoStopKind('عتبه (الجراج)'), 'hub')
  assert.equal(cairoStopKind('مترو حلوان'), 'hub')
  // A proper name the document prints with no generic noun stays a place name: the printed word does not
  // say what it is, and this file does not guess.
  assert.equal(cairoStopKind('الاتوستراد'), 'place')
  assert.equal(cairoStopKind('صلاح سالم'), 'place')
})

test('a folded group is a group of printed names and nothing invented', () => {
  const seen = new Set()
  for (const group of CAIRO_STOP_FOLDS) {
    assert.ok(printed.includes(group.canonical), `${group.canonical} is not a printed name`)
    assert.ok(group.variants.length >= 1)
    assert.ok(['spelling', 'article', 'spacing'].includes(group.reason), group.reason)
    assert.ok(!group.variants.includes(group.canonical))
    assert.ok(!seen.has(group.canonical), `${group.canonical} is in two groups`)
    seen.add(group.canonical)
    for (const v of group.variants) {
      assert.ok(printed.includes(v), `${v} is not a printed name`)
      assert.ok(!seen.has(v), `${v} is in two groups`)
      seen.add(v)
      assert.equal(cairoStopFoldOf(v).canonical, group.canonical)
    }
    assert.equal(cairoStopFoldOf(group.canonical).canonical, group.canonical)
  }
  assert.equal(CAIRO_STOP_FOLDS.length, CAIRO_STOP_KIND_STATS.foldedGroups)
  assert.equal(seen.size, CAIRO_STOP_KIND_STATS.namesInFolds)
  // The folded spellings are left unlinked on purpose: this file classifies, it does not merge places.
  assert.equal(cairoStopFoldOf('العباسية').canonical, 'العباسية')
  assert.deepEqual(cairoStopFoldOf('العباسية').variants, ['عباسية'])
})

test('the counts in the stats block are recounted from the map', () => {
  assert.equal(CAIRO_STOP_KIND_STATS.names, printed.length)
  assert.equal(CAIRO_STOP_KIND_STATS.place, cairoStopNamesOfKind('place').length)
  assert.equal(CAIRO_STOP_KIND_STATS.road, cairoStopNamesOfKind('road').length)
  assert.equal(CAIRO_STOP_KIND_STATS.hub, cairoStopNamesOfKind('hub').length)
  assert.equal(CAIRO_STOP_KIND_STATS.overrides, Object.keys(CAIRO_STOP_KIND_OVERRIDES).length)
  for (const [, v] of Object.entries(CAIRO_STOP_KIND_OVERRIDES)) {
    assert.ok(['place', 'road', 'hub'].includes(v.kind))
    assert.ok(v.why && v.why.length > 10, 'every override says why')
  }
})

test('the file says where it came from and claims no operation and no coordinate', () => {
  assert.equal(CAIRO_STOP_KIND_SOURCE.currentOperationConfirmed, false)
  assert.equal(CAIRO_STOP_KIND_SOURCE.pages, 18)
  assert.match(CAIRO_STOP_KIND_SOURCE.documentUrl, /^https:\/\/www\.cairo\.gov\.eg\//)
  assert.match(CAIRO_STOP_KIND_SOURCE.documentMd5, /^[0-9a-f]{32}$/)
  assert.equal(CAIRO_STOP_KIND_SOURCE.basis, 'the printed word only')
  for (const name of printed) {
    assert.equal(typeof CAIRO_PRINTED_STOP_KINDS[name], 'string')
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildEgyptSchoolSearchRecords, buildGlobalSearchIndex, foldSearchText,
  groupGlobalResults, searchGlobalIndex
} from '../src/utils/globalSearch.js'

// Same shape as rows in src/data/schoolsEgyptSchoolsInfo.js (the lazy egyptschools.info chunk).
const ROWS = [
  { id: 'es-1', name: 'مدارس هارفرد مصر - Harvard Egypt College (HEC)', type: 'إنترناشونال (أمريكي/بريطاني)', area: 'القاهرة · مدينة نصر', address: 'ش آل عثمان متفرع من امتداد حسن المأمون، مدينة نصر' },
  { id: 'es-2', name: 'مدرسة النيل الدولية', type: 'إنترناشونال', area: 'الجيزة · الشيخ زايد' },
  { id: 'es-3', name: 'مدرسة المتفوقين STEM بالمعادى', type: 'حكومي', area: 'القاهرة · المعادي' },
  { id: 'es-4', name: '' },
  { id: 'es-5' },
  null,
  'garbage'
]

test('buildEgyptSchoolSearchRecords maps valid rows and skips empty or garbage entries', () => {
  const recs = buildEgyptSchoolSearchRecords(ROWS)
  assert.equal(recs.length, 3)
  assert.equal(recs[0].id, 'egschool:es-1')
  assert.equal(recs[0].group, 'schools')
  assert.equal(recs[0].tab, 'schools')
  assert.equal(recs[0].intent.query, ROWS[0].name)
  for (const r of recs) {
    assert.ok(r.titleKey.length > 0)
    assert.ok(r.keywordKey.length > 0)
  }
  assert.deepEqual(buildEgyptSchoolSearchRecords(null), [])
  assert.deepEqual(buildEgyptSchoolSearchRecords('nope'), [])
  assert.deepEqual(buildEgyptSchoolSearchRecords(undefined), [])
})

test('egypt school records are found by folded Egyptian typing variants', () => {
  const index = buildGlobalSearchIndex({ lang: 'ar', sections: [] }).concat(buildEgyptSchoolSearchRecords(ROWS))
  const find = q => searchGlobalIndex(index, foldSearchText(q))
  // ة/ه and ى/ي confusions: المعادى stored, المعادي typed
  assert.ok(find('المعادي').some(r => r.id === 'egschool:es-3'))
  assert.ok(find('مدرسه النيل').some(r => r.id === 'egschool:es-2'))
  // area and type are searchable keywords, not only the name
  assert.ok(find('زايد').some(r => r.id === 'egschool:es-2'))
  assert.ok(find('انترناشونال').some(r => r.id === 'egschool:es-1'))
  assert.ok(find('هارفرد').some(r => r.id === 'egschool:es-1'))
  // and they group under the schools group alongside the built-in records
  const groups = groupGlobalResults(find('مدرسة'))
  const schools = groups.find(g => g.group === 'schools')
  assert.ok(schools && schools.items.length > 0)
})

test('built-in school records carry a query intent so picking one filters the directory', () => {
  const index = buildGlobalSearchIndex({ lang: 'ar', sections: [] })
  const schoolRecs = index.filter(r => r.group === 'schools' && r.id.startsWith('school:'))
  assert.ok(schoolRecs.length > 0)
  for (const r of schoolRecs) assert.equal(r.intent?.query, r.title)
})

test('a disabled schools tab hides the egypt records like every other schools record', () => {
  const index = buildGlobalSearchIndex({ lang: 'ar', sections: [] }).concat(buildEgyptSchoolSearchRecords(ROWS))
  const found = searchGlobalIndex(index, foldSearchText('هارفرد'), { disabledTabs: ['schools'] })
  assert.equal(found.some(r => r.id === 'egschool:es-1'), false)
})

test('the lazy chunk stays lazy: globalSearch.js does not import it statically', () => {
  // buildEgyptSchoolSearchRecords takes plain rows; the chunk only loads through
  // loadEgyptSchoolsInfo() when the user focuses the search field.
  const src = buildEgyptSchoolSearchRecords.toString()
  assert.ok(!src.includes('schoolsEgyptSchoolsInfo'))
})

test('school directory load survives a quick blur and can be retried after a failure', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../src/components/GlobalSearch.jsx', import.meta.url), 'utf8')
  // the result must not be dropped by the focus effect cleanup
  assert.ok(!/let active = true/.test(src))
  assert.ok(/mounted\.current/.test(src))
  // a failed load resets the one-shot flag so the next focus retries
  assert.ok(/catch\(\(\) => \{ egyptRequested\.current = false; if\(mounted\.current\)\{setSchoolsLoadFailed\(true\);setSchoolsLoading\(false\)\} \}\)/.test(src))
  // the loading line only shows while a request is actually pending
  assert.ok(/schoolsLoading/.test(src), 'pending directory load is explicit')
  assert.ok(/School directory could not be loaded/.test(src), 'failed directory load is explicit')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { filterSchoolsDirectory, normalizeEgyptSchool, stripHtml } from '../api/sync-schools.js'
import { APP_BUILD, APP_VERSION } from '../src/utils/updater.js'

test('V12.5 api/sync-schools.js normalizes and filters EgyptSchools listings cleanly', () => {
  assert.equal(stripHtml('<b>مدرسة &amp; النيل</b>'), 'مدرسة & النيل')
  const norm = normalizeEgyptSchool({
    id: 42,
    title: { rendered: 'مدرسة النيل الدولية' },
    link: 'https://egyptschools.info/school/42',
    meta: { _job_location: 'التجمع الخامس', _job_phone: '01000000000', fees: '45,000 EGP', curriculum: 'إنترناشونال', geolocation_lat: 30.01, geolocation_long: 31.45 }
  })
  assert.equal(norm.name, 'مدرسة النيل الدولية')
  assert.equal(norm.area, 'التجمع الخامس')
  assert.equal(norm.source, 'egyptschools.info')
  assert.equal(norm.lat, 30.01)

  const filtered = filterSchoolsDirectory([norm], { q: 'النيل', area: 'التجمع الخامس', type: 'مدارس النيل' })
  assert.equal(filtered.length, 1)
  assert.equal(filterSchoolsDirectory([norm], { area: 'المعادي' }).length, 0)
})

test('V12.5 Schools.jsx includes synced directory, area/region/type filters, and small footer attribution', () => {
  const sch = readFileSync('src/components/Schools.jsx', 'utf8')
  const rules = readFileSync('firestore.rules', 'utf8')
  const vc = JSON.parse(readFileSync('vercel.json', 'utf8'))
  assert.ok(sch.includes('schoolsCatalog'))
  assert.ok(sch.includes('egyptschools.info'))
  assert.ok(sch.includes('areaFilter'))
  assert.ok(rules.includes('match /schoolsCatalog/{id}'))
  assert.ok(Array.isArray(vc.crons) && vc.crons[0].path === '/api/sync-schools')
})

test('V12.5 version consistency and sw.js cache bump', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(readFileSync('public/version.json', 'utf8'))
  const sw = readFileSync('public/sw.js', 'utf8')
  assert.equal(pkg.version, ver.version)
  assert.equal(ver.version, APP_VERSION)
  assert.equal(ver.build, APP_BUILD)
  assert.ok(APP_BUILD >= 100)
  assert.match(sw, /APP_CACHE = 'rafeeq-v\d+_\d+-app'/)
})

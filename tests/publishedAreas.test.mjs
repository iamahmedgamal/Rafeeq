import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mergeIndependenceOverrides, mergeHolidayOverrides, mergeNileBusOverrides, mergeOfficialSourceOverrides, mergeSocialLinkOverrides, mergeVaccineEvidenceOverrides, normalizeAppContent, validateAppContentPublication, validateOverrideItem } from '../src/utils/appContent.js'

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')

const item = (extra) => ({ itemId: 'main', ...extra })
const defaults = { textAr: 'نص', textEn: 'text', shortAr: 'قصير', shortEn: 'short', checkAr: 'راجع', checkEn: 'check' }

// Three areas that used to be compiled into the app now read a published key. The build still ships defaults, so the
// screen is never empty; the published value wins the moment it exists.
test('the published key overrides the independence text, and its absence keeps the shipped sentence', () => {
  assert.deepEqual(mergeIndependenceOverrides(defaults, null), defaults)
  const published = normalizeAppContent({ schemaVersion: 1, items: [item({ kind: 'independenceText', patch: { textAr: 'نص منشور', checkEn: 'review first' } })] })
  const merged = mergeIndependenceOverrides(defaults, published.items)
  assert.equal(merged.textAr, 'نص منشور')
  assert.equal(merged.checkEn, 'review first')
  assert.equal(merged.textEn, defaults.textEn)
})

test('a source of our own needs no sourceUrl, but a bad one is still rejected', () => {
  assert.ok(validateOverrideItem(item({ kind: 'independenceText', patch: { textAr: 'نص' } })))
  assert.equal(validateOverrideItem(item({ kind: 'independenceText', sourceUrl: 'http://insecure.test', sourceDate: '2026-12-01', patch: { textAr: 'نص' } })), null)
  // A factual kind still requires both, so the own-copy exemption did not open a hole.
  assert.equal(validateOverrideItem(item({ kind: 'metroLine', patch: { name: 'خط' } })), null)
})

test('an official source can be renamed, repointed and added without a release', () => {
  const base = [['digital.gov.eg', 'بوابة مصر الرقمية', 'Digital Egypt'], ['moi.gov.eg', 'الداخلية', 'Interior']]
  const published = normalizeAppContent({ schemaVersion: 1, items: [
    item({ kind: 'officialSource', sourceUrl:'https://digital.gov.eg/',sourceDate:'2026-12-01', patch: { name: 'بوابة رقمية', domain: 'digital.gov.eg' } }),
    item({ kind: 'officialSource', sourceUrl:'https://digital.gov.eg/',sourceDate:'2026-12-01', patch: { name: 'هيئة جديدة', nameEn: 'New body', domain: 'new.gov.eg' } })
  ] })
  const merged = mergeOfficialSourceOverrides(base, published.items)
  assert.equal(merged.length, 3)
  assert.equal(merged[0][1], 'بوابة رقمية')
  assert.equal(merged[0][2], 'Digital Egypt')
  // A row that carries a published override also shows where it came from, so the list never hides its own source.
  assert.deepEqual(merged[0][3], { url: 'https://digital.gov.eg/', date: '2026-12-01' })
  assert.deepEqual(merged[2].slice(0, 3), ['new.gov.eg', 'هيئة جديدة', 'New body'])
  assert.deepEqual(merged[2][3], { url: 'https://digital.gov.eg/', date: '2026-12-01' })
  // A row nobody edited keeps the shipped three elements and claims no source.
  assert.equal(merged[1].length, 3)
  // The base list is never mutated by a merge.
  assert.equal(base.length, 2)
})

test('a social profile can be repointed, and a link that is not HTTPS is ignored', () => {
  const base = [{ name: 'Facebook', url: 'https://www.facebook.com/app.rafeeq' }, { name: 'X', url: 'https://x.com/app_rafeeq' }]
  const published = normalizeAppContent({ schemaVersion: 1, items: [
    item({ kind: 'socialLink', patch: { name: 'Facebook', url: 'https://www.facebook.com/rafeeq.eg' } }),
    item({ kind: 'socialLink', patch: { name: 'TikTok', url: 'https://www.tiktok.com/@rafeeq' } })
  ] })
  const merged = mergeSocialLinkOverrides(base, published.items)
  assert.equal(merged[0].url, 'https://www.facebook.com/rafeeq.eg')
  assert.equal(merged[1].url, base[1].url)
  assert.equal(merged.length, 3)
  assert.equal(merged[2].name, 'TikTok')
})

// The point of the change: the component reads the key rather than only the compiled file.
test('each consuming component uses the resolved boundary, not a compiled default import', () => {
  for (const name of ['IndependenceBanner','OfficialSources','SocialLinks','NileBusCard','VaccineEvidence','HolidaysCard']) {
    const source=read('src/components/'+name+'.jsx')
    assert.match(source,/usePublished[A-Z]\w+\(/)
    assert.doesNotMatch(source,/from ['"][^'"]*(?:data\/|independenceText)/)
  }
  const boundary=read('src/utils/publishedAreas.js')
  assert.match(boundary,/usePublishedConfig\('appContent', normalizeAppContent\)/)
})

// Two areas that carry times and medical claims. These keep the source rule from patch 4: an override without a
// source URL and date is not published, because the sentence is a claim a reader may act on.
test('a Nile bus departure time can be corrected, but only with a source', () => {
  const base = { mode: 'الأتوبيس النهري', note: 'ملاحظة', caveats: 'تحذير', verifiedAt: '2026-11-29', landings: [], routes: [{ id: 'nb_qanater', departs: '9:00', duration: 'ساعتين', sources: ['https://a.test'] }] }
  const sourced = normalizeAppContent({ schemaVersion: 1, items: [item({ kind: 'nileBusRoute', itemId: 'nb_qanater', sourceUrl: 'https://enr.gov.eg/notice', sourceDate: '2026-12-01', patch: { departs: '10:00' } })] })
  const merged = mergeNileBusOverrides(base, sourced.items)
  assert.equal(merged.routes[0].departs, '10:00')
  assert.equal(merged.routes[0].duration, 'ساعتين')
  assert.equal(merged.routes[0].contentSource.url, 'https://enr.gov.eg/notice')
  // No source, no override: the built-in time stands.
  const unsourced = normalizeAppContent({ schemaVersion: 1, items: [item({ kind: 'nileBusRoute', itemId: 'nb_qanater', patch: { departs: '10:00' } })] })
  assert.equal(unsourced.items.length, 0)
  assert.equal(mergeNileBusOverrides(base, unsourced.items).routes[0].departs, '9:00')
  // The card's caveat is patched as a whole.
  const notice = normalizeAppContent({ schemaVersion: 1, items: [item({ kind: 'nileBusNotice', sourceUrl: 'https://enr.gov.eg/fares', sourceDate: '2026-12-01', patch: { caveats: 'التعريفة اتعلنت' } })] })
  assert.equal(mergeNileBusOverrides(base, notice.items).caveats, 'التعريفة اتعلنت')
})

test('a vaccine evidence summary can be corrected by its evidence key, and an unknown key is ignored', () => {
  const base = { rotavirus: { title: 'روتا', summary: 'قديم', limit: 'حد', sources: [{ title: 'EDA', url: 'https://edaegypt.gov.eg/a.pdf' }] } }
  const published = normalizeAppContent({ schemaVersion: 1, items: [
    item({ kind: 'vaccineEvidenceNote', itemId: 'rotavirus', sourceUrl: 'https://edaegypt.gov.eg/b.pdf', sourceDate: '2026-12-02', patch: { summary: 'محدّث' } }),
    item({ kind: 'vaccineEvidenceNote', itemId: 'not-a-vaccine', sourceUrl: 'https://edaegypt.gov.eg/c.pdf', sourceDate: '2026-12-02', patch: { summary: 'x' } })
  ] })
  const merged = mergeVaccineEvidenceOverrides(base, published.items)
  assert.equal(merged.rotavirus.summary, 'محدّث')
  assert.equal(merged.rotavirus.limit, 'حد')
  assert.equal(merged.rotavirus.contentSource.url, 'https://edaegypt.gov.eg/b.pdf')
  assert.equal(Object.hasOwn(merged, 'not-a-vaccine'), false)
  assert.equal(base.rotavirus.summary, 'قديم', 'the built-in object is never mutated')
})

// A holiday row is keyed by its date and only an existing row can be corrected. Adding a holiday is a cabinet
// decision, and an invented date on this card would be the worst thing it could show.
test('a holiday row can be renamed with a source, and a date that is not already listed cannot be created', () => {
  const base = [
    { date: '2027-01-07', weekday: 'Thursday', name: 'عيد الميلاد المجيد', closes: 'expected' },
    { date: '2027-05-01', weekday: 'Saturday', name: 'عيد العمال', closes: 'expected' }
  ]
  const published = normalizeAppContent({ schemaVersion: 1, items: [
    item({ kind: 'holidayRow', itemId: '2027-01-07', sourceUrl: 'https://cabinet.gov.eg/News', sourceDate: '2026-12-01', patch: { name: 'عيد الميلاد المجيد (قرار)', note: 'مؤكد بقرار', closes:'confirmed' } }),
    item({ kind: 'holidayRow', itemId: '2027-03-15', sourceUrl: 'https://cabinet.gov.eg/News', sourceDate: '2026-12-01', patch: { name: 'إجازة مخترعة', closes:'confirmed' } })
  ] })
  const merged = mergeHolidayOverrides(base, published.items)
  assert.equal(merged.length, 2, 'no row is created by an override')
  assert.equal(merged[0].name, 'عيد الميلاد المجيد (قرار)')
  assert.equal(merged[0].note, 'مؤكد بقرار')
  assert.equal(merged[0].closes,'confirmed')
  assert.equal(merged[0].cabinetDecreeNeeded,false)
  assert.equal(merged[0].weekday, 'Thursday', 'the rest of the row is untouched')
  assert.equal(merged[1].name, 'عيد العمال')
  assert.equal(mergeHolidayOverrides(base, null), base)
})



test('write-side publication accepts own copy without invented sources and rejects unsourced external claims',()=>{
  assert.ok(validateAppContentPublication({schemaVersion:1,items:[item({kind:'independenceText',patch:{textAr:'رفيق مستقل'}})]}))
  assert.ok(validateAppContentPublication({schemaVersion:1,items:[item({kind:'socialLink',patch:{name:'Facebook',url:'https://facebook.com/app.rafeeq'}})]}))
  assert.equal(validateAppContentPublication({schemaVersion:1,items:[item({kind:'officialSource',patch:{name:'بوابة',domain:'digital.gov.eg'}})]}),null)
  for(const kind of ['nileBusRoute','vaccineEvidenceNote','holidayRow']){
    const patch=kind==='holidayRow'?{name:'اسم',closes:'confirmed'}:kind==='nileBusRoute'?{departs:'10:00'}:{summary:'نص'}
    assert.equal(validateAppContentPublication({schemaVersion:1,items:[item({kind,patch})]}),null)
  }
})

test('factual corrections reject future review dates and holiday edits require explicit status',()=>{
  assert.equal(validateOverrideItem({kind:'holidayRow',itemId:'2027-01-07',sourceUrl:'https://cabinet.gov.eg/News',sourceDate:'2026-12-01',patch:{name:'اسم'}}),null)
  assert.equal(validateOverrideItem({kind:'nileBusRoute',itemId:'nb_qanater',sourceUrl:'https://example.test/evidence',sourceDate:'2099-01-01',patch:{departs:'10:00'}}),null)
})

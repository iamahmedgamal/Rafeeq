import test from 'node:test'
import assert from 'node:assert/strict'
import {CONTENT_KINDS,normalizeAppContent,upsertContentItem,removeContentItem,mergeIndependenceOverrides,mergeOfficialSourceOverrides,mergeSocialLinkOverrides,mergeNileBusOverrides,mergeVaccineEvidenceOverrides,mergeHolidayOverrides} from '../src/utils/appContent.js'
import {ORPHAN_SECTIONS,orphanForm,orphanItem,orphanSection} from '../src/admin/orphanContentSections.js'
import {NILE_BUS} from '../src/data/nileBus.js'
import {VACCINE_EVIDENCE} from '../src/data/vaccineEvidence.js'
import {HOLIDAYS_UPCOMING} from '../src/data/egyptHolidays.js'
import {OFFICIAL_SOURCE_DEFAULTS,SOCIAL_PROFILE_DEFAULTS} from '../src/data/publishedAreaDefaults.js'
import {INDEPENDENCE_TEXT_AR,INDEPENDENCE_TEXT_EN,INDEPENDENCE_SHORT_AR,INDEPENDENCE_SHORT_EN,INDEPENDENCE_CHECK_AR,INDEPENDENCE_CHECK_EN} from '../src/utils/independenceText.js'

// The screens do not read the editor's list: they read the published document through normalizeAppContent and then
// the merge in src/utils/publishedAreas.js. These helpers walk the same path, including a JSON round trip, so a value
// that survives here is a value the screen would render.
const published=items=>normalizeAppContent(JSON.parse(JSON.stringify({schemaVersion:1,items}))).items
const write=(kind,rowId,values,source)=>{const section=orphanSection(kind);const form={...orphanForm(section,rowId,[]),...values,...(source||{})};const next=upsertContentItem([],orphanItem(section,rowId,form));return {section,form,next}}
const BANNER={textAr:INDEPENDENCE_TEXT_AR,textEn:INDEPENDENCE_TEXT_EN,shortAr:INDEPENDENCE_SHORT_AR,shortEn:INDEPENDENCE_SHORT_EN,checkAr:INDEPENDENCE_CHECK_AR,checkEn:INDEPENDENCE_CHECK_EN}
// 27 Dec 2026: the app reads one list now - the hand-made rows plus the generated 2028-2032 fixed dates - so the
// section and this test both read HOLIDAYS_UPCOMING instead of the two hand-made tables.
const HOLIDAYS=HOLIDAYS_UPCOMING
const NEWS={sourceUrl:'https://www.cairo.gov.eg/ar/pages/nile-bus',sourceDate:'2026-12-01'}
const DECREE={sourceUrl:'https://www.cabinet.gov.eg/news/holidays',sourceDate:'2026-12-01'}
const EDA={sourceUrl:'https://www.edaegypt.gov.eg/media/par-rotarix_.pdf',sourceDate:'2026-12-01'}

test('every section writes a kind, an id and only fields the publisher already validates',()=>{
  assert.equal(ORPHAN_SECTIONS.length,7)
  for(const section of ORPHAN_SECTIONS){
    const spec=CONTENT_KINDS[section.kind]
    assert.ok(spec,`${section.kind} is not a content kind`)
    assert.ok(section.rows.length,`${section.kind} has no rows`)
    assert.ok(section.fields.length,`${section.kind} has no fields`)
    for(const [key] of section.fields)assert.ok(key in spec.fields,`${section.kind}.${key} is not a published field`)
    for(const row of section.rows){
      const id=String(row.itemId||row.id||'')
      assert.match(id,/^[A-Za-z0-9_-]{1,64}$/,`${section.kind} row id ${id} would be refused as an itemId`)
      assert.ok(row.label,`${section.kind} row ${id} has no label`)
    }
    assert.equal(new Set(section.rows.map(row=>row.itemId||row.id)).size,section.rows.length,`${section.kind} has duplicate row ids`)
  }
})

test('every section row points at content that exists, so a write lands instead of being ignored',()=>{
  assert.deepEqual(orphanSection('holidayRow').rows.map(row=>row.id).sort(),HOLIDAYS.map(row=>row.date).sort())
  assert.deepEqual(orphanSection('vaccineEvidenceNote').rows.map(row=>row.id).sort(),Object.keys(VACCINE_EVIDENCE).sort())
  assert.deepEqual(orphanSection('nileBusRoute').rows.map(row=>row.id).sort(),(NILE_BUS.routes||[]).map(route=>route.id).sort())
  assert.deepEqual(orphanSection('officialSource').rows.map(row=>row.id).sort(),OFFICIAL_SOURCE_DEFAULTS.map(row=>row[0]).sort())
  assert.deepEqual(orphanSection('socialLink').rows.map(row=>row.id).sort(),SOCIAL_PROFILE_DEFAULTS.map(row=>row.name).sort())
  assert.deepEqual(orphanSection('independenceText').rows.map(row=>row.id),['main'])
  assert.deepEqual(orphanSection('nileBusNotice').rows.map(row=>row.id),['main'])
})

test('independenceText: a written sentence reaches the banner and an untouched one keeps the shipped text',()=>{
  const {next}=write('independenceText','main',{textAr:'نص تجريبي للبانر',shortEn:'A test line.'})
  assert.ok(next)
  const shipped=mergeIndependenceOverrides(BANNER,[])
  const merged=mergeIndependenceOverrides(BANNER,published(next.items))
  assert.equal(merged.textAr,'نص تجريبي للبانر')
  assert.equal(merged.shortEn,'A test line.')
  assert.notEqual(merged.textAr,shipped.textAr)
  assert.equal(merged.checkAr,shipped.checkAr)
  assert.equal(mergeIndependenceOverrides(BANNER,removeContentItem(published(next.items),{kind:'independenceText',itemId:'main'})).textAr,shipped.textAr)
})

test('officialSource: a renamed source shows the new name and the list keeps its rows',()=>{
  const {next}=write('officialSource','digital.gov.eg',{name:'بوابة مصر الرقمية (تجريبي)'},NEWS)
  assert.ok(next)
  const merged=mergeOfficialSourceOverrides(OFFICIAL_SOURCE_DEFAULTS,published(next.items))
  assert.equal(merged.length,OFFICIAL_SOURCE_DEFAULTS.length)
  assert.equal(merged.find(row=>row[0]==='digital.gov.eg')[1],'بوابة مصر الرقمية (تجريبي)')
  assert.equal(merged.find(row=>row[0]==='digital.gov.eg')[2],'Digital Egypt')
  assert.equal(merged.find(row=>row[0]==='moi.gov.eg')[1],OFFICIAL_SOURCE_DEFAULTS.find(row=>row[0]==='moi.gov.eg')[1])
  assert.equal(OFFICIAL_SOURCE_DEFAULTS.find(row=>row[0]==='digital.gov.eg')[1],'بوابة مصر الرقمية')
  assert.equal(next.items[0].sourceUrl,NEWS.sourceUrl)
  assert.deepEqual(merged.find(row=>row[0]==='digital.gov.eg')[3],{url:NEWS.sourceUrl,date:NEWS.sourceDate})
})

test('socialLink: a repointed profile shows the new url, and a plain-http url is ignored by the reader',()=>{
  const {next}=write('socialLink','X',{url:'https://x.com/app_rafeeq_test'})
  assert.ok(next)
  const merged=mergeSocialLinkOverrides(SOCIAL_PROFILE_DEFAULTS,published(next.items))
  assert.equal(merged.find(row=>row.name==='X').url,'https://x.com/app_rafeeq_test')
  assert.equal(merged.length,SOCIAL_PROFILE_DEFAULTS.length)
  const bad=upsertContentItem([],{kind:'socialLink',itemId:'X',patch:{url:'http://x.com/insecure'}})
  assert.ok(bad)
  assert.equal(mergeSocialLinkOverrides(SOCIAL_PROFILE_DEFAULTS,published(bad.items)).find(row=>row.name==='X').url,'https://x.com/app_rafeeq')
})

test('nileBusRoute: written times reach the card with their source and other routes stay as shipped',()=>{
  const {next}=write('nileBusRoute','nb_qanater',{departs:'قيام تجريبي 10:00'},NEWS)
  assert.ok(next)
  const merged=mergeNileBusOverrides(NILE_BUS,published(next.items))
  const route=merged.routes.find(row=>row.id==='nb_qanater')
  assert.equal(route.departs,'قيام تجريبي 10:00')
  assert.equal(route.contentSource.url,NEWS.sourceUrl)
  assert.equal(route.contentSource.date,NEWS.sourceDate)
  assert.equal(route.returns,NILE_BUS.routes.find(row=>row.id==='nb_qanater').returns)
  assert.deepEqual(merged.routes.find(row=>row.id==='nb_short'),NILE_BUS.routes.find(row=>row.id==='nb_short'))
})

test('nileBusNotice: a written notice replaces the card text and keeps the caveats',()=>{
  const {next}=write('nileBusNotice','main',{note:'ملاحظة تجريبية للكارت'},NEWS)
  assert.ok(next)
  const merged=mergeNileBusOverrides(NILE_BUS,published(next.items))
  assert.equal(merged.note,'ملاحظة تجريبية للكارت')
  assert.equal(merged.caveats,NILE_BUS.caveats)
  assert.equal(merged.contentSource.url,NEWS.sourceUrl)
})

test('vaccineEvidenceNote: a written summary reaches the reader with the authority link',()=>{
  const {next}=write('vaccineEvidenceNote','rotavirus',{summary:'ملخص تجريبي من هيئة الدواء'},EDA)
  assert.ok(next)
  const merged=mergeVaccineEvidenceOverrides(VACCINE_EVIDENCE,published(next.items))
  assert.equal(merged.rotavirus.summary,'ملخص تجريبي من هيئة الدواء')
  assert.equal(merged.rotavirus.contentSource.url,EDA.sourceUrl)
  assert.equal(merged.rotavirus.limit,VACCINE_EVIDENCE.rotavirus.limit)
  assert.equal(VACCINE_EVIDENCE.rotavirus.summary.startsWith('ملخص تجريبي'),false)
})

test('holidayRow: a confirmed closure drops the decree flag and other rows stay as shipped',()=>{
  const {next}=write('holidayRow','2027-01-07',{name:'اسم تجريبي للإجازة',closes:'confirmed'},DECREE)
  assert.ok(next)
  const merged=mergeHolidayOverrides(HOLIDAYS,published(next.items))
  const row=merged.find(item=>item.date==='2027-01-07')
  assert.equal(row.name,'اسم تجريبي للإجازة')
  assert.equal(row.closes,'confirmed')
  assert.equal(row.cabinetDecreeNeeded,false)
  assert.equal(row.contentSource.url,DECREE.sourceUrl)
  assert.equal(merged.length,HOLIDAYS.length)
  assert.deepEqual(merged.find(item=>item.date==='2027-01-25'),HOLIDAYS.find(item=>item.date==='2027-01-25'))
})

test('the four sourced kinds are refused without a source, and the reader never guesses one',()=>{
  const route=orphanSection('nileBusRoute'),notice=orphanSection('nileBusNotice'),vaccine=orphanSection('vaccineEvidenceNote'),holiday=orphanSection('holidayRow')
  assert.equal(upsertContentItem([],orphanItem(route,'nb_qanater',{...orphanForm(route,'nb_qanater',[]),departs:'بدون مصدر',sourceUrl:'',sourceDate:''})),null)
  assert.equal(upsertContentItem([],orphanItem(notice,'main',{...orphanForm(notice,'main',[]),note:'بدون مصدر',sourceUrl:'https://www.cairo.gov.eg/x',sourceDate:''})),null)
  assert.equal(upsertContentItem([],orphanItem(vaccine,'rotavirus',{...orphanForm(vaccine,'rotavirus',[]),summary:'من موقع تاني',sourceUrl:'https://www.who.int/news',sourceDate:'2026-12-01'})),null)
  assert.equal(upsertContentItem([],orphanItem(holiday,'2027-01-07',{...orphanForm(holiday,'2027-01-07',[]),name:'من موقع مش حكومي',sourceUrl:'https://www.almasryalyoum.com/news/1',sourceDate:'2026-12-01'})),null)
  assert.ok(upsertContentItem([],orphanItem(holiday,'2027-01-07',{...orphanForm(holiday,'2027-01-07',[]),name:'من مجلس الوزراء',sourceUrl:DECREE.sourceUrl,sourceDate:DECREE.sourceDate})))
  assert.ok(upsertContentItem([],orphanItem(vaccine,'rotavirus',{...orphanForm(vaccine,'rotavirus',[]),summary:'من هيئة الدواء',sourceUrl:EDA.sourceUrl,sourceDate:EDA.sourceDate})))
})

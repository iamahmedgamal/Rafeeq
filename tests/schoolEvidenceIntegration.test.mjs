import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCHOOLS,SCHOOL_PORTALS} from '../src/data/schools.js';
test('school portal list contains portals only, with official condition link',()=>{
 assert.equal(SCHOOL_PORTALS.length,6);assert(SCHOOL_PORTALS.every(x=>!x.type&&!x.lat&&!x.phone));assert(SCHOOL_PORTALS.some(x=>x.url==='https://exls.emis.gov.eg/'));
});
test('NES additions have field evidence, no invented coordinates or record-wide verification',()=>{
 const rows=SCHOOLS.filter(x=>x.id?.startsWith('nes-official-20261122-'));assert.equal(rows.length,5);
 for(const x of rows){assert(x.fieldSources.phone.url.includes('nes.moe.gov.eg'));assert(x.fieldSources.address);assert(!('lat' in x));assert(!('lng' in x));assert(!x.sourceUrl);assert(!x.verifiedAt);}
});
test('Alexandria STEM is one identity with conflicting pins excluded',()=>{
 const rows=SCHOOLS.filter(x=>/STEM/.test(x.name)&&/الإسكندرية/.test(x.name));assert.equal(rows.length,1);assert(rows[0].coordinateConflict);assert(!('lat' in rows[0]));assert.equal(rows[0].legacyCoordinateCandidates.length,2);assert(rows[0].aliases.length);
});
test('matched official contacts stay field scoped and campus conflicts unchanged',()=>{
 const ces=SCHOOLS.find(x=>x.name.includes('CES -'));assert.equal(ces.phone,'+20222490200');assert(ces.fieldSources.phone);assert(!ces.sourceUrl);
 const bisc=SCHOOLS.find(x=>x.name.includes('BISC'));assert(!bisc.name.includes('بالمعادي'));assert(bisc.aliases.some(x=>x.includes('بالمعادي')));
 const ais=SCHOOLS.find(x=>x.name.includes('(AIS)'));assert.equal(ais.phone,'+20226174002');assert(!ais.fieldSources);
 assert(!SCHOOLS.some(x=>x.phone==='19126'));assert(!SCHOOLS.some(x=>x.address==='undefined'));assert(!SCHOOLS.some(x=>/~250|20,600/.test(x.fees||'')));
});
test('field evidence does not silently verify school coordinates or all contact fields',()=>{
 const ui=readFileSync(new URL('../src/components/Schools.jsx',import.meta.url),'utf8');assert(ui.includes('school-field-evidence'));assert(ui.includes('!schoolFieldEvidence(s).phone'));assert(ui.includes('الإحداثيات والمصروفات، لسه محتاجة تأكيد'));
});

test('explicit absent coordinates are a warning, not a request to invent a pin',async()=>{
 const {validateSchoolsDataset}=await import('../src/utils/dataValidation.js');
 const safe=validateSchoolsDataset([{name:'Official text-only entry',coordinatesUnavailable:true}],[]);assert(safe.ok);assert.equal(safe.warnings.length,1);
 assert(!validateSchoolsDataset([{name:'Accidentally missing pin'}],[]).ok);
 assert(!validateSchoolsDataset([{name:'Invalid provided pin',coordinatesUnavailable:true,lat:0,lng:0}],[]).ok);
});

test('older sync cache cannot undo official contact correction or duplicate an old school name',async()=>{
 const {mergeSchoolDirectory}=await import('../src/utils/catalogBrowse.js');
 const bisc=SCHOOLS.find(x=>x.name.includes('BISC'));
 const cached={name:bisc.aliases[0],area:bisc.area,phone:'old-unverified',url:'https://example.test/old'};
 const rows=mergeSchoolDirectory([bisc],[cached]);assert.equal(rows.length,1);assert.equal(rows[0].name,bisc.name);assert.equal(rows[0].phone,bisc.phone);assert.equal(rows[0].fieldSources.phone.url,bisc.fieldSources.phone.url);
 const ces=SCHOOLS.find(x=>x.name.includes('CES -'));const incoming={...ces,phone:'later-reviewed',fieldSources:{phone:{url:'https://example.test/new-source',checkedAt:'2026-11-23'}}};
 assert.equal(mergeSchoolDirectory([ces],[incoming])[0].phone,'later-reviewed');
});

test('malformed aliases and field evidence cannot crash the directory or claim review',async()=>{
 const {mergeSchoolDirectory,schoolFieldEvidence}=await import('../src/utils/catalogBrowse.js');
 assert.deepEqual(schoolFieldEvidence({fieldSources:{phone:null,address:'bad',name:{url:'javascript:alert(1)',checkedAt:'2026-11-22'},url:{url:'https://example.test',checkedAt:'2026-02-31'}}}),{});
 assert.doesNotThrow(()=>mergeSchoolDirectory([{name:'Synthetic',aliases:7,area:'Test'}],[{name:'Synthetic',aliases:'not-an-array',area:'Test'}]));
});

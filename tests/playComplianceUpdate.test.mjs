import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { BUILTIN } from '../src/data/services.js'
import { PLAY_MEDICAL_IDS, serviceVisible } from '../src/utils/playContent.js'
import { prunePlayPublic } from '../scripts/play-public-boundary.mjs'
import { serviceOfficialLinks } from '../src/utils/officialLinks.js'

test('full and Play catalogue boundaries keep civil records and omit five medical guides',()=>{
  assert.equal(BUILTIN.filter(r=>serviceVisible(r,true)).length,BUILTIN.length)
  for(const id of PLAY_MEDICAL_IDS)assert.equal(serviceVisible(BUILTIN.find(r=>r.id===id),false),false)
  for(const id of ['id-card','family-record','driving','passport'])assert.ok(serviceVisible(BUILTIN.find(r=>r.id===id),false))
  assert.equal(serviceVisible({id:'new',name:'تطعيمات الأطفال'},false),false)
  assert.equal(serviceVisible({id:'new',name:'صحيفة الحالة الجنائية'},false),true)
})
test('source links reject credentials, HTTP and malformed schemes',()=>{
  for(const link of ['https://evil@traffic.moi.gov.eg/','http://moi.gov.eg/','javascript:alert(1)','https://']){const l=serviceOfficialLinks({link});for(const k of ['portal','authority','other','directory'])assert.equal(l[k],null,link+' '+k)}
  assert.ok(serviceOfficialLinks({sourceUrl:'https://example.org/guide'}).other)
})
test('Play static boundary removes medical guides, aliases policies and preserves unrelated data',()=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'rf-play-static-'))
  const write=(rel,body)=>{const target=path.join(out,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,body)}
  try{
    for(const f of ['privacy','delete-account','official-sources']){write(f+'.html','full');write(f+'-play.html','play')}
    for(const id of PLAY_MEDICAL_IDS)write('services/'+id+'/index.html','medical')
    write('services/id-card/index.html','civil');write('landing/screens/family.webp','photo');write('landing/screens/home.webp','home');write('manifest.json',JSON.stringify({description:'full'}));write('sitemap.xml','<loc>https://example.org/services/poison-centers/</loc>\n<loc>https://example.org/services/id-card/</loc>')
    prunePlayPublic(out)
    for(const id of PLAY_MEDICAL_IDS)assert.ok(!fs.existsSync(path.join(out,'services',id)))
    assert.ok(!fs.existsSync(path.join(out,'landing/screens/family.webp')))
    assert.ok(fs.existsSync(path.join(out,'services/id-card/index.html')))
    // The full page survives: the site hands out the full APK, so the policy a reader lands on has to cover it. The
    // Play wording keeps its own file for the store link and is never written over the full one.
    assert.equal(fs.readFileSync(path.join(out,'privacy.html'),'utf8'),'full')
    assert.equal(fs.readFileSync(path.join(out,'privacy-play.html'),'utf8'),'play')
    assert.doesNotMatch(fs.readFileSync(path.join(out,'sitemap.xml'),'utf8'),/poison-centers/)
    assert.match(fs.readFileSync(path.join(out,'manifest.json'),'utf8'),/مستقل/)
  }finally{fs.rmSync(out,{recursive:true,force:true})}
})
test('Play store preflight checks actual repository files',()=>{assert.match(execFileSync(process.execPath,['scripts/play-preflight.mjs'],{encoding:'utf8'}),/preflight OK/)})
test('generated references omit medical records from Play, full references keep them',()=>{
  const full=fs.readFileSync('public/official-sources.html','utf8'),play=fs.readFileSync('public/official-sources-play.html','utf8')
  for(const id of PLAY_MEDICAL_IDS){const r=BUILTIN.find(row=>row.id===id);assert.ok(full.includes(r.name),id);assert.ok(!play.includes(r.name),id)}
})

test('medical title check works by hash, matches the old wording rule on every catalogue title, and the hashes are in sync', async () => {
  const { MEDICAL_PHRASES, buildHashModule } = await import('../scripts/play-medical-phrases.mjs')
  const { isMedicalGuide } = await import('../src/utils/playContent.js')
  const fs = await import('node:fs')
  assert.equal(fs.readFileSync(new URL('../src/utils/playMedicalHashes.js', import.meta.url), 'utf8'), buildHashModule(), 'run: node scripts/play-medical-phrases.mjs --write')
  const old = new RegExp(MEDICAL_PHRASES.join('|'), 'i')
  for (const p of MEDICAL_PHRASES) assert.equal(isMedicalGuide({ id: 'x', name: 'دليل ' + p + ' الجديد' }), true, p)
  for (const row of BUILTIN) {
    const idHit = PLAY_MEDICAL_IDS.includes(row.id)
    assert.equal(isMedicalGuide(row), idHit || old.test(`${row.name || ''} ${row.nameEn || ''}`), row.id)
  }
  assert.equal(isMedicalGuide({ id: 'y', name: 'تجديد رخصة القيادة' }), false)
  const src = fs.readFileSync(new URL('../src/utils/playContent.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../src/utils/playMedicalHashes.js', import.meta.url), 'utf8')
  for (const p of MEDICAL_PHRASES) assert.ok(!src.includes(p), 'bundled file spells out: ' + p)
})

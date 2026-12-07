import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'
import { NO_STEPS_SENTENCE, papersOf, stepsFor, stepsNotice, visibleNote } from '../src/utils/servicePapers.js'

const has=a=>Array.isArray(a)&&a.length

test('a service with no published step list gets the honest sentence, never a blank',()=>{
  let withSteps=0,without=0
  for(const s of BUILTIN){
    const notice=stepsNotice(s,undefined)
    if(has(s.steps)){withSteps++;assert.equal(notice,null,s.id+' publishes steps but got the sentence')}
    else{without++;assert.equal(notice,NO_STEPS_SENTENCE,s.id+' has no steps and no sentence')}
  }
  assert.equal(withSteps+without,BUILTIN.length)
  // The 78 generated pages were removed from the catalogue, so an absolute floor of 100 no longer describes the
  // same thing: 74 of the 108 remaining services publish steps and 34 do not. The per-service assertion above is
  // the guard; this is only a sanity floor so the loop cannot pass on an empty set.
  assert.ok(without>0&&withSteps>0,'the catalogue should have services on both sides of the sentence')
})
test('the sentence is the one the website prints, word for word',()=>{
  const seo=fs.readFileSync(new URL('../scripts/gen-seo.mjs',import.meta.url),'utf8')
  assert.ok(seo.includes(NO_STEPS_SENTENCE),'app and site must print the same sentence')
})
test('documents are reachable without picking a request case',()=>{
  const caseServices=BUILTIN.filter(s=>has(VARIANTS[s.id]))
  assert.ok(caseServices.length>0,'no service has request cases; this test is not exercising the gate')
  for(const s of caseServices)assert.ok(papersOf(s,undefined).docs.length>0,s.id+' lost its service-level documents')
})
test('a picked case still wins over the service-level list',()=>{
  const service=BUILTIN.find(s=>s.id==='id-card'),variant=VARIANTS['id-card'].find(c=>has(c.docs))
  assert.deepEqual(papersOf(service,variant).docs,variant.docs)
  assert.notDeepEqual(papersOf(service,variant).docs,service.docs)
})
test('the conditions text is shown as the authority wrote it, and only when there is one',()=>{
  const dg=BUILTIN.filter(s=>String(s.id).startsWith('dg-'))
  const withConditions=dg.filter(s=>String(s.note||'').includes('الشروط'))
  assert.ok(withConditions.length>0,'no dg record carries the portal conditions text; dg records present: '+dg.length)
  for(const s of BUILTIN.filter(s=>visibleNote(s)))assert.equal(visibleNote(s),String(s.note).trim())
  for(const s of withConditions)assert.ok(visibleNote(s),'dg record with the portal conditions text but not shown: '+s.id)
  for(const s of dg)if(!String(s.note||'').includes('الشروط'))assert.equal(visibleNote(s),null,'conditions text invented for '+s.id)
  assert.equal(visibleNote({note:'ملاحظة قصيرة من الفريق'}),null)
  assert.equal(visibleNote({}),null)
})
test('the app renders the papers block without a case pick and prints the sentence',()=>{
  const app=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  assert.ok(!/\(!vs\.length\|\|v\|\|BUILTIN_VARIANTS\[cur\.id\]\?\.length\)/.test(app),'the papers block is gated behind a case pick again')
  assert.ok(app.includes('stepsNotice(cur,v)'),'the honest sentence is not rendered')
  assert.ok(app.includes('visibleNote(cur)'),'the conditions text is not rendered')
})

test('no step list is cut: every published step reaches the screen',()=>{
  const boilerplate=/^حدد نوع الطلب|^راجع مستندات القناة/
  let checked=0,longest=0
  for(const s of BUILTIN){
    const shown=stepsFor(s,undefined)
    assert.equal(shown.length,papersOf(s,undefined).steps.filter(x=>!boilerplate.test(String(x))).length,s.id+' lost steps')
    if(shown.length){checked++;longest=Math.max(longest,shown.length)}
  }
  for(const [id,cases] of Object.entries(VARIANTS)){
    const service=BUILTIN.find(s=>s.id===id)
    for(const c of cases){
      const shown=stepsFor(service,c)
      assert.equal(shown.length,papersOf(service,c).steps.filter(x=>!boilerplate.test(String(x))).length,id+'/'+c.name+' lost steps')
      if(shown.length){checked++;longest=Math.max(longest,shown.length)}
    }
  }
  assert.ok(checked>100,'expected more than a hundred step lists to check')
  assert.ok(longest>10,'the longest published step list must survive whole; a cap would hold it at two')
})
test('the app does not slice the steps list',()=>{
  const app=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  assert.ok(!app.includes('.slice(0,2)'),'a two-step cap is back in the app')
  assert.ok(app.includes('stepsFor(cur,v)'),'the app does not render the full step list')
})


import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { guideIndex } from '../scripts/guide-index.mjs'
import { searchGuides } from '../src/site/guideSearch.js'
import { findSections } from '../src/admin/sectionSearch.js'
import { isRafeeqPlayLink } from '../src/site/settings.js'
test('public index links to real guides, Arabic aliases work',()=>{
  const rows=guideIndex('public')
  assert.ok(rows.length>100)
  for(const [,href] of rows) assert.ok(existsSync('public'+href+'index.html'))
  assert.equal(searchGuides(rows,'فِيش')[0].href,'/services/criminal-record/')
  assert.equal(searchGuides(rows,'مدارس القاهره')[0].href,'/schools/cairo/')
  assert.equal(searchGuides(rows,'تجديد باسبور')[0].href,'/services/passport-renew/')
  assert.deepEqual(searchGuides(rows,'   '),[])
})
test('aliases and recent items cannot expose unavailable admin sections',()=>{
  const allowed=[['home','الرئيسية'],['promos','الاشتراكات والمدفوعات']]
  assert.equal(findSections(allowed,'دفع PAYPAL')[0].id,'promos')
  assert.equal(findSections(allowed,'',['staff','promos'])[0].id,'promos')
  assert.deepEqual(findSections(allowed,'admin',['staff']),[])
})
test('store destination is bound to the expected package and host',()=>{
  const link='https://play.google.com/store/apps/details?id=eg.rafeeq.app'
  assert.ok(isRafeeqPlayLink(link+'&hl=ar'))
  for(const url of [link+'.other',link+'&id=other',link.replace('google.com','google.com.example.org'),'javascript:void(0)']) assert.equal(isRafeeqPlayLink(url),false)
})

import { mergeSourcePage } from '../src/admin/pagedSources.js'
test('two payments or assistant events from a single user survive pagination exactly once',()=>{
  const a={uid:'one',id:'first'}, b={uid:'one',id:'second'}
  for(const source of ['payments','ai']) assert.deepEqual(mergeSourcePage(source,[a],[a,b,b]),[a,b])
  assert.deepEqual(mergeSourcePage('users',[a],[b]),[a])
})

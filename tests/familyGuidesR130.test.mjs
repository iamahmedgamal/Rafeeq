import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {refreshedOverrides} from '../src/utils/referenceRefresh.js'
test('confirmed empty family reference refresh clears cloud rows; failure/throttle retain last data',()=>{const old=[{id:'old'}];for(const result of [{ok:true,docs:null},{ok:true,docs:[]}])assert.deepEqual(refreshedOverrides(old,result),[]);for(const result of [{ok:false,docs:null},{ok:false,throttled:true},{ok:true,throttled:true,docs:null},null,{ok:true,docs:{}}])assert.equal(refreshedOverrides(old,result),old);const next=[{id:'new'}];assert.equal(refreshedOverrides(old,{ok:true,docs:next}),next)})
test('family dashboard routes paged operation component instead of first100 inline deletion',()=>{const a=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8'),b=fs.readFileSync(new URL('../src/admin/AdminFamilyGuides.jsx',import.meta.url),'utf8');assert(a.includes('<AdminFamilyGuides'));assert(!a.includes('setFamGuides'));for(const part of ['getDocsFromServer','startAfter(cursor)','runTransaction','sameService(fresh.data(),picked.data)','family_guide_remove','قراءة الإرشاد كاملًا'])assert(b.includes(part))})

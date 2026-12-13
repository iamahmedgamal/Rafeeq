import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {refreshedOverrides} from '../src/utils/referenceRefresh.js'
test('confirmed empty family reference refresh clears cloud rows; failure/throttle retain last data',()=>{const old=[{id:'old'}];for(const result of [{ok:true,docs:null},{ok:true,docs:[]}])assert.deepEqual(refreshedOverrides(old,result),[]);for(const result of [{ok:false,docs:null},{ok:false,throttled:true},{ok:true,throttled:true,docs:null},null,{ok:true,docs:{}}])assert.equal(refreshedOverrides(old,result),old);const next=[{id:'new'}];assert.equal(refreshedOverrides(old,{ok:true,docs:next}),next)})

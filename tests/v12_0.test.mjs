import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ADHKAR} from '../src/data/worship.js'
import {BRT_ROUTE} from '../src/data/transit.js'

test('Services defines showCalc state and Bell routes to inbox tab',()=>{
  const app=readFileSync('src/App.jsx','utf8')
  assert.ok(app.includes("tab==='bills'"))
  assert.ok(app.includes("openPortal('inbox')"))
  assert.ok(app.includes("tab==='inbox'"))
  assert.ok(app.includes('signInWithGoogle'))
  assert.ok(app.includes('@capacitor/app'))
})

test('Family defaults to personal profile without default baby',()=>{
  const fam=readFileSync('src/components/Family.jsx','utf8')
  assert.ok(!fam.includes("name:'الطفل الأول'"))
  assert.ok(fam.includes("active?.relation==='طفل'&&<InfantTracker"))
})

test('Vault uses native BiometricAuth and Transit includes 30-station BRT',()=>{
  const vlt=readFileSync('src/components/Vault.jsx','utf8')
  assert.ok(vlt.includes('@aparajita/capacitor-biometric-auth'))
  assert.equal(BRT_ROUTE.stations.length,30)
  assert.ok(ADHKAR.length>=60)
})

test('BRT station labels keep interchange hints separate from the station name', () => {
  assert.ok(BRT_ROUTE.stations.includes('عدلي منصور'))
  assert.equal(BRT_ROUTE.stationHints['عدلي منصور'], 'تبادلية مترو 3')
  assert.ok(!BRT_ROUTE.stations.some(name => /LRT|تبادلية|مونوريل|مترو \d/.test(name)))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { releaseArtifacts } from '../scripts/verify-release-evidence.mjs'
const w=fs.readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8')
test('non-radio candidate retains native offline tests and exact delivered315 upgrade',()=>{
 assert.match(w,/steps.plan.outputs.build == '317'/)
 assert.match(w,/0964a0f94eb0eccb5d137557e1d281e7af4b5ca816ea2566f79819a4a4eb0ea2/)
 const offline=w.slice(w.indexOf('- name: Test the exact signed candidate critical'),w.indexOf('- name: Verify exact packaged'))
 assert.match(offline,/verify-release-evidence.mjs native/)
 assert.doesNotMatch(offline,/non_radio_candidate/)
})
test('only private staging allows partial validation and radio work is explicitly skipped',()=>{
 assert.match(w,/GITHUB_REF.*refs\/heads\/staging\/\*/)
 assert.match(w,/PUBLISH.*false.*SMOKE.*true.*VERIFIED/)
 for(const name of ['Prepare actual Android radio runtime test','Verify signed candidate direct radio UI','Execute actual platform radio over isolated network relay']){
  const part=w.slice(w.indexOf('- name: '+name)).split('\n').slice(0,2).join('\n')
  assert.match(part,/inputs.non_radio_candidate != true/)
 }
})
test('public promotion rejects private partial artifacts even alongside ordinary-looking artifacts',()=>{
 const artifacts=[{name:'Rafeeq-v2.10.14-Build-317-Signed-APK'},{name:'Rafeeq-final-native-evidence-1'},{name:'Rafeeq-PRIVATE-NONRADIO-v2.10.14-Build-317-Signed-APK'}]
 assert.throws(()=>releaseArtifacts({artifacts}),/cannot be publicly promoted/)
 assert.throws(()=>releaseArtifacts({artifacts:artifacts.slice(2)}))
 assert.deepEqual(releaseArtifacts({artifacts:artifacts.slice(0,2)}),{apk:artifacts[0].name,native:artifacts[1].name})
})
test('publication helper independently rejects the partial plan before any remote mutation',()=>{
 const p=fs.readFileSync(new URL('../scripts/publish-android-release.sh',import.meta.url),'utf8')
 assert.ok(p.indexOf('plan.publicPromotionEligible===false')<p.indexOf('gh release'))
 assert.match(p,/validationScope==='private-non-radio'/)
})

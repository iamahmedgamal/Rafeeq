import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {planAndroidRelease} from '../scripts/plan-android-release.mjs'
import {artifactBuilds} from '../scripts/inventory-android-channels.mjs'
test('a private build cannot be reissued by the public one',()=>{
 // The published artifact is 2.10.14 / 306 and a private channel has already produced 317. The next plan must clear
 // both, and it takes its number from the published manifest alone - there is no typed-in floor to outrank.
 const p=planAndroidRelease({version:'2.10.14',build:306},{maxBuild:317})
 assert.equal(p.build,318);assert.equal(p.version,'2.10.15')
 for(const build of [305,306,307,308,309,312,313,315,317])assert.ok(p.build>build)
 assert.throws(()=>planAndroidRelease({version:'2.10.14',build:306},{maxBuild:NaN}))
})
test('inventory includes retained private artifacts, rejects unknown signed names',()=>{
 assert.equal(artifactBuilds([{artifacts:[{name:'Rafeeq-PRIVATE-NONRADIO-v2.10.14-Build-317-Signed-APK',expired:false}]}])[0].build,317)
 assert.deepEqual(artifactBuilds([{artifacts:[{name:'Rafeeq-v2.10.14-Build-399-Signed-APK',expired:true}]}]),[])
 assert.throws(()=>artifactBuilds([{artifacts:[{name:'unknown-Signed-APK'}]}]))
 assert.throws(()=>artifactBuilds([]))
})
test('CI all-channel planning and pinned private matrix cannot be bypassed by public version',()=>{
 const s=fs.readFileSync('.github/workflows/android-apk.yml','utf8'),m=fs.readFileSync('scripts/test-android-private-upgrades.sh','utf8')
 assert.match(s,/node scripts\/inventory-android-channels.mjs/);assert.match(s,/test-android-private-upgrades.sh/)
 for(const b of [312,313,315,317])assert.ok(m.includes(b+'|'))
 assert.match(m,/sha256sum --check --strict/);assert.match(m,/verify-apk-signer/);assert.match(m,/ANDROID_SERIAL:-.*emulator-5554/)
})

test('private matrix survives child stdin consumption and asserts complete receipts',()=>{const s=fs.readFileSync('scripts/test-android-private-upgrades.sh','utf8');assert.match(s,/read -r -u 3/);assert.match(s,/done 3<</);assert.match(s,/test "\$\(\(completed\+skipped\)\)" -eq 5/);assert.match(s,/SKIPPED expired baseline/);assert.match(s,/HTTP 404/)})

test('dedicated descriptor reads every row even when child consumes standard input',()=>{const out=execFileSync('bash',['-c',"count=0; while read -r -u 3 row; do cat >/dev/null; count=$((count+1)); done 3<<<$'a\\nb\\nc'; test \"$count\" -eq 3; echo \"$count\""],{encoding:'utf8'});assert.equal(out.trim(),'3')})

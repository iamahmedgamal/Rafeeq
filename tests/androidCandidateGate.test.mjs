import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const workflow=fs.readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8')
const gate=workflow.split('\n').find(line=>line.includes('if: ')&&line.includes('workflow_dispatch')&&line.includes('codex/rafeeq-control-center')).trim().slice(4)
const allows=(event_name,ref,publish)=>vm.runInNewContext(gate,{github:{event_name,ref},inputs:{publish},startsWith:(text,prefix)=>text.startsWith(prefix)})
test('isolated staging candidate permits only explicit nonpublishing manual builds',()=>{
 assert.equal(allows('workflow_dispatch','refs/heads/staging/android-candidate',false),true)
 assert.equal(allows('workflow_dispatch','refs/heads/staging/android-candidate',true),false)
 assert.equal(allows('workflow_dispatch','refs/heads/staging/android-candidate',undefined),false)
 assert.equal(allows('workflow_dispatch','refs/heads/other',false),false)
 assert.equal(allows('workflow_dispatch','refs/tags/staging/android-candidate',false),false)
 assert.equal(allows('workflow_dispatch','refs/heads/staging-pretender',false),false)
})
test('main and codex manual builds and pull-request checks remain; main push does not rebuild inspected candidates',()=>{
 assert.equal(allows('workflow_dispatch','refs/heads/main',true),true)
 assert.equal(allows('workflow_dispatch','refs/heads/main',false),true)
 assert.equal(allows('workflow_dispatch','refs/heads/codex/rafeeq-control-center',false),true)
 assert.equal(allows('push','refs/heads/main',undefined),false)
 assert.equal(allows('pull_request','refs/pull/1/merge',undefined),true)
})
test('candidate branch remains hosting-disabled and cannot enter public APK publication steps',()=>{
 const vercel=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url),'utf8'))
 assert.equal(vercel.git.deploymentEnabled['staging/*'],false)
 const publicSteps=workflow.split('\n').filter(line=>line.includes('if:')&&line.includes('inputs.publish')&&!line.includes('codex/rafeeq-control-center')&&!line.includes('inputs.smoke_only == true'))
 assert.ok(publicSteps.length>=2)
 for(const line of publicSteps)assert.ok(line.includes("github.ref == 'refs/heads/main'"))
})

test('native smoke-only path is confined to private staging and cannot publish',()=>{
 const rule=workflow.split('\n').find(line=>line.includes('if:')&&line.includes('inputs.smoke_only == true')).trim().slice(4)
 const permitted=(event_name,ref,smoke_only,publish)=>vm.runInNewContext(rule,{github:{event_name,ref},inputs:{smoke_only,publish},startsWith:(text,prefix)=>text.startsWith(prefix)})
 assert.equal(permitted('workflow_dispatch','refs/heads/staging/native-smoke',true,false),true)
 for(const args of [['workflow_dispatch','refs/heads/main',true,false],['push','refs/heads/staging/native-smoke',true,false],['workflow_dispatch','refs/heads/staging/native-smoke',true,true],['workflow_dispatch','refs/heads/staging/native-smoke',false,false]])assert.equal(permitted(...args),false)
 assert.equal(vm.runInNewContext(gate,{github:{event_name:'workflow_dispatch',ref:'refs/heads/staging/native-smoke'},inputs:{smoke_only:true,publish:false},startsWith:(text,prefix)=>text.startsWith(prefix)}),false)
})

test('build302 requires exact delivered301 hash/signer and actual in-place upgrade',()=>{assert.match(workflow,/steps.plan.outputs.build == '302'/);assert.match(workflow,/gh run download 45078583110/);assert.match(workflow,/4d13663c1ca809633589a76cc829b5b927921746231a661c3a46fe5152ef88a9/);const gate=workflow.slice(workflow.indexOf('- name: Test upgrade from the privately delivered'),workflow.indexOf('- name: Test the exact signed candidate'));assert.match(gate,/verify-apk-signer.sh/);assert.match(gate,/bash scripts\/test-android-upgrade.sh/);assert.ok(gate.indexOf('sha256sum --check --strict')<gate.indexOf('adb uninstall'));assert.match(gate,/ANDROID_SERIAL: emulator-5554/);assert.match(workflow,/actions: read/)})

test('next integrated candidate preserves public305 metadata and reserves a build above immutable313',()=>{
 const planner=fs.readFileSync(new URL('../scripts/plan-android-release.mjs',import.meta.url),'utf8')
 assert.match(planner,/RAFEEQ_PRIVATE_CANDIDATE==='true'\)plan.build=Math.max\(plan.build,317\)/)
 assert.equal(JSON.parse(fs.readFileSync(new URL('../public/version.json',import.meta.url),'utf8')).build,305)
 assert.doesNotMatch(planner,/ليست منشورة/)
 assert.match(planner,/physical-device/)
 assert.match(planner,/plan.notes=''/)
 const gate=workflow.slice(workflow.indexOf('- name: Test private309'),workflow.indexOf('- name: Test the exact signed candidate'))
 assert.match(gate,/steps.plan.outputs.build == '310'/)
 assert.match(gate,/gh run download 45248794814/)
 assert.match(gate,/9aaa747a803642b9a86378397d749a9be9a5d02f94ebc6f9623ba04257097492/)
 assert.ok(gate.indexOf('sha256sum --check --strict')<gate.indexOf('adb uninstall'))
 assert.match(gate,/verify-apk-signer.sh/)
 assert.match(gate,/test-android-upgrade.sh/)
})

test('next candidate pins exact inspected310 upgrade without weakening prior guards',()=>{
 const gate=workflow.slice(workflow.indexOf('- name: Test private310'),workflow.indexOf('- name: Test the exact signed candidate'))
 assert.match(gate,/steps.plan.outputs.build == '311'/)
 assert.match(gate,/gh run download 45281843427/)
 assert.match(gate,/11b67ecc9e7d436e30d41539778901880f509180a6218a5e8594368cf000fa6d/)
 assert.ok(gate.indexOf('sha256sum --check --strict')<gate.indexOf('adb uninstall'))
 assert.match(gate,/verify-apk-signer.sh/)
 assert.match(gate,/test-android-upgrade.sh/)
 const planner=fs.readFileSync(new URL('../scripts/plan-private310-upgrade.mjs',import.meta.url),'utf8')
 assert.match(planner,/plan.build!==311/)
 assert.match(planner,/baselineBuild:310/)
})

test('private312 upgrade pins immutable311 hash and plan',()=>{const gate=workflow.slice(workflow.indexOf('- name: Test private311'),workflow.indexOf('- name: Test the exact signed candidate'));assert.match(gate,/steps.plan.outputs.build == '312'/);assert.match(gate,/45292795667/);assert.match(gate,/c4c83de21bf2889597ee7b7ec849c1afa021cc218124b44504886784920fa023/);assert.match(gate,/plan-private311-upgrade/);const p=fs.readFileSync(new URL('../scripts/plan-private311-upgrade.mjs',import.meta.url),'utf8');assert.match(p,/plan.build!==312/);assert.match(p,/baselineBuild:311/)})

test('private313 pins exact delivered312 upgrade without relaxing previous gates',()=>{
 const gate=workflow.slice(workflow.indexOf('- name: Test private312'),workflow.indexOf('- name: Test the exact signed candidate'))
 assert.match(gate,/steps.plan.outputs.build == '313'/);assert.match(gate,/45360474985/);assert.match(gate,/bc83c32b5582ffcfcb965bb593adcdd64c849f36b9db4c69b6535049e27d4a08/);assert.match(gate,/plan-private312-upgrade/)
 const p=fs.readFileSync(new URL('../scripts/plan-private312-upgrade.mjs',import.meta.url),'utf8');assert.match(p,/plan.build!==313/);assert.match(p,/baselineBuild:312/)
})


test('first-five314 pins exact delivered313 upgrade and keeps runtime network isolated',()=>{
 const gate=workflow.slice(workflow.indexOf('- name: Test private313'),workflow.indexOf('- name: Test the exact signed candidate'))
 assert.match(gate,/steps.plan.outputs.build == '314'/)
 assert.match(gate,/gh run download 45369283175/)
 assert.match(gate,/21f2058937d890ed53c380e4088ef146096241f12ec30d49a95a92f2deab123e/)
 assert.ok(gate.indexOf('sha256sum --check --strict')<gate.indexOf('adb uninstall'))
 assert.match(gate,/verify-apk-signer.sh/)
 const runtime=fs.readFileSync(new URL('../scripts/test-android-radio-runtime.py',import.meta.url),'utf8')
 assert.match(runtime,/'-C','OUTPUT','!','-o','lo','-j','REJECT'/)
 assert.match(runtime,/eg.rafeeq.app.runtime.test/)
 assert.match(workflow,/applicationIdSuffix '.runtime'/)
})

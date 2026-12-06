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
test('batch mode: manual builds for main and codex only; no pull-request or push builds; cheap PR gate lives in pr-check.yml',()=>{
 assert.equal(allows('workflow_dispatch','refs/heads/main',true),true)
 assert.equal(allows('workflow_dispatch','refs/heads/main',false),true)
 assert.equal(allows('workflow_dispatch','refs/heads/codex/rafeeq-control-center',false),true)
 assert.equal(allows('push','refs/heads/main',undefined),false)
 assert.equal(allows('pull_request','refs/pull/1/merge',undefined),false)
 // Batch mode (2026-12-03): the release workflow fires on workflow_dispatch only.
 // A full APK build on every PR was the main avoidable CI spend; pull requests now
 // get lint + unit tests only via pr-check.yml, never gradle/signing/emulator work.
 assert.doesNotMatch(workflow,/^  pull_request:/m)
 assert.doesNotMatch(workflow,/^  push:/m)
 const prCheck=fs.readFileSync(new URL('../.github/workflows/pr-check.yml',import.meta.url),'utf8')
 // 2026-12-06: Ahmed ruled that nothing builds or runs on GitHub - the Actions allowance
 // is his. pr-check no longer fires on pull requests; it is dispatch-only like the rest.
 // This assertion changed from "has a pull_request trigger" to "has no automatic trigger",
 // which is the rule now, and it is stricter rather than looser.
 assert.doesNotMatch(prCheck,/^  pull_request:/m)
 assert.doesNotMatch(prCheck,/^  push:/m)
 assert.doesNotMatch(prCheck,/^  schedule:/m)
 assert.match(prCheck,/npm run lint/)
 assert.match(prCheck,/npm test/)
 assert.doesNotMatch(prCheck,/gradle|assembleRelease|emulator|signing/i)
})
test('candidate branch remains hosting-disabled and cannot enter public APK publication steps',()=>{
 const vercel=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url),'utf8'))
 assert.equal(vercel.git.deploymentEnabled['staging/*'],false)
 const publicSteps=workflow.split('\n').filter(line=>line.includes('if:')&&line.includes('inputs.publish')&&!line.includes('codex/rafeeq-control-center')&&!line.includes('inputs.smoke_only == true'))
 assert.ok(publicSteps.length>=1)
 for(const line of publicSteps)assert.ok(line.includes("github.ref == 'refs/heads/main'"))
 const aabStep=workflow.slice(workflow.indexOf('- name: Build Play Store AAB'),workflow.indexOf('- name: Enable self-update permission'))
 const aabIf=aabStep.split('\n').find(line=>line.trim().startsWith('if:'))
 assert.ok(aabIf&&!aabIf.includes('inputs.publish'))
 assert.ok(aabIf.includes("github.ref == 'refs/heads/main'"))
})

test('native smoke-only path is confined to private staging and cannot publish',()=>{
 const rule=workflow.split('\n').find(line=>line.includes('if:')&&line.includes('inputs.smoke_only == true')).trim().slice(4)
 const permitted=(event_name,ref,smoke_only,publish)=>vm.runInNewContext(rule,{github:{event_name,ref},inputs:{smoke_only,publish},startsWith:(text,prefix)=>text.startsWith(prefix)})
 assert.equal(permitted('workflow_dispatch','refs/heads/staging/native-smoke',true,false),true)
 for(const args of [['workflow_dispatch','refs/heads/main',true,false],['push','refs/heads/staging/native-smoke',true,false],['workflow_dispatch','refs/heads/staging/native-smoke',true,true],['workflow_dispatch','refs/heads/staging/native-smoke',false,false]])assert.equal(permitted(...args),false)
 assert.equal(vm.runInNewContext(gate,{github:{event_name:'workflow_dispatch',ref:'refs/heads/staging/native-smoke'},inputs:{smoke_only:true,publish:false},startsWith:(text,prefix)=>text.startsWith(prefix)}),false)
})

test('build302 requires exact delivered301 hash/signer and actual in-place upgrade',()=>{assert.match(workflow,/steps.plan.outputs.build == '302'/);assert.match(workflow,/gh run download 45078583110/);assert.match(workflow,/4d13663c1ca809633589a76cc829b5b927921746231a661c3a46fe5152ef88a9/);const gate=workflow.slice(workflow.indexOf('- name: Test upgrade from the privately delivered'),workflow.indexOf('- name: Test the exact signed candidate'));assert.match(gate,/verify-apk-signer.sh/);assert.match(gate,/bash scripts\/test-android-upgrade.sh/);assert.ok(gate.indexOf('sha256sum --check --strict')<gate.indexOf('adb uninstall'));assert.match(gate,/ANDROID_SERIAL: emulator-5554/);assert.match(workflow,/actions: read/)})

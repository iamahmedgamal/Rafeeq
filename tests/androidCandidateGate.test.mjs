import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const workflow=fs.readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8')
const gate=workflow.split('\n').find(line=>line.trim().startsWith('if: github.event_name')&&line.includes('workflow_dispatch')&&line.includes('codex/rafeeq-control-center')).trim().slice(4)
const allows=(event_name,ref,publish)=>vm.runInNewContext(gate,{github:{event_name,ref},inputs:{publish},startsWith:(text,prefix)=>text.startsWith(prefix)})
test('isolated staging candidate permits only explicit nonpublishing manual builds',()=>{
 assert.equal(allows('workflow_dispatch','refs/heads/staging/android-candidate',false),true)
 assert.equal(allows('workflow_dispatch','refs/heads/staging/android-candidate',true),false)
 assert.equal(allows('workflow_dispatch','refs/heads/staging/android-candidate',undefined),false)
 assert.equal(allows('workflow_dispatch','refs/heads/other',false),false)
 assert.equal(allows('workflow_dispatch','refs/tags/staging/android-candidate',false),false)
 assert.equal(allows('workflow_dispatch','refs/heads/staging-pretender',false),false)
})
test('existing main, codex and pull-request gate behavior remains intact',()=>{
 assert.equal(allows('workflow_dispatch','refs/heads/main',true),true)
 assert.equal(allows('workflow_dispatch','refs/heads/main',false),true)
 assert.equal(allows('workflow_dispatch','refs/heads/codex/rafeeq-control-center',false),true)
 assert.equal(allows('push','refs/heads/main',undefined),true)
 assert.equal(allows('pull_request','refs/pull/1/merge',undefined),true)
})
test('candidate branch remains hosting-disabled and cannot enter public APK publication steps',()=>{
 const vercel=JSON.parse(fs.readFileSync(new URL('../vercel.json',import.meta.url),'utf8'))
 assert.equal(vercel.git.deploymentEnabled['staging/*'],false)
 const publicSteps=workflow.split('\n').filter(line=>line.includes('if:')&&line.includes('inputs.publish')&&!line.includes('codex/rafeeq-control-center'))
 assert.ok(publicSteps.length>=2)
 for(const line of publicSteps)assert.ok(line.includes("github.ref == 'refs/heads/main'"))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { verifyReleaseRun, releaseArtifacts, verifyNativeReleaseEvidence, verifyEmbeddedSource } from '../scripts/verify-release-evidence.mjs'
const sha='a'.repeat(40)
const run={path:'.github/workflows/android-apk.yml',head_sha:sha,head_branch:'main',status:'completed',conclusion:'success',event:'push'}
test('publication requires a successful exact-source main run',()=>{
 assert.equal(verifyReleaseRun(run,sha),true)
 assert.equal(verifyReleaseRun({...run,head_branch:'staging/final',event:'workflow_dispatch'},sha),true)
 assert.throws(()=>verifyReleaseRun({...run,head_branch:'staging/final',event:'push'},sha))
 for(const patch of [{path:'.github/workflows/other.yml'},{head_sha:'b'.repeat(40)},{head_branch:'feature/test'},{status:'in_progress'},{conclusion:'failure'},{event:'pull_request'}])assert.throws(()=>verifyReleaseRun({...run,...patch},sha))
 assert.throws(()=>verifyReleaseRun(run,''))
})
test('publication selects one unexpired signed APK and its native evidence',()=>{
 const artifacts=[{name:'Rafeeq-v2.10.8-Build-300-Signed-APK',expired:false},{name:'Rafeeq-final-native-evidence-195',expired:false}]
 assert.deepEqual(releaseArtifacts({artifacts}),{apk:artifacts[0].name,native:artifacts[1].name})
 assert.throws(()=>releaseArtifacts({artifacts:[...artifacts,artifacts[0]]}))
 assert.throws(()=>releaseArtifacts({artifacts:[{...artifacts[0],expired:true},artifacts[1]]}))
 assert.throws(()=>releaseArtifacts({artifacts:[artifacts[0]]}))
})
const native={package:'eg.rafeeq.app',requestedTabBehaviorVerified:true,ipv4AndIpv6RulesVerifiedBeforeAndAfter:true,coldLaunch:true,fatalExceptionInLogcat:false,errors:[],screens:['home','services','transit','family','worship','bills','cold-relaunch'].map(tabRequested=>({tabRequested,pageIdentityVerified:true,processAlive:true}))}
test('native publication guard rejects incomplete identities, crashes and missing isolation',()=>{
 assert.equal(verifyNativeReleaseEvidence(native),true)
 for(const patch of [{package:'wrong'},{requestedTabBehaviorVerified:false},{ipv4AndIpv6RulesVerifiedBeforeAndAfter:false},{fatalExceptionInLogcat:true},{errors:['failed']},{screens:native.screens.slice(1)},{screens:native.screens.map((row,i)=>i?row:{...row,pageIdentityVerified:false})}])assert.throws(()=>verifyNativeReleaseEvidence({...native,...patch}))
})
test('embedded APK metadata must identify the selected source',()=>{
 assert.equal(verifyEmbeddedSource({sha},sha),true)
 assert.throws(()=>verifyEmbeddedSource({sha:'b'.repeat(40)},sha))
 assert.throws(()=>verifyEmbeddedSource({},sha))
})
test('workflow separates inspected artifact publication from main push builds',()=>{
 const s=fs.readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8')
 const publish=s.slice(s.indexOf('\n  publish:\n'))
 assert.ok(publish.includes("github.event_name == 'workflow_dispatch'"))
 assert.ok(publish.includes("inputs.verified_run != ''"))
 assert.ok(!publish.includes("github.event_name == 'push'"))
 assert.ok(s.includes('node scripts/verify-release-evidence.mjs native'))
 assert.ok(s.includes('Read the exact previously verified artifact'))
})

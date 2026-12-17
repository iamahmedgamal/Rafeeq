import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {AUTOMATION_JOBS as serverJobs} from '../api/automation.js'
import {AUTOMATION_JOBS as uiJobs,runDeterministicWatchdog,VERIFIED_PORTAL_SOURCES} from '../src/utils/automationCatalog.js'
import {IMPLEMENTED_AUTOMATION_JOBS} from '../src/utils/automationJobs.js'
test('automation dashboard and API share exact identities and distinguish unimplemented work',()=>{
 assert.deepEqual(uiJobs,serverJobs);assert.equal(uiJobs[0].id,'data_watchdog');assert.equal(uiJobs.length,8)
 for(const id of IMPLEMENTED_AUTOMATION_JOBS)assert.ok(serverJobs.some(j=>j.id===id))
 assert.deepEqual([...IMPLEMENTED_AUTOMATION_JOBS],['source_health','data_watchdog','system_health','ai_usage_monitor','community_moderation','school_sync'])
})
test('local-only fallback has report identity and no invented health score',()=>{
 const r=runDeterministicWatchdog();assert.equal(r.jobId,'data_watchdog');assert.equal(r.status,'local_fallback');assert.ok(r.processedCount>0);assert.ok(r.executedAt);assert.equal(r.summary.healthScore,undefined)
 for(const row of VERIFIED_PORTAL_SOURCES){assert.ok(row.label);assert.ok(row.url)}
})
test('automation operation is locked and source fields use actual catalog shape',()=>{
 const s=fs.readFileSync(new URL('../src/AdminAutomation.jsx',import.meta.url),'utf8')
 assert.match(s,/operationLock.current=true/);assert.match(s,/response.report.jobId===job.id/);assert.match(s,/href=\{src.url\}/);assert.match(s,/\{at\(src\.label\)\}/);assert.doesNotMatch(s,/src.officialUrl|src.sourceName|Cron:/)
})

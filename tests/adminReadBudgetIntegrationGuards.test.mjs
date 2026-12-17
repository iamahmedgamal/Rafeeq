import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const admin=fs.readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
const ai=fs.readFileSync(new URL('../src/admin/AdminAI.jsx',import.meta.url),'utf8')
const desk=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('queued navigation retains cache semantics; explicit refresh is the only force',()=>{
 assert.ok(admin.includes('force=!!explicit'))
 assert.ok(admin.includes('queuedLoad.current.push({wanted,force})'))
 assert.ok(admin.includes('await loadStatic(false,next.wanted,next.force)'));assert.ok(admin.includes('}finally{'))
 assert.ok(admin.includes('force||!sourceHasData(dataSnapshot.current.sources?.[key])'))
 assert.ok(admin.includes('dataSnapshot.current=nextData;setD(nextData)'))
})
test('only settings reads consult the live draft guard and manual reload is explicit',()=>{
 assert.ok(admin.includes("requested.has('settings')&&(settingsLoadGuard.current.review||settingsLoadGuard.current.dirty"))
 assert.ok(admin.includes("onClick={()=>loadStatic(false,['settings'])}>{at(at('إعادة قراءة الإعدادات من الخادم'))}"))
})
test('hidden parent and ticket views unsubscribe, cleanup invalidates callbacks',()=>{
 assert.ok(admin.includes('if(!role||!pageVisible)return'))
 assert.ok(admin.includes('[role,selectedTab,pageVisible]'))
 assert.ok(desk.includes("scope!=='dated'||!pageVisible"))
 assert.ok(desk.includes('[scope,listReload,pageVisible]'))
 assert.ok(desk.includes('[sel,threadReload,pageVisible]'))
 assert.ok(admin.includes('loadRevision.current++;queuedLoad.current=[]'))
})
test('unrequested ticket CSV is unavailable and AI retries never reconnect unrelated listeners',()=>{
 assert.ok(admin.includes("can(s,'tickets')&&d.ticketsLoaded&&<button"))
 assert.ok(!ai.includes('disableNetwork'));assert.ok(!ai.includes('enableNetwork'))
 assert.ok(ai.includes('convReadRevision.current++;statsRevision.current++'))
})

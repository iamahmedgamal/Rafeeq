import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {manualMedicationSchedule as schedule} from '../src/utils/manualMedication.js'
const valid={hours:'7',days:'9',ongoing:false,startAt:'2026-11-26T10:00:00+02:00'}
test('new medication reminders require explicit interval duration and first time',()=>{
 for(const hours of ['',null,undefined,0,-1,25,1.5,'abc','Infinity'])assert.throws(()=>schedule({...valid,hours}))
 for(const days of ['',null,undefined,0,-1,91,1.5,'abc','Infinity'])assert.throws(()=>schedule({...valid,days}))
 for(const startAt of ['',null,undefined,'bad'])assert.throws(()=>schedule({...valid,startAt}))
 assert.deepEqual(schedule(valid),{hrs:7,days:9,total:31,startAt:'2026-11-26T08:00:00.000Z'})
 assert.equal(schedule({...valid,ongoing:true,days:''}).hrs,7)
})
test('no medication clinical templates or implicit new-entry medical defaults remain',()=>{
 const view=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8'),data=readFileSync(new URL('../src/data/family.js',import.meta.url),'utf8')
 assert.doesNotMatch(view,/MED_PRESETS|قوالب سريعة|5 سم|4 نقط|Number\(medHrs\)\|\|8|Number\(medDays\)\|\|5/)
 assert.doesNotMatch(data,/MED_PRESETS|4 نقط يومياً|بختين لكل فتحة/)
 assert.match(view,/\[medHrs,setMedHrs\]=useState\(''\)/);assert.match(view,/\[medDays,setMedDays\]=useState\(''\)/)
 assert.match(view,/manualMedicationSchedule\(\{hours:medHrs/)
})
test('actual reminder scheduler preserves entered occurrence boundary and rolling ongoing shape',async()=>{
 const {buildFamilyItems}=await import('../src/utils/familyReminders.js'),startAt='2090-01-01T08:00:00Z',member={id:'self',name:'Fixture',vaccines:[]}
 const manual=schedule({...valid,startAt}),med={id:'fixture',memberId:'self',name:'Manual',dose:'Entered',taken:0,...manual}
 const items=buildFamilyItems([member],[med],[],true);assert.equal(items.length,31)
 const end=Date.parse(startAt)+9*86400000;assert.ok(items.every(i=>i.at.getTime()<end));assert.ok(items.at(-1).at.getTime()+7*3600000>=end)
 const rolling={...med,...schedule({...valid,startAt,ongoing:true,days:''}),ongoing:true,taken:7}
 const next=buildFamilyItems([member],[rolling],[],true);assert.equal(next.length,14);assert.equal(next[0].at.getTime(),Date.parse(startAt)+7*7*3600000)
 const legacy={id:'old',memberId:'self',name:'Saved',dose:'Original',hrs:12,days:4,total:8,taken:0,startAt};const before=JSON.stringify(legacy);assert.equal(buildFamilyItems([member],[legacy],[],true).length,8);assert.equal(JSON.stringify(legacy),before)
})

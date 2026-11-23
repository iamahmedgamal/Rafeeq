import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {manualMedicationSchedule as schedule} from '../src/utils/manualMedication.js'
const input={interval:'7.5',days:'9',ongoing:false,start:'2026-12-01T09:30:00Z'}
test('manual medication accepts exact user schedule without medical defaults',()=>{
  assert.deepEqual(schedule(input),{hrs:7.5,days:9,total:29,startAt:'2026-12-01T09:30:00.000Z'})
})
test('empty invalid or missing schedule cannot silently become 8 hours or 5 days',()=>{
  for(const interval of ['',undefined,'bad','0','0.5','-3',Infinity]) assert.equal(schedule({...input,interval}),null)
  for(const days of ['',undefined,'bad','0','2.5','91']) assert.equal(schedule({...input,days}),null)
  for(const start of ['',undefined,'bad']) assert.equal(schedule({...input,start}),null)
})
test('explicit ongoing uses supplied interval and keeps existing internal horizon',()=>{
  assert.equal(schedule({...input,interval:'13',days:'',ongoing:true}).hrs,13)
  assert.equal(schedule({...input,days:'',ongoing:true}).days,365)
})
test('fixed medical templates and numeric dose hints are absent, existing records remain loaded',()=>{
  const data=fs.readFileSync('src/data/family.js','utf8'),ui=fs.readFileSync('src/components/Family.jsx','utf8')
  assert.ok(!data.includes('MED_PRESETS'))
  assert.ok(!ui.includes('MED_PRESETS'))
  assert.ok(!ui.includes('5 سم / 4 نقط'))
  assert.ok(ui.includes("ls.get('rfq_fam_meds',[])"))
  assert.ok(ui.includes('doseHistory'))
  assert.ok(ui.includes("[medHrs,setMedHrs]=useState('')"))
})

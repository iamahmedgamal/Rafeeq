import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { REPORT_REASONS, canApplyReport, fareReviewed } from '../src/utils/transitModeration.js'

const src=rel=>fs.readFileSync(new URL(`../${rel}`,import.meta.url),'utf8')

// A missing stop and a stop standing in the wrong place are different corrections, and the person who
// knows where it really stands is the one reporting it. The confirmation now says what happens next.

test('a place that is wrong is its own reason, not a change of stops',()=>{
  const reason=REPORT_REASONS.find(r=>r.id==='stop_wrong_place')
  assert.ok(reason,'the screen offers it')
  assert.equal(reason.label,'محطة أو موقف مكانه غلط')
  assert.notEqual(reason.label,REPORT_REASONS.find(r=>r.id==='stops_changed').label)
})

test('the server accepts every reason the screen offers',()=>{
  const api=src('api/transit.js')
  for(const reason of REPORT_REASONS)assert.ok(api.includes(`'${reason.id}'`),`${reason.id} is missing from ALLOWED_REPORT_REASONS`)
})

test('a wrong-place report has to say where the stop actually is',()=>{
  const api=src('api/transit.js')
  assert.match(api,/stop_wrong_place[\s\S]{0,300}اكتب المكان الصح للمحطة أو الموقف/,'the server asks for the place')
  assert.match(src('src/components/CommunityTransit.jsx'),/اكتب المكان الصح للمحطة أو الموقف/,'the field asks for it on the screen')
})

test('the reviewer is told the fix belongs in the stop record, not that the report is useless',()=>{
  const check=canApplyReport({reason:'stop_wrong_place',status:'open',proposed:'أمام مسجد النور'},{id:'r1',fare:'',stops:[]})
  assert.equal(check.ok,false)
  assert.match(check.reason,/سجل المحطة/)
  assert.doesNotMatch(check.reason,/نوع البلاغ مش بيغيّر بيانات الخط/)
})

test('the confirmation says the report is reviewed and helps other riders',()=>{
  const screen=src('src/components/CommunityTransit.jsx')
  assert.match(screen,/كل اقتراح بيتراجع/,'a suggestion says it is reviewed')
  assert.match(screen,/بيساعد ركاب تانيين/,'and that it helps other riders')
  assert.match(screen,/كل بلاغ بيتراجع/,'a report says the same')
  assert.equal(/لحين تأكيد المجتمع أو مراجعة الإدارة/.test(screen),false,'the old flat save notice is gone')
})

test('the fare rule and the no-change rule still hold on this screen',()=>{
  const screen=src('src/components/CommunityTransit.jsx')
  assert.match(screen,/fareReviewed\(r\) \?/,'a fare prints only from a staff review of that fare')
  assert.match(screen,/مش معروضة لحد ما تتراجع/,'an unreviewed fare says so instead of printing a number')
  assert.match(screen,/اللي معروض دلوقتي مش بيتغير لحد ما يتراجع/,'a report never changes what is on screen by itself')
  assert.equal(fareReviewed({fare:'10',fareReview:{verifiedAt:'2026-12-01',evidence:'source',fare:'10'}}),true)
  assert.equal(fareReviewed({fare:'10'}),false)
})

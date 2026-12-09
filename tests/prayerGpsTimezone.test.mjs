import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fetchPrayerCalendar,prayerInstant,prayerMethodLabel} from '../src/utils/prayerCalendar.js'
import {getDatedPrayerState} from '../src/utils/worshipHelpers.js'
const response=(year,month,timezone)=>({data:Array.from({length:new Date(Date.UTC(year,month,0)).getUTCDate()},(_,i)=>({meta:{timezone},date:{gregorian:{date:`${String(i+1).padStart(2,'0')}-${String(month).padStart(2,'0')}-${year}`}},timings:{Fajr:'05:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'20:00'}}))})
const coords={latitude:40.7,longitude:-74}
test('GPS preserves New York wall clock zone across calendar, countdown and DST',async()=>{
 const real=globalThis.fetch
 globalThis.fetch=async u=>{const q=new URL(u).searchParams;return Response.json(response(+q.get('year'),+q.get('month'),'America/New_York'))}
 try{const days=await fetchPrayerCalendar(coords,new Date('2026-11-26T02:00:00Z'));assert.equal(days[0].timezone,'America/New_York');const state=getDatedPrayerState(days.find(d=>d.dateKey==='2026-11-25'),days,new Date('2026-11-26T02:00:00Z'));assert.equal(state.todayKey,'2026-11-25');assert.equal(state.next.at.toISOString(),'2026-11-26T10:00:00.000Z');assert.equal(state.next.minsLeft,480);assert.equal(prayerInstant('2026-07-01','05:00','America/New_York').toISOString(),'2026-07-01T09:00:00.000Z')}finally{globalThis.fetch=real}
})
test('GPS month boundaries cover previous local month west of UTC and next local month east',async()=>{
 const real=globalThis.fetch;let zone='America/New_York';const urls=[]
 globalThis.fetch=async u=>{const q=new URL(u).searchParams;urls.push([+q.get('year'),+q.get('month')]);return Response.json(response(+q.get('year'),+q.get('month'),zone))}
 try{let days=await fetchPrayerCalendar(coords,new Date('2027-01-01T02:00:00Z'));assert.ok(days.some(d=>d.dateKey==='2026-12-31'));assert.ok(urls.some(([y,m])=>y===2026&&m===12));zone='Pacific/Auckland';days=await fetchPrayerCalendar({latitude:-36.8,longitude:174.7},new Date('2026-12-31T14:00:00Z'));const state=getDatedPrayerState(null,days,new Date('2026-12-31T14:00:00Z'));assert.equal(state.todayKey,'2027-01-01');assert.equal(state.today.timezone,zone)}finally{globalThis.fetch=real}
})
test('GPS refuses missing invalid or inconsistent zones, manual Egypt rejects foreign zone',async()=>{
 const real=globalThis.fetch
 try{for(const zone of ['', 'Invalid/Zone']){globalThis.fetch=async()=>Response.json(response(2026,11,zone));await assert.rejects(()=>fetchPrayerCalendar(coords),/timezone/)}globalThis.fetch=async()=>Response.json(response(2026,11,'America/New_York'));await assert.rejects(()=>fetchPrayerCalendar({city:'Cairo'}),/timezone/);let n=0;globalThis.fetch=async()=>Response.json(response(2026,11,n++?'Asia/Tokyo':'America/New_York'));await assert.rejects(()=>fetchPrayerCalendar(coords),/timezone/)}finally{globalThis.fetch=real}
})
test('schedule discards pre-fix GPS cache and selects provider-local today, then reuses correct cache',async()=>{
 const {loadPrayerSchedule,savePrayerSchedule,readPrayerSchedule,prayerLocation}=await import('../src/utils/prayerSchedule.js')
 const m=new Map;globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v))};const loc=prayerLocation('',{ok:true,lat:40.7,lng:-74})
 savePrayerSchedule({snapshot:{...loc,locationIsGps:true,dateKey:'2026-11-26',timezone:'Africa/Cairo'},calendar:[]});assert.equal(readPrayerSchedule(loc).snapshot,null)
 const real=globalThis.fetch;let n=0
 globalThis.fetch=async u=>{n++;if(String(u).includes('nominatim'))return Response.json({address:{city:'مدينة تجريبية'}});const q=new URL(u).searchParams;return Response.json(response(+q.get('year'),+q.get('month'),'America/New_York'))}
 try{const now=new Date('2026-11-26T02:00:00Z'),out=await loadPrayerSchedule(loc,now);assert.equal(out.snapshot.dateKey,'2026-11-25');assert.equal(out.snapshot.timezone,'America/New_York');assert.equal(out.snapshot.timezoneVersion,2);savePrayerSchedule(out);const count=n;const cached=await loadPrayerSchedule(loc,now);assert.equal(cached.snapshot.dateKey,'2026-11-25');assert.equal(n,count)}finally{globalThis.fetch=real;delete globalThis.localStorage}
})
test('GPS omits the method so the provider picks the local one; manual Egypt pins method 5',async()=>{
 const real=globalThis.fetch;const seen=[]
 const day=(timezone,method)=>({meta:{timezone,method},date:{gregorian:{date:'03-12-2026'}},timings:{Fajr:'05:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'20:00'}})
 globalThis.fetch=async u=>{const q=new URL(u).searchParams;const egypt=Number(q.get('longitude'))<40;seen.push({method:q.get('method')});return Response.json({data:[day(egypt?'Africa/Cairo':'Asia/Riyadh',egypt?{id:5,name:'Egyptian General Authority of Survey'}:{id:4,name:'Umm Al-Qura University, Makkah'})]})}
 try{
  const gps=await fetchPrayerCalendar({latitude:24.7136,longitude:46.6753},new Date('2026-12-03T12:00:00Z'))
  assert.ok(seen.every(r=>r.method===null));assert.equal(gps[0].timezone,'Asia/Riyadh');assert.deepEqual(gps[0].method,{id:4,name:'Umm Al-Qura University, Makkah'})
  seen.length=0
  const cairo=await fetchPrayerCalendar({city:'Cairo'},new Date('2026-12-03T12:00:00Z'))
  assert.ok(seen.length&&seen.every(r=>r.method==='5'));assert.equal(cairo[0].method.id,5)
 }finally{globalThis.fetch=real}
})
test('provider method id maps to an Arabic label and unknown ids stay empty',()=>{
 assert.equal(prayerMethodLabel({id:4}),'أم القرى بمكة المكرمة')
 assert.equal(prayerMethodLabel({id:5}),'الهيئة المصرية العامة للمساحة')
 assert.equal(prayerMethodLabel({id:99}),'')
 assert.equal(prayerMethodLabel(null),'')
})
test('loadPrayerSchedule carries the provider method into the GPS snapshot',async()=>{
 const {loadPrayerSchedule,prayerLocation}=await import('../src/utils/prayerSchedule.js')
 const m=new Map;globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v))}
 const real=globalThis.fetch
 const day={meta:{timezone:'Asia/Riyadh',method:{id:4,name:'Umm Al-Qura University, Makkah'}},date:{gregorian:{date:'03-12-2026'}},timings:{Fajr:'05:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'20:00'}}
 globalThis.fetch=async u=>String(u).includes('nominatim')?Response.json({address:{city:'الرياض'}}):Response.json({data:[day]})
 try{
  const loc=prayerLocation('',{ok:true,lat:24.7136,lng:46.6753})
  const out=await loadPrayerSchedule(loc,new Date('2026-12-03T12:00:00Z'))
  assert.equal(out.snapshot.method.id,4);assert.equal(out.snapshot.timezone,'Asia/Riyadh');assert.equal(out.snapshot.gov,'الرياض')
 }finally{globalThis.fetch=real;delete globalThis.localStorage}
})
test('fasting weekday uses prayer location rather than device calendar day',async()=>{const{getFastingReminder}=await import('../src/utils/worshipHelpers.js');// Decision, 9 Dec: the day-before card now names the fast («صيام غدًا الخميس») instead of the bare weekday.
assert.equal(getFastingReminder('',new Date('2026-11-26T02:00:00Z'),'America/New_York').title,'صيام غدًا الخميس');assert.equal(getFastingReminder('',new Date('2026-11-26T02:00:00Z'),'Africa/Cairo').title,'صيام الخميس')})

test('provider methods 21-23 (Morocco, Portugal, Jordan) have Arabic labels',()=>{
 assert.equal(prayerMethodLabel({id:21}),'المغرب')
 assert.equal(prayerMethodLabel({id:22}),'البرتغال (لشبونة)')
 assert.equal(prayerMethodLabel({id:23}),'الأردن (وزارة الأوقاف)')
})

test('adhkar counters roll over on the prayer location day, not Cairo midnight',()=>{
 const src=fs.readFileSync('src/components/Worship.jsx','utf8')
 assert.match(src,/const adhkarDay = \(\) => localDateKey\(new Date\(\), prayers\?\.timezone\)/)
 assert.ok(!src.includes("toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })"))
})

test('every adhkar reminder deep link opens a category that exists',async()=>{
 const {ADHKAR_CATS}=await import('../src/data/worship.js')
 const src=fs.readFileSync('src/utils/notificationPrefs.js','utf8')
 const cats=[...src.matchAll(/worshipIntent:\{sub:'adhkar',cat:'([^']+)'\}/g)].map(m=>m[1])
 assert.ok(cats.length>0)
 for(const c of cats) assert.ok(ADHKAR_CATS.includes(c),c)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ADHKAR,ADHKAR_CATS,WORSHIP_META} from '../src/data/worship.js'
import {calcQiblaAngle,fastingForDay,getFastingReminder,getMonthPrayerCalendar,getNextPrayer} from '../src/utils/worshipHelpers.js'

test('ADHKAR encyclopedia has 40+ categorized items across 6 categories',()=>{
  assert.ok(ADHKAR_CATS.length>=6)
  assert.ok(ADHKAR.length>=40)
  for(const item of ADHKAR){
    assert.ok(item.id&&item.cat&&item.text&&item.count>=1&&item.ref)
    assert.ok(ADHKAR_CATS.includes(item.cat))
  }
})

test('calcQiblaAngle computes Cairo Qibla bearing accurately',()=>{
  const q=calcQiblaAngle(30.0444,31.2357)
  assert.ok(q.degrees>=130&&q.degrees<=142)
  assert.equal(q.dirLabel,'جنوب شرق')
})

test('getFastingReminder detects Ramadan, Arafah, Ashura, White Days, and Sunnah',()=>{
  assert.equal(getFastingReminder('01-09-1448',new Date('2026-11-15T12:00:00'))?.kind,'ramadan')
  assert.equal(getFastingReminder('09-12-1447',new Date('2026-11-15T12:00:00'))?.kind,'arafah')
  assert.equal(getFastingReminder('10-01-1448',new Date('2026-11-15T12:00:00'))?.kind,'ashura')
  assert.equal(getFastingReminder('13-05-1448',new Date('2026-11-15T12:00:00'))?.kind,'white')
  // Monday 16 Nov 2026 is a fast day, and the card says so: this asks «is the day a fast?», which is the
  // card's question and fastingForDay's job since 19 Dec. getFastingReminder answers the other question —
  // whether a message goes out that day — and that answer stays null (homeCritique8Dec, prayerGpsTimezone).
  assert.equal(fastingForDay('05-05-1448',new Date('2026-11-16T12:00:00'))?.kind,'sunnah') // Monday
})

test('getNextPrayer and getMonthPrayerCalendar work as expected',()=>{
  const timings={Fajr:'04:50',Dhuhr:'11:45',Asr:'14:35',Maghrib:'16:55',Isha:'18:15'}
  const np=getNextPrayer(timings,new Date('2026-11-15T12:00:00'))
  assert.equal(np.key,'Asr')

  const cal=getMonthPrayerCalendar({'2026-11-01':{Fajr:true,Dhuhr:true,Asr:true,Maghrib:true,Isha:true}},2026,10)
  assert.equal(cal.cells.length,30)
  assert.equal(cal.cells[0].done,5)
})

test('Quran radio uses WORSHIP_META.radioStream and not radioUrl',()=>{
  assert.ok(WORSHIP_META.radioStream.startsWith('https://'))
  const w=readFileSync('src/components/Worship.jsx','utf8')
  assert.ok(w.includes('WORSHIP_META.radioStream'))
  assert.ok(!w.includes('WORSHIP_META.radioUrl'))
})

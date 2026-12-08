import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dueLiveNotice} from '../src/utils/liveNotices.js'

// Ahmed, 8 Dec, twice in the voice note: «حان الآن موعد أذان الفجر». The app said «حان الآن وقت صلاة الفجر» in the
// notification and the in-app alert, and the test button said «وقت أذان» — three strings, two wordings. His phrase
// is now the one everywhere, and each prayer says its own name.
const PRAYERS=[['Fajr','الفجر'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']]
const dateKey='2026-12-08', timezone='Africa/Cairo'
const timings={Fajr:'05:06',Sunrise:'06:39',Dhuhr:'11:47',Asr:'14:37',Maghrib:'16:55',Isha:'18:18'}

for(const [key,label] of PRAYERS){
  test(`the in-app alert for ${label} says its own name`,()=>{
    const at=new Date(`${dateKey}T${timings[key]}:00+02:00`).getTime()
    const notice=dueLiveNotice({now:new Date(at+60000),snapshot:{timezone,dateKey,timings},calendar:[],templates:[],prefs:{prayers:{}},seenKey:''})
    assert.ok(notice,'a notice is due in the minute a prayer comes in')
    assert.equal(notice.title,`حان الآن موعد أذان ${label}`)
  })
}

test('the scheduled notification uses the same phrase and the same five names',()=>{
  const src=readFileSync(new URL('../src/utils/notificationPrefs.js',import.meta.url),'utf8')
  assert.match(src,/title:`حان الآن موعد أذان \$\{label\}`/)
  for(const [,label] of PRAYERS) assert.ok(src.includes(`'${label}'`),`${label} is in the scheduled list`)
  assert.ok(!src.includes('حان الآن وقت صلاة'),'the old wording is gone')
  assert.ok(!/حان الآن وقت أذان/.test(src),'the test button no longer says وقت أذان')
})

test('nothing else in the app says the adhan at a different time in different words',()=>{
  const live=readFileSync(new URL('../src/utils/liveNotices.js',import.meta.url),'utf8')
  assert.ok(!live.includes('حان الآن وقت صلاة'),'the in-app alert uses the same phrase as the notification')
  for(const [,label] of PRAYERS) assert.ok(live.includes(`'${label}'`),`${label} is in the in-app list`)
})

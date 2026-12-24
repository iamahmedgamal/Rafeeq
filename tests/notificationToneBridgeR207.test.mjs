import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
// Do not keep Node alive for the production permission-dialog safety timer.
const realTimeout=globalThis.setTimeout
globalThis.setTimeout=(fn,ms,...args)=>{const timer=realTimeout(fn,ms,...args);if(ms===90000)timer.unref();return timer}
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}
globalThis.window={Capacitor:{isNativePlatform:()=>true},dispatchEvent:()=>{}}
const calls={channels:[],scheduled:[],cancelled:[]}
let denied=false,failOnce=false
globalThis.__tonePlugin={
 createChannel:async v=>calls.channels.push(v),deleteChannel:async()=>{},
 checkPermissions:async()=>({display:denied?'denied':'granted'}),requestPermissions:async()=>({display:denied?'denied':'granted'}),
 checkExactNotificationSetting:async()=>({exact_alarm:'granted'}),
 cancel:async v=>calls.cancelled.push(v),
 schedule:async v=>{if(failOnce){failOnce=false;throw Error('controlled exact scheduling rejection')}calls.scheduled.push(v)},
 getPending:async()=>({notifications:calls.scheduled.flatMap(v=>v.notifications)})
}
const load=async path=>{
 let source=readFileSync(new URL('../'+path,import.meta.url),'utf8')
 source=source.replace(/^import .*ANDROID_NOTIFICATION_BRAND.*$/m,"const ANDROID_NOTIFICATION_BRAND={smallIcon:'ic_stat_rafeeq',largeIcon:'ic_notification_rafeeq_large',iconColor:'#0F766E'}")
 source=source.replace(/^import .*readCachedPrayerSchedule.*$/m,'const readCachedPrayerSchedule=()=>({snapshot:null,calendar:[],rejectedLegacyGps:false})')
 source=source.replace(/^import .*localDateKey.*$/m,'const localDateKey=()=>{},prayerInstant=()=>{},upcomingPrayerDays=()=>[]')
 source=source.replace(/^import .*HEALTH_FEATURES.*$/m,'const HEALTH_FEATURES=true')
 source=source.replace(/^import .*LocalNotifications.*$/m,'const LocalNotifications=globalThis.__tonePlugin')
  source=source.replace(/^import .*dailyEvents.*$/m,'const buildDailyEvents=()=>[]')
  // 24 Dec 2026: the adhan body moved into src/data/adhanCopy.js so all four senders share one literal.
  source=source.replace(/^import .*adhanCopy.*$/m,"const ADHAN_ADVICE='حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.'")
 // reminders.js reads the tone table from notificationPrefs; a data: module cannot resolve a relative
 // import, so hand it the already-loaded module's table instead.
 source=source.replace(/^import \{ APP_TONES \}.*$/m,'const APP_TONES=globalThis.__APP_TONES')
 return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
}
const prefs=await load('src/utils/notificationPrefs.js')
globalThis.__APP_TONES=prefs.APP_TONES
const reminders=await load('src/utils/reminders.js')
const reset=()=>{store.clear();calls.channels=[];calls.scheduled=[];calls.cancelled=[];denied=false;failOnce=false}
test('the default app tone creates a sound-less channel, removed tones fall back to the phone default, and both vibration variants are scheduled by real reminder flow',async()=>{
 // Ahmed pruned tones 2-5 on Dec 2 2026, so only tone1 and tone6 still carry a sound file.
 reset()
 for(const id of ['default'])for(const vibration of [true,false]){
  store.set('rfq_notif_prefs',JSON.stringify({appTone:id,vibration}))
  const n=await reminders.syncGroup('fam',[{key:'controlled',title:'Local fixture',body:'Local fixture',at:new Date(Date.now()+60000)}])
  assert.equal(n,1);const notification=calls.scheduled.at(-1).notifications[0],expected=prefs.appToneChannelFor(id,vibration)
  assert.equal(notification.channelId,expected.id)
  const ch=calls.channels.find(c=>c.id===expected.id);assert.ok(ch);assert.ok(!ch.sound);assert.equal(ch.vibration,vibration)
 }
 assert.equal(calls.scheduled.length,2)
 // a device that still has a pruned tone saved must land on a channel that exists, not on the deleted one
 for(const pruned of ['tone1','tone2','tone5','tone6']){
  store.set('rfq_notif_prefs',JSON.stringify({appTone:pruned,vibration:true}))
  await reminders.syncGroup('fam',[{key:'controlled',title:'Local fixture',body:'Local fixture',at:new Date(Date.now()+60000)}])
  assert.equal(calls.scheduled.at(-1).notifications[0].channelId,'rafeeq_family_default_v2')
  assert.equal(calls.channels.some(c=>c.id==='rafeeq_family_tone_'+pruned.slice(4)+'_v7'),false)
 }
})
test('native prayer test queues matching raw sound and checks pending result; family test uses the phone default sound',async()=>{
 reset();store.set('rfq_notif_prefs',JSON.stringify({appTone:'tone6',vibration:false,adhanStyle:'voice'}))
 const result=await prefs.scheduleTestNotification();assert.equal(result.ok,true)
 const prayer=calls.scheduled.at(-1).notifications[0];assert.equal(prayer.channelId,'rafeeq_prayer_voice_fajr_v7_novib');assert.equal(prayer.sound,'prayer_fajr');assert.equal(prayer.schedule.allowWhileIdle,true)
 // 16 Dec 2026, Muse: the reminder trial is retired with the family/medication copy it demoed, so this pins the
 // family channel through the real reminder path (syncGroup) instead of through the deleted trial.
 assert.equal(typeof reminders.testReminder,'undefined')
 await reminders.syncGroup('fam',[{key:'fixture',title:'Local fixture',body:'Local fixture',at:new Date(Date.now()+60000)}])
 const family=calls.scheduled.at(-1).notifications[0];assert.equal(family.channelId,'rafeeq_family_default_v2_novib')
 assert.ok(calls.channels.some(c=>c.id===family.channelId&&!c.sound))
})
test('denied native permission schedules nothing and exact scheduling rejection falls back to an inexact schedule',async()=>{
 reset();denied=true;assert.equal((await prefs.scheduleTestNotification()).ok,false);assert.equal(calls.scheduled.length,0)
 denied=false;failOnce=true;store.set('rfq_notif_prefs',JSON.stringify({appTone:'tone2'}))
 await reminders.syncGroup('fam',[{key:'fixture',title:'Local fixture',body:'Local fixture',at:new Date(Date.now()+60000)}])
 assert.equal(calls.scheduled.length,1);assert.equal(calls.scheduled[0].notifications[0].schedule.allowWhileIdle,undefined)
})

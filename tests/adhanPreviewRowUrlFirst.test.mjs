import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The adhan preview in the audio section plays whatever is in the row the admin is editing. Before this
// test existed, the button always played the saved override (or the built-in file) and ignored the row,
// so the preview was lying about the thing it was previewing. Both halves are pinned here: the row wins,
// and a caller that passes no row still gets the old behaviour.
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}
globalThis.window={Capacitor:{isNativePlatform:()=>false},dispatchEvent:()=>{}}
const played=[]
globalThis.Audio=class{
  constructor(src){this.src=src;played.push(src)}
  play(){return Promise.resolve()}
  pause(){}
}
const load=async()=>{
  let source=readFileSync(new URL('../src/utils/notificationPrefs.js',import.meta.url),'utf8')
  source=source.replace(/^import .*readCachedPrayerSchedule.*$/m,'const readCachedPrayerSchedule=()=>({snapshot:null,calendar:[],rejectedLegacyGps:false})')
  source=source.replace(/^import .*HEALTH_FEATURES.*$/m,'const HEALTH_FEATURES=true')
  source=source.replace(/^import .*ANDROID_NOTIFICATION_BRAND.*$/m,"const ANDROID_NOTIFICATION_BRAND={smallIcon:'ic',largeIcon:'ic',iconColor:'#0F766E'}")
  source=source.replace(/^import .*prayerCalendar.*$/m,'const localDateKey=()=>{},prayerInstant=()=>{},upcomingPrayerDays=()=>[]')
  source=source.replace(/^import .*@capacitor\/local-notifications.*$/m,'const LocalNotifications={schedule:async()=>({}),cancel:async()=>({}),getPending:async()=>({notifications:[]}),checkPermissions:async()=>({display:\'granted\'}),requestPermissions:async()=>({display:\'granted\'}),createChannel:async()=>({})}')
  source=source.replace(/^import .*dailyEvents.*$/m,'const buildDailyEvents=()=>[]')
  // 24 Dec 2026: the adhan body moved into src/data/adhanCopy.js so all four senders share one literal.
  source=source.replace(/^import .*adhanCopy.*$/m,"const ADHAN_ADVICE='حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.'")
  return import('data:text/javascript;base64,'+Buffer.from(source,'utf8').toString('base64'))
}
const prefs=await load()

const setRemote=override=>store.set('rfq_remote_audio_cfg',JSON.stringify({prayerAudioOverrides:override}))
const reset=()=>{store.clear();played.length=0}

test('the row URL is tried before the saved remote override', async()=>{
  reset();setRemote({Fajr:'https://saved.example/fajr.mp3'})
  const result=await prefs.previewAdhanSound('cairo_abdulbasit','voice',undefined,'Fajr','https://row.example/fajr.mp3')
  assert.equal(result.ok,true)
  assert.equal(result.src,'https://row.example/fajr.mp3')
  assert.deepEqual(played,['https://row.example/fajr.mp3'],'the saved override is not played first')
})

test('a blank row falls through to the saved remote override, then to the built-in file', async()=>{
  reset();setRemote({Fajr:'https://saved.example/fajr.mp3'})
  const remote=await prefs.previewAdhanSound('cairo_abdulbasit','voice',undefined,'Fajr','   ')
  assert.equal(remote.src,'https://saved.example/fajr.mp3','whitespace in the row is not treated as a URL')
  reset()
  const builtIn=await prefs.previewAdhanSound('cairo_abdulbasit','voice',undefined,'Fajr')
  assert.equal(builtIn.ok,true)
  assert.match(builtIn.src,/prayer_fajr\.mp3$/)
})

test('a caller that passes no row keeps the old behaviour', async()=>{
  reset();setRemote({Fajr:'https://saved.example/fajr.mp3'})
  const result=await prefs.previewAdhanSound('cairo_abdulbasit','voice',undefined,'Fajr')
  assert.equal(result.src,'https://saved.example/fajr.mp3')
  const bare=await prefs.previewAdhanSound()
  assert.equal(bare.ok,true,'a caller with no arguments at all still previews the default prayer')
})

test('the audio section passes the row value into the preview', ()=>{
  // The section lives in src/Admin.jsx until it is extracted into src/admin/AdminAudio.jsx.
  const section=[new URL('../src/admin/AdminAudio.jsx',import.meta.url),new URL('../src/Admin.jsx',import.meta.url)]
    .filter(url=>{try{readFileSync(url);return true}catch{return false}})
  const admin=section.map(url=>readFileSync(url,'utf8')).join('\n')
  assert.match(admin,/previewAdhanSound\('cairo_abdulbasit','voice',undefined,pk,prayerAudioOverrides\[pk\]\)/,'the row input is what the button previews')
})

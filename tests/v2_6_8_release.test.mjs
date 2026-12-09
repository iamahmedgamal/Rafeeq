import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { normalizeCommunityTags } from '../src/utils/communityTags.js'
import { prayerInstant, upcomingPrayerDays, fetchPrayerCalendar } from '../src/utils/prayerCalendar.js'
import { APP_VERSION, APP_BUILD, APP_RELEASE_NOTES } from '../src/utils/updater.js'

const read = p => fs.readFileSync(p,'utf8')

test('current release: every manifest and cache agrees, with nonempty release notes', () => {
  const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json')),manifest=JSON.parse(read('public/version.json'))
  for(const source of [pkg,lock,lock.packages[''],manifest]) assert.equal(source.version,APP_VERSION)
  assert.equal(pkg.buildNumber,APP_BUILD)
  assert.equal(manifest.build,APP_BUILD)
  assert.equal(manifest.notes,APP_RELEASE_NOTES)
  assert.match(read('public/sw.js'),new RegExp(`rafeeq-v2_${APP_BUILD}-app`))
})

test('Hobby API budget is enforced on every file, not only non-underscore functions', async () => {
  const files=fs.readdirSync('api',{recursive:true}).filter(p=>fs.statSync('api/'+p).isFile())
  assert.equal(files.length,12)
  assert.ok(files.every(p=>!p.startsWith('_')))
  for(const file of files) assert.equal(typeof (await import('../api/'+file)).default,'function',file)
})

test('community tags reject invalid IDs, blank labels, duplicates and preserve valid IDs', () => {
  assert.deepEqual(normalizeCommunityTags([{id:'custom_1',label:'  نصيحة  '},{id:'custom_1',label:'نسخة'},{id:'../bad',label:'مرفوض'},{id:'empty',label:' '}]).map(({id,label})=>({id,label})),[{id:'custom_1',label:'نصيحة'}])
  assert.ok(normalizeCommunityTags(null).length>0)
  assert.ok(normalizeCommunityTags([{id:'invalid',label:''}]).length>0)
})

test('prayer instants respect Egypt winter and daylight-saving time independently of device timezone', () => {
  assert.equal(prayerInstant('2026-11-19','05:00','Africa/Cairo').toISOString(),'2026-11-19T03:00:00.000Z')
  assert.equal(prayerInstant('2026-07-19','05:00 (EEST)','Africa/Cairo').toISOString(),'2026-07-19T02:00:00.000Z')
  // A time may name the next day: above the polar circle in summer the sunset is after midnight, and the app
  // writes it 24:30 rather than pretend it happened a day early (utils/highLatitude.js). Past one day it is a
  // typo, not a time.
  assert.equal(prayerInstant('2026-11-19','24:30','Africa/Cairo').toISOString(),'2026-11-19T22:30:00.000Z')
  assert.equal(prayerInstant('2026-11-19','48:30'),null)
  assert.equal(prayerInstant('invalid','05:00'),null)
  assert.equal(prayerInstant('2026-11-19','05:00','Not/AZone'),null)
})

test('prayer schedule excludes expired days, sorts across months and bounds OS notifications to seven days', () => {
  const days=Array.from({length:12},(_,i)=>({dateKey:`2026-11-${String(i+17).padStart(2,'0')}`,timezone:'Africa/Cairo'})).reverse()
  const result=upcomingPrayerDays(days,new Date('2026-11-19T10:00:00Z'))
  assert.equal(result.length,7)
  assert.equal(result[0].dateKey,'2026-11-19')
  assert.equal(result.at(-1).dateKey,'2026-11-25')
})

test('prayer calendars fetch the current and following month, including year rollover', async () => {
  const original=globalThis.fetch,urls=[]
  globalThis.fetch=async url=>{urls.push(new URL(url));return {ok:true,json:async()=>({data:[{date:{gregorian:{date:'01-01-2027'}},meta:{timezone:'Africa/Cairo'},timings:{Fajr:'05:11'}}]})}}
  try {
    const result=await fetchPrayerCalendar({latitude:30,longitude:31},new Date('2026-12-20T10:00:00Z'))
    assert.equal(urls[0].searchParams.get('month'),'12')
    assert.equal(urls[1].searchParams.get('month'),'1')
    assert.equal(urls[1].searchParams.get('year'),'2027')
    assert.equal(result[0].dateKey,'2027-01-01')
    assert.equal(result[0].timings.Fajr,'05:11')
  } finally {globalThis.fetch=original}
})

test('dated prayer notifications remove old repeating alerts and never invent fallback Cairo times', () => {
  const source=read('src/utils/notificationPrefs.js')
  const prayer=source.slice(source.indexOf('export async function scheduleWorshipNotifications'),source.indexOf('export async function stopWorshipNotifications'))
  assert.ok(prayer.includes('prayerInstant(day.dateKey,day.timings?.[k],day.timezone)'))
  assert.ok(prayer.includes('schedule:{at,allowWhileIdle:true}'))
  assert.ok(prayer.includes('9101,9102,9103,9104,9105,9106'))
  assert.ok(!source.includes("Fajr: '04:52'"))
})

test('native save uses scoped storage, correct MIME, pending-file cleanup and an explicit legacy destination', () => {
  const source=read('android-src/eg/rafeeq/app/RafeeqSystemPlugin.java')
  for(const token of ['MediaStore.Downloads.EXTERNAL_CONTENT_URI','MediaStore.Downloads.MIME_TYPE','openOutputStream(uri)','delete(uri, null, null)','r.put("location", "app")']) assert.ok(source.includes(token),token)
  assert.ok(!source.includes('getExternalStoragePublicDirectory'))
})

test('widgets select dated tables and medication storage matches the Family page', () => {
  const source=read('src/utils/widgets.js'),native=read('android-src/eg/rafeeq/app/PrayerWidgetProvider.java')
  assert.ok(source.includes("getItem('rfq_fam_meds')"))
  assert.ok(source.includes('${nxt.label}'))
  assert.ok(!source.includes('${nxt.name}'))
  assert.ok(native.includes('day.optJSONObject("timings")'))
  assert.ok(native.includes('افتح رفيق لتحديث مواقيت اليوم'))
  assert.ok(!native.includes('" · -"'), 'countdown must never carry a minus sign')
  assert.ok(native.includes('"بعد "'))
  assert.ok(native.includes('(tomorrow ? nextDay : cal).clone()'), 'after Isha the target is tomorrow Fajr, so the difference is positive')
  const workflow=read('.github/workflows/android-apk.yml')
  for (const f of ["res/layout/wg_prayer_full.xml","res/layout/wg_prayer_compact.xml","res/layout/wg_dhikr_card.xml","res/xml/widget_prayer_info.xml"]) assert.ok(fs.existsSync("android-src/"+f), f)
  assert.ok(fs.readFileSync("android-src/res/xml/widget_prayer_info.xml","utf8").includes("previewLayout"))
  for (const k of ['Dhikr','Med']) assert.ok(read('android-src/eg/rafeeq/app/'+k+'WidgetProvider.java').includes('onAppWidgetOptionsChanged'), k)
})

test('production Android publication never silently substitutes a debug APK', () => {
  const workflow=read('.github/workflows/android-apk.yml')
  // Batch mode (2026-12-03): no push trigger — pushing to main must never rebuild
  // an inspected candidate; release builds are workflow_dispatch only.
  assert.doesNotMatch(workflow, /\n  push:\n/)
  assert.match(workflow, /- name: Test signed Android upgrade on emulator/)
  assert.match(workflow, /\n  publish:\n\s+if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch' && inputs\.publish == true && inputs\.verified_run != ''/)
  assert.match(workflow, /verify-release-evidence\.mjs run/)
  assert.match(workflow, /verify-release-evidence\.mjs native/)
  assert.doesNotMatch(workflow, /app-debug\.apk|app-release-unsigned\.apk/)
})

test('modal stack consumes Back once, closes only the top dialog and leaves app navigation untouched', async () => {
  const previous=globalThis.window,listeners=new Map(),states=[{rfqTab:'vault'}]
  const emit=type=>{let stopped=false;const event={key:'Escape',preventDefault(){},stopImmediatePropagation(){stopped=true}};for(const listener of listeners.get(type)||[]){listener(event);if(stopped)break}return stopped}
  globalThis.window={addEventListener(type,fn){listeners.set(type,[...(listeners.get(type)||[]),fn])},history:{get state(){return states.at(-1)},pushState(state){states.push(state)},back(){states.pop();queueMicrotask(()=>emit('popstate'))}}}
  try {
    const {registerModal,hasActiveModal,dismissActiveModal}=await import('../src/utils/modalStack.js?test')
    let first=0,second=0
    const a=registerModal(()=>first++),b=registerModal(()=>second++)
    assert.ok(hasActiveModal())
    assert.ok(dismissActiveModal());assert.equal(second,1);assert.equal(first,0)
    b();await new Promise(resolve=>queueMicrotask(resolve))
    assert.equal(first,0,'programmatic close must not close the underlying dialog')
    states.pop();assert.equal(emit('popstate'),true);assert.equal(first,1)
    a();assert.equal(hasActiveModal(),false)
    assert.equal(emit('popstate'),false)
  } finally {globalThis.window=previous}
})

import { feeShareLine } from '../src/utils/fees.js'
import { BUILTIN as __SVCS } from '../src/data/services.js'
test('shared service text never contains [object', () => {
  for (const s of __SVCS) {
    const lines = [...(s.fees || []), ...((s.variants || []).flatMap(v => v.fees || []))].map(feeShareLine)
    for (const l of lines) assert.ok(!l.includes('[object'), s.id)
  }
  assert.equal(feeShareLine({ label: 'رسم', price: 50 }), 'رسم 50 ج')
})

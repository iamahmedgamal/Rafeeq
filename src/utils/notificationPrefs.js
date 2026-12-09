import {readCachedPrayerSchedule} from './prayerSchedule.js'
import {HEALTH_FEATURES} from './features.js'
import { ANDROID_NOTIFICATION_BRAND } from './notificationBrand.js'
import { localDateKey, prayerInstant, upcomingPrayerDays } from './prayerCalendar.js'
import { LocalNotifications } from '@capacitor/local-notifications'
import { buildDailyEvents } from './dailyEvents.js'
const KEY='rfq_notif_prefs'
const REMOTE_AUDIO_KEY='rfq_remote_audio_cfg'
// How far ahead prayer, adhkar and fasting alerts are scheduled, on every app open. Thirty days is
// where the cached prayer calendar and Android's own ceiling meet: an app can hold about 500 pending
// alarms (AlarmManager throws past that), and this horizon keeps Rafeeq near 280 including the adhkar
// and fasting events. The prayer cache only carries the current and the next month in any case, so a
// longer horizon would schedule nothing extra.
export const PRAYER_HORIZON_DAYS=30
// Legacy channel IDs retained for migration/purge on upgrade: rafeeq_family_v1, rafeeq_prayer_voice_fajr_v4
export const LEGACY_NOTIFICATION_CHANNELS=[
  'rafeeq_family_v1',
  'rafeeq_prayer_voice_fajr_v4',
  'rafeeq_prayer_voice_dhuhr_v4',
  'rafeeq_prayer_voice_asr_v4',
  'rafeeq_prayer_voice_maghrib_v4',
  'rafeeq_prayer_voice_isha_v4',
  'rafeeq_prayer_voice_fajr_v6',
  'rafeeq_prayer_voice_dhuhr_v6',
  'rafeeq_prayer_voice_asr_v6',
  'rafeeq_prayer_voice_maghrib_v6',
  'rafeeq_prayer_voice_isha_v6',
  'rafeeq_prayer_voice_fajr_v5',
  'rafeeq_prayer_voice_dhuhr_v5',
  'rafeeq_prayer_voice_asr_v5',
  'rafeeq_prayer_voice_maghrib_v5',
  'rafeeq_prayer_voice_isha_v5',
  // tones 2-5 pruned (Ahmed, Dec 2 2026: keep 1 and 6, drop the look-alikes)
  'rafeeq_family_tone_2_v7', 'rafeeq_family_tone_2_v7_novib',
  'rafeeq_family_tone_3_v7', 'rafeeq_family_tone_3_v7_novib',
  'rafeeq_family_tone_4_v7', 'rafeeq_family_tone_4_v7_novib',
  'rafeeq_family_tone_5_v7', 'rafeeq_family_tone_5_v7_novib',
  // tones 1 and 6 removed 05/12/2026 (no custom tones ship; the phone's default sound is the default)
  'rafeeq_family_tone_1_v7', 'rafeeq_family_tone_1_v7_novib',
  'rafeeq_family_tone_6_v7', 'rafeeq_family_tone_6_v7_novib'
]

export const MUEZZINS=[]  // the old muezzin list is gone; the recordings below are the adhan list now

// The adhans the app can play. The picker, the plan and the native service all read this one list, so adding a
// recording is a row here and nothing else: `file` is a recording bundled in the app (public/audio/adhan/, copied
// into res/raw at build), `url` + `sha256` is one fetched the first time it is chosen, and `prayers` says which
// prayers a recording is for, because a Fajr adhan is not the same recording as the rest of the day.
export const ADHAN_NONE='none'
export const ADHAN_SOUNDS=[
  {id:'ahmed_al_imadi',label:'أذان أحمد العيمادي',labelEn:'Adhan — Ahmed Al-Imadi',file:'ahmed_al_imadi.ogg',seconds:178,prayers:'all'},
  {id:'mishary_afasy_fajr',label:'أذان مشاري العفاسي — الفجر',labelEn:'Adhan — Mishary Alafasy (Fajr)',file:'mishary_afasy_fajr.ogg',seconds:183,prayers:['Fajr']},
  // A dua is not a call to prayer: it is offered after the adhan, never as the sound of one. `afterOnly` keeps it
  // out of every prayer row, so nobody can set a 23 second dua to play at prayer time.
  {id:'dua_after_adhan',label:'دعاء بعد الأذان',labelEn:'Dua after the adhan',file:'dua_after_adhan.ogg',seconds:23,prayers:'all',afterOnly:true}
]
export const ADHAN_DIR='/audio/adhan/'
// Where the choice lives. Its own key on purpose: this is the one notification setting that travels to the account,
// and keeping it apart is what lets the sync carry the choice without carrying the rest of the notification prefs.
export const ADHAN_CHOICE_KEY='rfq_adhan_sound_v1'

// The plan writer is handed in by the app (utils/adhanPlan.js) instead of imported here: this module is loaded on
// its own by tests and by the notification health card, and the plan only matters where there is an Android side
// to hand it to.
let adhanPlanWriter=null
export function setAdhanPlanWriter(fn){adhanPlanWriter=typeof fn==='function'?fn:null}
// Asked before an adhan is allowed to replace the ordinary notification: the native side answers whether Android
// will wake the app on the minute. Defaults to false, so the notification stays until something proves the adhan
// can be played on time.
let adhanCapabilityReader=null
export function setAdhanCapabilityReader(fn){adhanCapabilityReader=typeof fn==='function'?fn:null}

export function adhanSoundById(id){return ADHAN_SOUNDS.find(s=>s&&s.id===id)||null}
export function adhanSoundAppliesTo(sound,prayerKey){
  if(!sound||sound.afterOnly)return false
  if(sound.prayers==='all')return true
  return Array.isArray(sound.prayers)&&sound.prayers.includes(prayerKey)
}
export function adhanSoundUrl(sound){return sound&&sound.file?ADHAN_DIR+sound.file:''}
// What the native service plays: a bundled recording by its resource name, a downloaded one by its path.
export function adhanNativeFile(sound){
  if(!sound)return ''
  if(sound.file)return 'raw:'+String(sound.file).replace(/\.[^.]+$/,'')
  return sound.path||''
}
// The sound chosen for one prayer: the prayer's own choice when it has one, otherwise the one chosen for all.
export function adhanSoundForPrayer(prefs,prayerKey){
  const per=prefs&&prefs.adhanPerPrayer&&typeof prefs.adhanPerPrayer==='object'?prefs.adhanPerPrayer:{}
  const own=adhanSoundById(per[prayerKey])
  if(own&&adhanSoundAppliesTo(own,prayerKey))return own
  const all=adhanSoundById(prefs&&prefs.adhanSound)
  return all&&adhanSoundAppliesTo(all,prayerKey)?all:null
}
export function sanitizeAdhanChoice(raw){
  const sound=ADHAN_SOUNDS.some(s=>s.id===raw?.sound&&!s.afterOnly)?raw.sound:ADHAN_NONE
  const per={}
  const given=raw&&raw.perPrayer&&typeof raw.perPrayer==='object'?raw.perPrayer:{}
  for(const key of Object.keys(PRAYER_VOICES)){
    if(ADHAN_SOUNDS.some(s=>s.id===given[key])&&adhanSoundAppliesTo(adhanSoundById(given[key]),key))per[key]=given[key]
  }
  return {sound,perPrayer:per}
}
export function readAdhanChoice(){
  try{return sanitizeAdhanChoice(JSON.parse(localStorage.getItem(ADHAN_CHOICE_KEY)||'null'))}catch{return {sound:ADHAN_NONE,perPrayer:{}}}
}
export function saveAdhanChoice(choice){
  try{localStorage.setItem(ADHAN_CHOICE_KEY,JSON.stringify(sanitizeAdhanChoice(choice)))}catch{}
}

export const PRAYER_VOICES={
  Fajr:{label:'الفجر',url:'/audio/prayer_fajr.mp3',raw:'prayer_fajr.mp3',channelId:'rafeeq_prayer_voice_fajr_v7'},
  Dhuhr:{label:'الظهر',url:'/audio/prayer_dhuhr.mp3',raw:'prayer_dhuhr.mp3',channelId:'rafeeq_prayer_voice_dhuhr_v7'},
  Asr:{label:'العصر',url:'/audio/prayer_asr.mp3',raw:'prayer_asr.mp3',channelId:'rafeeq_prayer_voice_asr_v7'},
  Maghrib:{label:'المغرب',url:'/audio/prayer_maghrib.mp3',raw:'prayer_maghrib.mp3',channelId:'rafeeq_prayer_voice_maghrib_v7'},
  Isha:{label:'العشاء',url:'/audio/prayer_isha.mp3',raw:'prayer_isha.mp3',channelId:'rafeeq_prayer_voice_isha_v7'}
}

export const APP_TONES=[
  {id:'default',label:'النغمة الافتراضية للموبايل',url:'',raw:'',channelId:'rafeeq_family_default_v2'}
]

// Dashboard-controlled limits for advice notifications. Prayer and the user's own reminders are
// never affected. Out-of-range or missing values fall back to the safe defaults.
const ADVICE_CATS=['smartAdhkar','smartFasting','smartServices','smartFamily','smartGeneral']
const ADVICE_CAT_DEFAULTS={smartAdhkar:'silent',smartFasting:'silent',smartServices:'off',smartFamily:'off',smartGeneral:'off'}
const HHMM=/^([01]\d|2[0-3]):[0-5]\d$/
export function sanitizeAdvicePolicy(raw){
  const n=Number(raw?.maxPerDay)
  const q=raw?.quiet&&typeof raw.quiet==='object'?raw.quiet:{}
  const cd=raw?.categoryDefaults&&typeof raw.categoryDefaults==='object'?raw.categoryDefaults:{}
  const categoryDefaults={}
  for(const c of ADVICE_CATS)categoryDefaults[c]=['sound','silent','off'].includes(cd[c])?cd[c]:ADVICE_CAT_DEFAULTS[c]
  return {
    enabled:raw?.enabled!==false,
    maxPerDay:Number.isInteger(n)&&n>=0&&n<=5?n:3,
    updateNotice:raw?.updateNotice!==false,
    // Default quiet hours for people who never set their own. A person's saved choice always wins.
    quiet:{enabled:q.enabled!==false,from:HHMM.test(q.from||'')?q.from:'23:00',to:HHMM.test(q.to||'')?q.to:'06:30'},
    // Default state of each advice category for people who never chose. A person's saved choice always wins.
    categoryDefaults,
    // Optional text of the update notice; {version} is replaced. Plain text only, 100 characters at most.
    updateText:typeof raw?.updateText==='string'?raw.updateText.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,100):''
  }
}
export const ADVICE_CATEGORIES=ADVICE_CATS
export function getAdvicePolicy(){return sanitizeAdvicePolicy(getRemoteAudioConfig().advicePolicy)}

export function getRemoteAudioConfig(){
  try{return JSON.parse(localStorage.getItem(REMOTE_AUDIO_KEY)||'{}')||{}}catch{return {}}
}

export function syncRemoteAudioConfig(cfg){
  if(!cfg)return
  try{
    const next={
      defaultPrayerStyle:cfg.defaultPrayerStyle||'',
      defaultAppTone:cfg.defaultAppTone||'',
      prayerAudioOverrides:cfg.prayerAudioOverrides||{},
      toneOverrides:cfg.toneOverrides||{
      },
      disabledTones:Array.isArray(cfg.disabledTones)?cfg.disabledTones:[],
      advicePolicy:sanitizeAdvicePolicy(cfg.advicePolicy)
    }
    localStorage.setItem(REMOTE_AUDIO_KEY,JSON.stringify(next))
  }catch{}
}

// Android plays a channel's sound, so each selectable sound gets its own channel.
const withVibSuffix=(id,vib=true)=>vib?id:`${id}_novib`

export function adhanChannelFor(muezzinId,style='voice',prayerKey='Fajr',vib=true){
  if(style==='silent')return {id:withVibSuffix('rafeeq_adhan_silent_v3',vib),sound:undefined}
  const pv=PRAYER_VOICES[prayerKey]||PRAYER_VOICES.Fajr
  // The channel id carries the version; the sound field must be a bare resource name: on API 24-25 there are
  // no channels, so this string is what the notification itself uses, and 'prayer_fajr.mp3' is not a resource.
  return {id:withVibSuffix(pv.channelId,vib),sound:String(pv.raw||'').replace(/\.mp3$/i,'')}
}

/** Channel for general/family app notifications; respects default system tone. */
export function appToneChannelFor(toneId='default',vib=true){
  const t=APP_TONES.find(x=>x.id===toneId)||APP_TONES.find(x=>x.id==='default')||APP_TONES[0]
  if(!t||t.id==='default'||!t.raw)return {id:withVibSuffix('rafeeq_family_default_v2',vib),sound:undefined}
  return {id:withVibSuffix(t.channelId,vib),sound:String(t.raw||'').replace(/\.mp3$/i,'')}
}

export const ADHAN_STYLES=[
  {id:'voice',label:'تنبيه صوتي باسم الصلاة'},
  {id:'silent',label:'تنبيه صامت'}
]

export const SMART_NOTIF_CATEGORIES=[
  {key:'smartAdhkar',label:'أذكار الصباح والمساء والنوم والجمعة',sub:'تذكير يومي بأذكار الصباح والمساء والنوم وسورة الكهف'},
  {key:'smartFasting',label:'صيام الاثنين والخميس والأيام البيض',sub:'تذكير ليلة الصيام بفضل صيام التطوع'},
  ...(HEALTH_FEATURES?[{key:'smartFamily',label:'نصائح تربوية وصحة الأسرة والأطفال',sub:'إرشادات يومية لصحة طفلك والأسرة'}]:[]),
  {key:'smartServices',label:'تذكيرات المصالح والفواتير والخدمات',sub:'قراءة العداد وتجديد الأوراق الرسمية'},
  {key:'smartGeneral',label:'إشعارات عامة وتربوية ودينية',sub:'رسائل تحفيزية وأدعية مختارة من رفيق'}
]

export const DEFAULT_SMART_TEMPLATES=[
  {id:'adhkar_morning',cat:'smartAdhkar',enabled:true,hour:7,minute:30,weekday:0,prayerAnchor:'Fajr',title:'🌅 أذكار الصباح — نور وبركة ليومك',body:'ابدأ يومك بذكر الله وطمأنينة القلب (اضغط لفتح أذكار الصباح مباشرة).',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'أذكار الصباح'}},
  {id:'adhkar_evening',cat:'smartAdhkar',enabled:true,hour:16,minute:30,weekday:0,prayerAnchor:'Maghrib',title:'🌇 أذكار المساء — حصنك في مسائك',body:'ختام النهار بذكر الله راحة وسكينة (اضغط لفتح أذكار المساء).',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'أذكار المساء'}},
  {id:'adhkar_sleep',cat:'smartAdhkar',enabled:false,hour:22,minute:30,weekday:0,title:'🌙 أذكار قبل النوم والملك',body:'اختم يومك بأذكار النوم والوضوء قبل المنام.',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'أذكار النوم والاستيقاظ'}},
  {id:'fasting_mon',cat:'smartFasting',enabled:true,hour:20,minute:30,weekday:1,title:'🌿 تذكير بصيام غدٍ الاثنين',body:'غداً الاثنين يوم تُعرض فيه الأعمال على الله، هنيئاً للصائمين.',targetTab:'worship',worshipIntent:{sub:'prayers'}},
  {id:'fasting_thu',cat:'smartFasting',enabled:true,hour:20,minute:30,weekday:4,title:'🌿 تذكير بصيام غدٍ الخميس',body:'غداً الخميس سنة نبوية مباركة في الصيام، نذكّرك بنيّة الصيام والسحور.',targetTab:'worship',worshipIntent:{sub:'prayers'}},
  {id:'friday_kahf',cat:'smartAdhkar',enabled:true,hour:9,minute:30,weekday:6,title:'📖 جمعة مباركة — نور سورة الكهف',body:'من قرأ سورة الكهف يوم الجمعة أضاء له من النور ما بين الجمعتين (اضغط لفتح ص 293).',targetTab:'worship',worshipIntent:{sub:'quran',page:293}},
  // No adhkar category here: ADHKAR_CATS has no salawat set, and the press must not land on a
  // category the notice never names (it opened «الاستخارة وأدعية الحاجة والفرج» while the words say
  // salawat and du'a). With no intent the press opens the worship section itself, and the notice's
  // own words stay exactly as they are (Ahmed's call, 09/12/2026: no new religious content).
  {id:'friday_salawat',cat:'smartGeneral',enabled:true,hour:15,minute:30,weekday:6,title:'✨ ساعة استجابة يوم الجمعة',body:'أكثروا من الصلاة على النبي ﷺ والدعاء في آخر ساعة من عصر الجمعة.',targetTab:'worship'},
  ...(HEALTH_FEATURES?[{id:'family_daily_tip',cat:'smartFamily',enabled:true,hour:13,minute:0,weekday:0,title:'👨‍👩‍👧 نصيحة رفيق التربوية والصحية',body:'متابعة جدول تطعيمات ونمو طفلك وشرب الماء بانتظام يحميه ويقوّي مناعته.',targetTab:'family'}]:[]),
  {id:'services_tip',cat:'smartServices',enabled:true,hour:18,minute:0,weekday:0,title:'📋 خدماتك وفواتيرك بدون طوابير',body:'راجع خطوات وأوراق المصالح الحكومية أو احسب فاتورة الكهرباء والمياه من رفيق.',targetTab:'services'}
]

export const DEFAULT_NOTIF_PREFS={
  prayers:{Fajr:'adhan',Dhuhr:'adhan',Asr:'adhan',Maghrib:'adhan',Isha:'adhan'},
  adhanStyle:'voice',
  adhanSound:ADHAN_NONE,
  adhanPerPrayer:{},
  muezzin:'cairo_abdulbasit',
  appTone:'default',
  vibration:true,
  fasting:true,
  family:true,
  general:true,
  renewalReminders:false,
  smartAdhkar:'silent',
  smartFasting:'silent',
  smartFamily:'off',
  smartServices:'off',
  smartGeneral:'off',
  quietHours:{enabled:true,from:'23:00',to:'06:30'}
}

// Reminders the user sets up himself (medicine, vaccines, documents) and prayer times are never
// limited by these rules. Advice, tips and promotions are opt-in, capped per day and held back
// during quiet hours.
export const MAX_ADVICE_PER_DAY=3
const ADVICE_PRIORITY={smartAdhkar:1,smartFasting:2,smartServices:3,smartFamily:4,smartGeneral:5}

// Which advice templates stay scheduled. Rank each template against the others that fire on
// the same weekdays and keep it only if it is inside the daily cap on all of its days.
export function pickAdviceTemplates(list,max=getAdvicePolicy().maxPerDay){
  const rows=list.map((tpl,idx)=>({tpl,idx,pr:ADVICE_PRIORITY[tpl?.cat||'smartGeneral']||5,days:Number(tpl?.weekday)>=1&&Number(tpl?.weekday)<=7?[Number(tpl.weekday)]:[1,2,3,4,5,6,7]}))
  const keep=new Set()
  for(const r of rows){
    const ok=r.days.every(d=>{
      const day=rows.filter(o=>o.days.includes(d)).sort((a,b)=>a.pr-b.pr||a.idx-b.idx)
      return day.indexOf(r)<max
    })
    if(ok)keep.add(r.idx)
  }
  return list.filter((_,i)=>keep.has(i))
}

const NOTIF_MIGRATION_KEY='rfq_notif_migrated_v2_10'
// One time, on first launch of this version: advice categories become opt-in again.
// Prayer settings and the user's own reminders are left as they were.
function migrateNotifPrefs(p){
  try{
    if(localStorage.getItem(NOTIF_MIGRATION_KEY))return p
    localStorage.setItem(NOTIF_MIGRATION_KEY,'1')
    const next={...p,smartFamily:'off',smartServices:'off',smartGeneral:'off',quietHours:p.quietHours||DEFAULT_NOTIF_PREFS.quietHours}
    localStorage.setItem(KEY,JSON.stringify(next))
    return next
  }catch{return p}
}

function adviceDefaultsFromPolicy(){
  const pol=getAdvicePolicy()
  return {quietHours:pol.quiet,...pol.categoryDefaults}
}

export function getNotifPrefs(){
  const remote=getRemoteAudioConfig()
  const defStyle=remote.defaultPrayerStyle==='silent'?'silent':'voice'
  const defTone=APP_TONES.some(t=>t.id===remote.defaultAppTone)?remote.defaultAppTone:'default'
  try{
    const raw=localStorage.getItem(KEY)
    if(!raw){
      // Nothing saved on this device yet, but the account may carry an adhan from before a reinstall.
      const restored=readAdhanChoice()
      return {...DEFAULT_NOTIF_PREFS,...adviceDefaultsFromPolicy(),adhanStyle:defStyle,appTone:defTone,adhanSound:restored.sound,adhanPerPrayer:restored.perPrayer}
    }
    const p=migrateNotifPrefs(JSON.parse(raw))
    const style=p.adhanStyle==='silent'?'silent':'voice'
    const tone=APP_TONES.some(t=>t.id===p.appTone)?p.appTone:defTone
    const choice=readAdhanChoice()
    return{
      prayers:{...DEFAULT_NOTIF_PREFS.prayers,...(p.prayers||{})},
      adhanStyle:style,
      adhanSound:choice.sound,
      adhanPerPrayer:choice.perPrayer,
      muezzin:p.muezzin||'cairo_abdulbasit',
      appTone:tone,
      vibration:p.vibration!==undefined?!!p.vibration:true,
      fasting:p.fasting!==undefined?!!p.fasting:true,
      family:p.family!==undefined?!!p.family:true,
      general:p.general!==undefined?!!p.general:true,
      renewalReminders:p.renewalReminders===true,
      quietHours:p.quietHours&&typeof p.quietHours==='object'?p.quietHours:adviceDefaultsFromPolicy().quietHours,
      smartAdhkar:['sound','silent','off'].includes(p.smartAdhkar)?p.smartAdhkar:getAdvicePolicy().categoryDefaults.smartAdhkar,
      smartFasting:['sound','silent','off'].includes(p.smartFasting)?p.smartFasting:(p.fasting===false?'off':getAdvicePolicy().categoryDefaults.smartFasting),
      smartFamily:['sound','silent','off'].includes(p.smartFamily)?p.smartFamily:getAdvicePolicy().categoryDefaults.smartFamily,
      smartServices:['sound','silent','off'].includes(p.smartServices)?p.smartServices:getAdvicePolicy().categoryDefaults.smartServices,
      smartGeneral:['sound','silent','off'].includes(p.smartGeneral)?p.smartGeneral:getAdvicePolicy().categoryDefaults.smartGeneral
    }
  }catch{
    return {...DEFAULT_NOTIF_PREFS,adhanStyle:defStyle,appTone:defTone}
  }
}

export function saveNotifPrefs(prefs){
  try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}
  // The chosen adhan keeps its own key, which is the one the account carries (utils/userSync.js). Writing it here
  // means every path that saves a notification preference saves the choice with it.
  if(prefs&&(prefs.adhanSound!==undefined||prefs.adhanPerPrayer!==undefined)){
    saveAdhanChoice({sound:prefs.adhanSound,perPrayer:prefs.adhanPerPrayer})
  }
  if(typeof window!=='undefined')window.dispatchEvent(new Event('rfq_notification_prefs'))
}

let previewAudio=null
let previewTimer=null
export function stopAdhanPreview(){
  try{if(previewTimer){clearTimeout(previewTimer);previewTimer=null}}catch{}
  try{if(previewAudio){previewAudio.pause();previewAudio.currentTime=0;previewAudio=null}}catch{}
}


function playWebAudioFallback(freqs = [523.25, 659.25, 783.99], dur = 0.22) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return false
    const ctx = new Ctx()
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * dur)
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * dur + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (idx + 1) * dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + idx * dur)
      osc.stop(ctx.currentTime + (idx + 1) * dur + 0.02)
    })
    return true
  } catch {
    return false
  }
}

export async function previewAdhanSound(muezzinId='cairo_abdulbasit',style='voice',onEnded,prayerKey='Fajr',overrideUrl='',maxSeconds=0){
  stopAdhanPreview()
  if(style==='silent')return {ok:false,reason:'silent'}
  const remote=getRemoteAudioConfig()
  const pv=PRAYER_VOICES[prayerKey]||PRAYER_VOICES.Fajr
  const candidates=[String(overrideUrl||'').trim(),remote?.prayerAudioOverrides?.[prayerKey],pv.url].filter(Boolean)
  for(const src of candidates){
    try{
      const audio=new Audio(src)
      previewAudio=audio
      audio.onended=()=>{stopAdhanPreview();if(onEnded)onEnded()}
      await audio.play()
      // A preview of a three minute recording is a sample, not the recording: it is cut here so the person can
      // hear what they are choosing without waiting out the whole adhan.
      const cap=Number(maxSeconds)>0?Math.min(Number(maxSeconds),60):0
      if(cap)previewTimer=setTimeout(()=>{stopAdhanPreview();if(onEnded)onEnded()},cap*1000)
      return {ok:true,src}
    }catch{}
  }
  const synthOk=playWebAudioFallback([440,554.37,659.25,554.37,440],0.28)
  if(synthOk){
    previewTimer=setTimeout(()=>{stopAdhanPreview();if(onEnded)onEnded()},1500)
    return {ok:true,fallback:true}
  }
  stopAdhanPreview()
  return {ok:false,reason:'play_error'}
}

export async function previewRafeeqChime(toneId='default'){
  stopAdhanPreview()
  const remote=getRemoteAudioConfig()
  const t=APP_TONES.find(x=>x.id===toneId)||APP_TONES[0]
  const src=remote?.toneOverrides?.[t.id]||t.url||''
  try{
    const a=new Audio(src)
    previewAudio=a
    a.onended=()=>{stopAdhanPreview()}
    await a.play()
    return true
  }catch{
    return playWebAudioFallback([587.33,783.99,987.77],0.18)
  }
}

export async function getNotificationPermissionState(){
  if(typeof window==='undefined')return 'unsupported'
  if(window.Capacitor?.isNativePlatform?.()){
    const ln=getLN()
    if(!ln)return 'unsupported'
    try{return (await ln.checkPermissions())?.display||'unknown'}catch{return 'unknown'}
  }
  return 'Notification' in window?Notification.permission:'unsupported'
}

export async function requestAllNotificationPermissions(){
  const ln=getLN()
  const isNat=!!(window.Capacitor?.isNativePlatform?.())
  if(isNat&&ln){
    try{
      let perm=await ln.checkPermissions().catch(()=>({}))
      if(perm?.display!=='granted'){
        // the system dialog waits for the user; the cap only protects against a bridge that never answers
        perm=await Promise.race([ln.requestPermissions(),new Promise(r=>setTimeout(()=>r({display:'timeout'}),90000))])
      }
      if(perm?.display==='timeout')return {ok:false,state:'error',msg:'أندرويد مردّش على طلب الإذن. افتح إعدادات الإشعارات وفعّلها يدوي.'}
      if(perm?.display!=='granted'){
        return {ok:false,state:'denied',msg:'أندرويد مش هيظهر طلب الإذن تاني لأنه اترفض قبل كده. اضغط «افتح إعدادات الإشعارات» وفعّلها من هناك.'}
      }
      await ensureAdhanChannel(ln)
      return {ok:true,state:'granted',msg:'تم تفعيل إشعارات وقنوات صوت رفيق بنجاح ✓'}
    }catch(e){
      return {ok:false,state:'error',msg:'تعذر طلب صلاحية الإشعارات: '+(e?.message||'')}
    }
  }
  if(typeof window!=='undefined'&&'Notification' in window){
    if(window.isSecureContext===false)return {ok:false,state:'insecure',msg:'لازم تفتح رفيق من رابط HTTPS آمن علشان المتصفح يسمح بالإشعارات.'}
    let p=Notification.permission
    if(p==='default')p=await Notification.requestPermission()
    return p==='granted'
      ? {ok:true,state:'granted',msg:'تم تفعيل إشعارات المتصفح بنجاح ✓'}
      : {ok:false,state:p,msg:'الإشعارات مقفولة من إعدادات المتصفح.'}
  }
  return {ok:false,state:'unsupported',msg:'جهازك لا يدعم الإشعارات حالياً.'}
}

// IMPORTANT: a Capacitor plugin object is a Proxy that answers *every* property, including `then`.
// Returning it from an async function or `await`-ing it makes JS treat it as a promise and wait
// forever on Android. So the plugin is imported statically and handed out synchronously — never awaited.
function getLN(){return LocalNotifications}

async function ensureAdhanChannel(ln){
  try{
    for(const oldId of LEGACY_NOTIFICATION_CHANNELS){
      try{await ln.deleteChannel?.({id:oldId})}catch{}
    }
    for(const vib of [true,false]){
      const sfx=vib?'':' (بدون هزاز)'
      await ln.createChannel({id:withVibSuffix('rafeeq_adhan_silent_v3',vib),name:`تنبيهات الصلاة الصامتة${sfx}`,description:'تنبيهات مواقيت الصلاة بدون صوت',importance:5,visibility:1,vibration:vib}).catch(()=>{})
      for(const [,pv] of Object.entries(PRAYER_VOICES)){
        await ln.createChannel({id:withVibSuffix(pv.channelId,vib),name:`تنبيه صلاة ${pv.label}${sfx}`,description:`تنبيه صوتي لوقت صلاة ${pv.label}`,importance:5,visibility:1,sound:String(pv.raw||'').replace(/\.mp3$/i,''),vibration:vib}).catch(()=>{})
      }
      for(const t of APP_TONES){
        if(!t.raw){
          await ln.createChannel({id:withVibSuffix(t.channelId,vib),name:`إشعارات رفيق (افتراضي)${sfx}`,description:'يستخدم نغمة النظام الافتراضية',importance:4,visibility:1,vibration:vib}).catch(()=>{})
        }else{
          await ln.createChannel({id:withVibSuffix(t.channelId,vib),name:`نغمة رفيق — ${t.label}${sfx}`,description:'نغمة إشعارات التطبيق والعائلة',importance:4,visibility:1,sound:String(t.raw||'').replace(/\.mp3$/i,''),vibration:vib}).catch(()=>{})
        }
      }
    }
  }catch{}
}

export async function scheduleTestNotification(delaySec=5){
  const delayMs=Math.max(5,Math.min(120,Number(delaySec)||5))*1000
  const ln=getLN()
  const isNative=!!(window.Capacitor?.isNativePlatform?.())
  if(isNative&&ln){
    try{
      const access=await requestAllNotificationPermissions()
      if(!access.ok)return {ok:false,msg:access.msg||'الإذن مقفول — فعّل الإشعارات من إعدادات الموبايل.'}
      await ensureAdhanChannel(ln)
      const prefs=getNotifPrefs()
      const vib=prefs.vibration!==false
      const ch=adhanChannelFor(prefs.muezzin,prefs.adhanStyle,'Fajr',vib)
      let canExact=true
      try{const ex=await ln.checkExactNotificationSetting?.();if(ex&&ex.exact_alarm&&ex.exact_alarm!=='granted')canExact=false}catch{}
      await ln.cancel({notifications:[{id:9999}]}).catch(()=>{})
      const notifObj={
        id:9999,
        ...ANDROID_NOTIFICATION_BRAND,channelId:ch.id,
        title:'تجربة تنبيه الصلاة — رفيق',
        body:prefs.adhanStyle==='silent'?'تنبيه صامت شغّال بنجاح!':'حان الآن موعد أذان الفجر — التنبيهات شغّالة بنجاح!',
        schedule:canExact?{at:new Date(Date.now()+delayMs),allowWhileIdle:true}:{at:new Date(Date.now()+delayMs)},
        sound:prefs.adhanStyle==='silent'?undefined:String(ch.sound||'').replace(/\.mp3$/i,'')
      }
      try{await ln.schedule({notifications:[notifObj]})}catch{await ln.schedule({notifications:[{...notifObj,schedule:{at:new Date(Date.now()+5000)}}]})}
      let queued=true
      try{const pend=await ln.getPending();queued=(pend?.notifications||[]).some(n=>Number(n.id)===9999)}catch{}
      if(!queued)return {ok:false,msg:'أندرويد رفض جدولة التنبيه. افتح إعدادات الإشعارات واتأكد إن قناة «تنبيه صلاة» مش مقفولة.'}
      if(!canExact)return {ok:false,needsExact:true,msg:'التنبيه اتجدول، بس أندرويد ممكن يأخره دقايق لأن «المنبهات والتذكيرات» مقفولة لرفيق. فعّلها عشان الأذان يوصل في وقتهه بالظبط.'}
      return {ok:true,msg:'تم جدولة تنبيه الصلاة. اقفل الشاشة وهيوصلك خلال '+(delayMs>=60000?'دقيقة':'5 ثواني')+'.'}
    }catch(e){return {ok:false,msg:'تعذر جدولة الاختبار: '+(e?.message||'')}}
  }
  if(!('Notification' in window))return {ok:false,msg:'المتصفح لا يدعم الإشعارات.'}
  if(window.isSecureContext===false)return {ok:false,msg:'لازم تفتح رفيق من رابط HTTPS آمن علشان المتصفح يسمح بالإشعارات.'}
  let p=Notification.permission
  if(p==='default')p=await Notification.requestPermission()
  if(p!=='granted')return {ok:false,msg:'الإذن مقفول من إعدادات المتصفح.'}
  setTimeout(()=>{
    try{new Notification('تجربة تنبيه رفيق',{body:'التنبيهات شغالة بنجاح على جهازك!',dir:'rtl',lang:'ar'})}catch{}
  },5000)
  return {ok:true,msg:'سيصلك تنبيه التجربة خلال 5 ثواني.'}
}

let prayerNotificationUpdate=Promise.resolve()

export async function scheduleWorshipNotifications(timings,calendar=[],snapshot={}){
  prayerNotificationUpdate=prayerNotificationUpdate.then(()=>writeWorshipNotifications(timings,calendar,snapshot))
  return prayerNotificationUpdate
}

// Slots: the five prayers per day for PRAYER_HORIZON_DAYS (10000+), the adhkar and fasting events for
// the same days (9400+ and 9500+), the single-day prayer slots, and the 9200 block older builds used.
const prayerNotificationIds=[9101,9102,9103,9104,9105,9106,...Array.from({length:35},(_,i)=>9200+i),...Array.from({length:60},(_,i)=>9400+i),...Array.from({length:61},(_,i)=>9500+i),...Array.from({length:150},(_,i)=>10000+i)]
// True once the morning and evening adhkar reminders were scheduled on the prayer they follow.
// While it is false the fixed-hour templates keep firing, so a device that cannot take the
// anchored ones still gets its reminders.
let adhkarAnchoredScheduled=false
// True once the fasting reminder is driven by the day itself (utils/dailyEvents.js). While it is
// false the older Monday/Thursday templates keep firing.
let fastingEventsScheduled=false

async function writeWorshipNotifications(timings,calendar,snapshot){
  const ln=getLN()
  adhkarAnchoredScheduled=false
  fastingEventsScheduled=false
  if(!ln||!timings)return false
  try{
    const perm=await ln.checkPermissions()
    if(perm?.display!=='granted')return false
    await ensureAdhanChannel(ln)
    const prefs=getNotifPrefs()
    // An adhan stands in for the ordinary notification only when the system will wake the app on the minute. If
    // the exact-alarm exemption is missing the alarm may land an hour late, so that prayer keeps its normal
    // notification: a prayer that reaches the person late is worse than one that reaches them on time.
    let canCover=false
    try{if(adhanCapabilityReader)canCover=!!(await adhanCapabilityReader())}catch{}
    await ln.cancel({notifications:prayerNotificationIds.map(id=>({id}))}).catch(()=>{})

    const map=[['Fajr','الفجر',9101],['Dhuhr','الظهر',9102],['Asr','العصر',9103],['Maghrib','المغرب',9104],['Isha','العشاء',9105]]
    const notifs=[]
    const timezone=snapshot.timezone||'Africa/Cairo'
    const dateKey=snapshot.dateKey||localDateKey(new Date(),timezone)
    const days=upcomingPrayerDays(calendar.length?calendar:[{dateKey,timings,timezone}],new Date(),PRAYER_HORIZON_DAYS)
      // A day whose times cannot be stood behind is never scheduled: no alert is better than an alert at a time
      // nobody can vouch for (highLatitude.js marks those days).
      .filter(day=>!day.timeWarning)
    // How far this scheduling reaches. The native plan (utils/adhanPlan.js) only covers what is past it, so a
    // phone that opens the app every day never gets two alerts for one prayer.
    let coveredUntil=0
    for(const [dayIndex,day] of days.entries())for(const [prayerIndex,[k,label]] of map.entries()){
      const mode=prefs.prayers?.[k]||'adhan'
      if(mode==='off')continue
      const at=prayerInstant(day.dateKey,day.timings?.[k],day.timezone)
      if(!at||at<=new Date())continue
      // An adhan is a recording of up to three minutes and cannot come out of a notification channel. The audio
      // service plays it and posts its own card, so nothing is scheduled here for that prayer at all.
      if(mode==='adhan'&&adhanSoundForPrayer(prefs,k)&&canCover)continue
      coveredUntil=Math.max(coveredUntil,at.getTime())
      const vib=prefs.vibration!==false
      const useSound=mode==='adhan'&&prefs.adhanStyle!=='silent'
      const ch=useSound?adhanChannelFor(prefs.muezzin,prefs.adhanStyle,k,vib):{id:withVibSuffix('rafeeq_adhan_silent_v3',vib),sound:undefined}
      notifs.push({
        id:10000+dayIndex*5+prayerIndex,
        ...ANDROID_NOTIFICATION_BRAND,channelId:ch.id,
        title:`حان الآن موعد أذان ${label}`,
        body:'حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.',
        schedule:{at,allowWhileIdle:true},
        sound:ch.sound,
        extra: { targetTab: 'worship' }
      })
    }
    // Worship reminders that follow a real event. One builder (utils/dailyEvents.js) decides what is
    // true about a day: the adhkar wait for the prayer to be prayed, and the fasting reminder goes out
    // only on the night before a day that is actually a fast. The fixed-hour templates stay as the
    // fallback for a device that cannot establish the Hijri date.
    const smartMode=prefs.smartAdhkar||'off'
    const fastingMode=prefs.smartFasting||'off'
    const policy=getAdvicePolicy()
    let templates=DEFAULT_SMART_TEMPLATES
    try{const cached=JSON.parse(localStorage.getItem('rfq_smart_templates')||'null');if(Array.isArray(cached)&&cached.length)templates=cached}catch{}
    const built=buildDailyEvents({days,calendar,snapshot:{...snapshot,timezone},templates:templates.filter(t=>t&&t.enabled!==false&&t.prayerAnchor),now:new Date()})
    fastingEventsScheduled=policy.enabled&&built.usable
    const vibAdvice=prefs.vibration!==false
    if(policy.enabled&&smartMode!=='off'){
      const adhkarCh=smartMode==='silent'?{id:withVibSuffix('rafeeq_adhan_silent_v3',vibAdvice),sound:undefined}:appToneChannelFor(prefs.appTone||'default',vibAdvice)
      let anchored=0
      for(const ev of built.events.filter(e=>e.slot==='adhkarMorning'||e.slot==='adhkarEvening')){
        notifs.push({
          id:9400+ev.dayIndex*2+(ev.slot==='adhkarEvening'?1:0),
          ...ANDROID_NOTIFICATION_BRAND,channelId:adhkarCh.id,
          title:ev.title||'رفيق',
          body:ev.body||'',
          schedule:{at:ev.at,allowWhileIdle:true},
          sound:adhkarCh.sound,
          extra:ev.extra||{targetTab:'worship'}
        })
        anchored++
      }
      adhkarAnchoredScheduled=anchored>0
    }
    if(fastingEventsScheduled&&fastingMode!=='off'&&!isWithinQuietHours(21,0,prefs.quietHours)){
      const fastCh=fastingMode==='silent'?{id:withVibSuffix('rafeeq_adhan_silent_v3',vibAdvice),sound:undefined}:appToneChannelFor(prefs.appTone||'default',vibAdvice)
      for(const ev of built.events.filter(e=>e.slot==='fasting')){
        notifs.push({
          id:9500+ev.dayIndex,
          ...ANDROID_NOTIFICATION_BRAND,channelId:fastCh.id,
          title:ev.title||'رفيق',
          body:ev.body||'',
          schedule:{at:ev.at,allowWhileIdle:true},
          sound:fastCh.sound,
          extra:{targetTab:'worship'}
        })
      }
    }
    // id 9106 (a nightly repeating fasting notice) is only cancelled now; Monday/Thursday reminders come from the smart templates
    if(notifs.length){
      try{await ln.schedule({notifications:notifs})}
      catch{await ln.schedule({notifications:notifs.map(n=>({...n,schedule:{...n.schedule,allowWhileIdle:false}}))})}
    }
    // The plan the native side keeps: every adhan from today, and every ordinary alert past what was just
    // scheduled. This is what keeps the alerts arriving after a month without opening the app.
    try{if(adhanPlanWriter)await adhanPlanWriter({prefs,days,coveredUntil,allowAdhan:canCover})}catch{}
    return true
  }catch{return false}
}

export async function stopWorshipNotifications(){
  prayerNotificationUpdate=prayerNotificationUpdate.then(async()=>{
    const ln=getLN()
    if(!ln)return false
    try{await ln.cancel({notifications:prayerNotificationIds.map(id=>({id}))});return true}catch{return false}
  })
  return prayerNotificationUpdate
}

export async function scheduleCustomFamilyNotification({title,body,atDate,idNum,every,openTab}){
  const ln=getLN()
  if(!ln||!atDate)return false
  try{
    const perm=await ln.checkPermissions()
    if(perm?.display!=='granted')return false
    await ensureAdhanChannel(ln)
    const prefs=getNotifPrefs()
    const ch=appToneChannelFor(prefs.appTone||'default',prefs.vibration!==false)
    const fNotif={
      id:Number(idNum)||Math.floor(2000+Math.random()*7000),
      ...ANDROID_NOTIFICATION_BRAND,channelId:ch.id,
      title,
      body,
      schedule:{at:new Date(atDate),allowWhileIdle:true,...(every?{every}:{})},
      sound:ch.sound,
      extra: { targetTab: HEALTH_FEATURES?'family':'home', ...(openTab?{targetTab:openTab}:{}) }
    }
    try{await ln.schedule({notifications:[fNotif]})}catch{await ln.schedule({notifications:[{...fNotif,schedule:{at:new Date(atDate)}}]})}
    return true
  }catch{return false}
}

export async function cancelLocalNotification(idNum){
  const ln=getLN()
  if(!ln)return false
  try{await ln.cancel({notifications:[{id:Number(idNum)}]});return true}catch{return false}
}

export function isWithinQuietHours(hour, minute, qh) {
  if (!qh?.enabled) return false
  const [fh, fm] = String(qh.from || '23:00').split(':').map(Number)
  const [th, tm] = String(qh.to || '07:00').split(':').map(Number)
  if (![fh, fm, th, tm].every(Number.isFinite)) return false
  const cur = (Number(hour) || 0) * 60 + (Number(minute) || 0)
  const start = fh * 60 + fm
  const end = th * 60 + tm
  if (start === end) return false
  return start < end ? (cur >= start && cur < end) : (cur >= start || cur < end)
}

export async function scheduleSmartNotifications(customTemplates=null){
  const ln=getLN()
  if(!ln)return false
  try{
    const perm=await ln.checkPermissions()
    if(perm?.display!=='granted')return false
    await ensureAdhanChannel(ln)
    const prefs=getNotifPrefs()
    const cancelIds=Array.from({length:40},(_,i)=>({id:9300+i}))
    await ln.cancel({notifications:cancelIds}).catch(()=>{})
    let templates=Array.isArray(customTemplates)&&customTemplates.length?customTemplates:null
    if(!templates){
      try{
        const cached=JSON.parse(localStorage.getItem('rfq_smart_templates')||'null')
        if(Array.isArray(cached)&&cached.length)templates=cached
      }catch{}
    }else{
      try{localStorage.setItem('rfq_smart_templates',JSON.stringify(templates))}catch{}
    }
    const list=templates||DEFAULT_SMART_TEMPLATES
    const vib=prefs.vibration!==false
    const soundCh=appToneChannelFor(prefs.appTone||'default',vib)
    const silentCh={id:withVibSuffix('rafeeq_adhan_silent_v3',vib),sound:undefined}
    const notifs=[]
    const active=!getAdvicePolicy().enabled?[]:pickAdviceTemplates(list.slice(0,35).filter(t=>t&&t.enabled!==false&&(prefs[t.cat||'smartGeneral']||'off')!=='off'&&!(t.prayerAnchor&&adhkarAnchoredScheduled)&&!(fastingEventsScheduled&&String(t.id||'').startsWith('fasting_'))))
    active.forEach((tpl,idx)=>{
      if(!tpl||tpl.enabled===false)return
      const catKey=tpl.cat||'smartGeneral'
      const mode=prefs[catKey]||'off'
      if(mode==='off')return
      const onObj={hour:Math.max(0,Math.min(23,Number(tpl.hour)||8)),minute:Math.max(0,Math.min(59,Number(tpl.minute)||0))}
      if(isWithinQuietHours(onObj.hour,onObj.minute,prefs.quietHours))return
      const ch=mode==='silent'?silentCh:soundCh
      if(Number(tpl.weekday)>=1&&Number(tpl.weekday)<=7)onObj.weekday=Number(tpl.weekday)
      notifs.push({
        id:9300+idx,
        ...ANDROID_NOTIFICATION_BRAND,channelId:ch.id,
        title:tpl.title||'رفيق',
        body:tpl.body||'',
        schedule:{on:onObj,repeats:true,allowWhileIdle:true},
        sound:ch.sound,
        extra:{
          targetTab:tpl.targetTab||'worship',
          worshipIntent:tpl.worshipIntent||null,
          serviceId:tpl.serviceId||''
        }
      })
    })
    if(notifs.length){
      try{await ln.schedule({notifications:notifs})}
      catch{await ln.schedule({notifications:notifs.map(n=>({...n,schedule:{...n.schedule,allowWhileIdle:false}}))})}
    }
    return true
  }catch{return false}
}

export async function clearObsoleteGpsPrayerNotifications(){
  if(!readCachedPrayerSchedule().rejectedLegacyGps||!window.Capacitor?.isNativePlatform?.())return true
  return await stopWorshipNotifications()===true
}

export async function autoScheduleStartupReminders(customTemplates=null) {
  try {
    if(!await clearObsoleteGpsPrayerNotifications())return false
    if(await getNotificationPermissionState()!=='granted')return false
    let {snapshot:parsed,calendar}=readCachedPrayerSchedule()
    // A settings toggle must never no-op silently. A device that never opened the prayer screen has no
    // cached snapshot, so resolve the saved location and fetch the schedule once before giving up.
    if (!upcomingPrayerDays(calendar).length && !(parsed?.dateKey===localDateKey(new Date(),parsed?.timezone||'Africa/Cairo')&&parsed?.timings)) {
      try {
        const { loadPrayerSchedule, prayerCityPreference, prayerCountryCityPreference, prayerCountryPreference, prayerLocation, savePrayerSchedule } = await import('./prayerSchedule.js')
        const country=prayerCountryPreference()
        const location=prayerLocation(prayerCityPreference(),null,country==='EG'?'':country,country==='EG'?'':prayerCountryCityPreference())
        const next=await loadPrayerSchedule(location)
        if (next?.snapshot?.timings) { savePrayerSchedule(next); parsed=next.snapshot; calendar=next.calendar||[] }
      } catch {}
    }
    if (upcomingPrayerDays(calendar).length) await scheduleWorshipNotifications(parsed?.timings||{},calendar,parsed||{})
    else if (parsed?.dateKey===localDateKey(new Date(),parsed?.timezone||'Africa/Cairo')&&parsed?.timings) await scheduleWorshipNotifications(parsed.timings,[],parsed)
    else await stopWorshipNotifications()
    await scheduleSmartNotifications(customTemplates)
    return true
  } catch {}
  return false
}

// One quiet notification when a newer build is published. Once per build, only if the user already
// allowed notifications, sent now (not repeating) on the silent channel.
export async function notifyAppUpdate(update){
  try{
    if(!getAdvicePolicy().updateNotice)return false
    const build=Number(update?.build)
    if(!Number.isSafeInteger(build)||build<=0)return false
    if(Number(localStorage.getItem('rfq_update_notified_build')||0)>=build)return false
    const ln=getLN()
    if(!ln||!window.Capacitor?.isNativePlatform?.())return false
    const perm=await ln.checkPermissions()
    if(perm?.display!=='granted')return false
    await ensureAdhanChannel(ln)
    const vib=getNotifPrefs().vibration!==false
    await ln.schedule({notifications:[{
      id:9990,
      ...ANDROID_NOTIFICATION_BRAND,channelId:withVibSuffix('rafeeq_adhan_silent_v3',vib),
      title:'تحديث جديد لرفيق',
      body:getAdvicePolicy().updateText?getAdvicePolicy().updateText.split('{version}').join(String(update.version||'')):`الإصدار ${update.version} جاهز. افتح رفيق وحدّث من حسابي.`,
      schedule:{at:new Date(Date.now()+2000)},
      extra:{targetTab:'home'}
    }]})
    localStorage.setItem('rfq_update_notified_build',String(build))
    return true
  }catch{return false}
}



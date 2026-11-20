import { ANDROID_NOTIFICATION_BRAND } from './notificationBrand.js'
import { localDateKey, prayerInstant, upcomingPrayerDays } from './prayerCalendar.js'
import { LocalNotifications } from '@capacitor/local-notifications'
const KEY='rfq_notif_prefs'
const REMOTE_AUDIO_KEY='rfq_remote_audio_cfg'
// Legacy channel IDs retained for migration/purge on upgrade: rafeeq_family_v1, rafeeq_prayer_voice_fajr_v4
export const LEGACY_NOTIFICATION_CHANNELS=[
  'rafeeq_family_v1',
  'rafeeq_prayer_voice_fajr_v4',
  'rafeeq_prayer_voice_dhuhr_v4',
  'rafeeq_prayer_voice_asr_v4',
  'rafeeq_prayer_voice_maghrib_v4',
  'rafeeq_prayer_voice_isha_v4',
  'rafeeq_prayer_voice_fajr_v5',
  'rafeeq_prayer_voice_dhuhr_v5',
  'rafeeq_prayer_voice_asr_v5',
  'rafeeq_prayer_voice_maghrib_v5',
  'rafeeq_prayer_voice_isha_v5'
]

export const MUEZZINS=[
  {id:'cairo_abdulbasit',label:'أذان القاهرة (بصوت عذب)',url:'/audio/adhan_cairo.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan2.mp3',raw:'adhan_cairo',notes:[440,466.16,587.33,554.37,440]}
]

export const PRAYER_VOICES={
  Fajr:{label:'الفجر',url:'/audio/prayer_fajr.mp3',raw:'prayer_fajr.mp3',channelId:'rafeeq_prayer_voice_fajr_v6'},
  Dhuhr:{label:'الظهر',url:'/audio/prayer_dhuhr.mp3',raw:'prayer_dhuhr.mp3',channelId:'rafeeq_prayer_voice_dhuhr_v6'},
  Asr:{label:'العصر',url:'/audio/prayer_asr.mp3',raw:'prayer_asr.mp3',channelId:'rafeeq_prayer_voice_asr_v6'},
  Maghrib:{label:'المغرب',url:'/audio/prayer_maghrib.mp3',raw:'prayer_maghrib.mp3',channelId:'rafeeq_prayer_voice_maghrib_v6'},
  Isha:{label:'العشاء',url:'/audio/prayer_isha.mp3',raw:'prayer_isha.mp3',channelId:'rafeeq_prayer_voice_isha_v6'}
}

export const APP_TONES=[
  {id:'tone1',label:'نغمة رفيق (رسالة)',url:'/audio/rafeeq_tone_1.mp3',raw:'rafeeq_tone_1.mp3',channelId:'rafeeq_family_tone_1_v7'},
  {id:'tone2',label:'نغمة خفيفة',url:'/audio/rafeeq_tone_2.mp3',raw:'rafeeq_tone_2.mp3',channelId:'rafeeq_family_tone_2_v7'},
  {id:'tone3',label:'نغمة تنبيه',url:'/audio/rafeeq_tone_3.mp3',raw:'rafeeq_tone_3.mp3',channelId:'rafeeq_family_tone_3_v7'},
  {id:'tone4',label:'نغمة ناعمة',url:'/audio/rafeeq_tone_4.mp3',raw:'rafeeq_tone_4.mp3',channelId:'rafeeq_family_tone_4_v7'},
  {id:'tone5',label:'نغمة ودّية',url:'/audio/rafeeq_tone_5.mp3',raw:'rafeeq_tone_5.mp3',channelId:'rafeeq_family_tone_5_v7'},
  {id:'default',label:'النغمة الافتراضية للموبايل',url:'',raw:'',channelId:'rafeeq_family_default_v2'}
]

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
      disabledTones:Array.isArray(cfg.disabledTones)?cfg.disabledTones:[]
    }
    localStorage.setItem(REMOTE_AUDIO_KEY,JSON.stringify(next))
  }catch{}
}

// Android plays a channel's sound, so each selectable sound gets its own channel.
const withVibSuffix=(id,vib=true)=>vib?id:`${id}_novib`

export function adhanChannelFor(muezzinId,style='voice',prayerKey='Fajr',vib=true){
  if(style==='silent')return {id:withVibSuffix('rafeeq_adhan_silent_v3',vib),sound:undefined}
  const pv=PRAYER_VOICES[prayerKey]||PRAYER_VOICES.Fajr
  return {id:withVibSuffix(pv.channelId,vib),sound:pv.raw}
}

/** Channel for general/family app notifications; respects default system tone. */
export function appToneChannelFor(toneId='tone1',vib=true){
  const t=APP_TONES.find(x=>x.id===toneId)||APP_TONES.find(x=>x.id==='default')||APP_TONES[0]
  if(!t||t.id==='default'||!t.raw)return {id:withVibSuffix('rafeeq_family_default_v2',vib),sound:undefined}
  return {id:withVibSuffix(t.channelId,vib),sound:t.raw}
}

export const ADHAN_STYLES=[
  {id:'voice',label:'تنبيه صوتي باسم الصلاة'},
  {id:'silent',label:'تنبيه صامت'}
]

export const SMART_NOTIF_CATEGORIES=[
  {key:'smartAdhkar',label:'أذكار الصباح والمساء والنوم والجمعة',sub:'تذكير يومي بأذكار الصباح والمساء والنوم وسورة الكهف'},
  {key:'smartFasting',label:'صيام الاثنين والخميس والأيام البيض',sub:'تذكير ليلة الصيام بفضل صيام التطوع'},
  {key:'smartFamily',label:'نصائح تربوية وصحة الأسرة والأطفال',sub:'إرشادات يومية لصحة طفلك والأسرة'},
  {key:'smartServices',label:'تذكيرات المصالح والفواتير والخدمات',sub:'قراءة العداد وتجديد الأوراق الرسمية'},
  {key:'smartGeneral',label:'إشعارات عامة وتربوية ودينية',sub:'رسائل تحفيزية وأدعية مختارة من رفيق'}
]

export const DEFAULT_SMART_TEMPLATES=[
  {id:'adhkar_morning',cat:'smartAdhkar',enabled:true,hour:7,minute:30,weekday:0,title:'🌅 أذكار الصباح — نور وبركة ليومك',body:'ابدأ يومك بذكر الله وطمأنينة القلب (اضغط لفتح أذكار الصباح مباشرة).',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'أذكار الصباح'}},
  {id:'adhkar_evening',cat:'smartAdhkar',enabled:true,hour:16,minute:30,weekday:0,title:'🌇 أذكار المساء — حصنك في مسائك',body:'ختام النهار بذكر الله راحة وسكينة (اضغط لفتح أذكار المساء).',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'أذكار المساء'}},
  {id:'adhkar_sleep',cat:'smartAdhkar',enabled:true,hour:22,minute:30,weekday:0,title:'🌙 أذكار قبل النوم والملك',body:'اختم يومك بأذكار النوم والوضوء قبل المنام.',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'أذكار النوم والأحلام'}},
  {id:'fasting_mon',cat:'smartFasting',enabled:true,hour:20,minute:30,weekday:1,title:'🌿 تذكير بصيام غدٍ الاثنين',body:'غداً الاثنين يوم تُعرض فيه الأعمال على الله، هنيئاً للصائمين.',targetTab:'worship',worshipIntent:{sub:'prayers'}},
  {id:'fasting_thu',cat:'smartFasting',enabled:true,hour:20,minute:30,weekday:4,title:'🌿 تذكير بصيام غدٍ الخميس',body:'غداً الخميس سنة نبوية مباركة في الصيام، نذكّرك بنيّة الصيام والسحور.',targetTab:'worship',worshipIntent:{sub:'prayers'}},
  {id:'friday_kahf',cat:'smartAdhkar',enabled:true,hour:9,minute:30,weekday:6,title:'📖 جمعة مباركة — نور سورة الكهف',body:'من قرأ سورة الكهف يوم الجمعة أضاء له من النور ما بين الجمعتين (اضغط لفتح ص 293).',targetTab:'worship',worshipIntent:{sub:'quran',page:293}},
  {id:'friday_salawat',cat:'smartGeneral',enabled:true,hour:15,minute:30,weekday:6,title:'✨ ساعة استجابة يوم الجمعة',body:'أكثروا من الصلاة على النبي ﷺ والدعاء في آخر ساعة من عصر الجمعة.',targetTab:'worship',worshipIntent:{sub:'adhkar',cat:'الاستخارة وأدعية الحاجة والفرج'}},
  {id:'family_daily_tip',cat:'smartFamily',enabled:true,hour:13,minute:0,weekday:0,title:'👨‍👩‍👧 نصيحة رفيق التربوية والصحية',body:'متابعة جدول تطعيمات ونمو طفلك وشرب الماء بانتظام يحميه ويقوّي مناعته.',targetTab:'family'},
  {id:'services_tip',cat:'smartServices',enabled:true,hour:18,minute:0,weekday:0,title:'📋 خدماتك وفواتيرك بدون طوابير',body:'راجع خطوات وأوراق المصالح الحكومية أو احسب فاتورة الكهرباء والمياه من رفيق.',targetTab:'services'}
]

export const DEFAULT_NOTIF_PREFS={
  prayers:{Fajr:'adhan',Dhuhr:'adhan',Asr:'adhan',Maghrib:'adhan',Isha:'adhan'},
  adhanStyle:'voice',
  muezzin:'cairo_abdulbasit',
  appTone:'tone1',
  vibration:true,
  fasting:true,
  family:true,
  general:true,
  smartAdhkar:'sound',
  smartFasting:'sound',
  smartFamily:'sound',
  smartServices:'silent',
  smartGeneral:'sound'
}

export function getNotifPrefs(){
  const remote=getRemoteAudioConfig()
  const defStyle=remote.defaultPrayerStyle==='silent'?'silent':'voice'
  const defTone=APP_TONES.some(t=>t.id===remote.defaultAppTone)?remote.defaultAppTone:'tone1'
  try{
    const raw=localStorage.getItem(KEY)
    if(!raw)return {...DEFAULT_NOTIF_PREFS,adhanStyle:defStyle,appTone:defTone}
    const p=JSON.parse(raw)
    const style=p.adhanStyle==='silent'?'silent':'voice'
    const tone=APP_TONES.some(t=>t.id===p.appTone)?p.appTone:defTone
    return{
      prayers:{...DEFAULT_NOTIF_PREFS.prayers,...(p.prayers||{})},
      adhanStyle:style,
      muezzin:p.muezzin||'cairo_abdulbasit',
      appTone:tone,
      vibration:p.vibration!==undefined?!!p.vibration:true,
      fasting:p.fasting!==undefined?!!p.fasting:true,
      family:p.family!==undefined?!!p.family:true,
      general:p.general!==undefined?!!p.general:true,
      quietHours:p.quietHours,
      smartAdhkar:['sound','silent','off'].includes(p.smartAdhkar)?p.smartAdhkar:'sound',
      smartFasting:['sound','silent','off'].includes(p.smartFasting)?p.smartFasting:(p.fasting===false?'off':'sound'),
      smartFamily:['sound','silent','off'].includes(p.smartFamily)?p.smartFamily:(p.family===false?'off':'sound'),
      smartServices:['sound','silent','off'].includes(p.smartServices)?p.smartServices:'silent',
      smartGeneral:['sound','silent','off'].includes(p.smartGeneral)?p.smartGeneral:(p.general===false?'off':'sound')
    }
  }catch{
    return {...DEFAULT_NOTIF_PREFS,adhanStyle:defStyle,appTone:defTone}
  }
}

export function saveNotifPrefs(prefs){
  try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}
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

export async function previewAdhanSound(muezzinId='cairo_abdulbasit',style='voice',onEnded,prayerKey='Fajr'){
  stopAdhanPreview()
  if(style==='silent')return {ok:false,reason:'silent'}
  const remote=getRemoteAudioConfig()
  const pv=PRAYER_VOICES[prayerKey]||PRAYER_VOICES.Fajr
  const candidates=[remote?.prayerAudioOverrides?.[prayerKey],pv.url,'/audio/adhan_cairo.mp3'].filter(Boolean)
  for(const src of candidates){
    try{
      const audio=new Audio(src)
      previewAudio=audio
      audio.onended=()=>{stopAdhanPreview();if(onEnded)onEnded()}
      await audio.play()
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

export async function previewRafeeqChime(toneId='tone1'){
  stopAdhanPreview()
  const remote=getRemoteAudioConfig()
  const t=APP_TONES.find(x=>x.id===toneId)||APP_TONES[0]
  const src=remote?.toneOverrides?.[t.id]||t.url||'/audio/rafeeq_tone_1.mp3'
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
        await ln.createChannel({id:withVibSuffix(pv.channelId,vib),name:`تنبيه صلاة ${pv.label}${sfx}`,description:`تنبيه صوتي لموعد صلاة ${pv.label}`,importance:5,visibility:1,sound:String(pv.raw||'').replace(/\.mp3$/i,''),vibration:vib}).catch(()=>{})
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

export async function scheduleTestNotification(){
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
        schedule:canExact?{at:new Date(Date.now()+5000),allowWhileIdle:true}:{at:new Date(Date.now()+5000)},
        sound:prefs.adhanStyle==='silent'?undefined:String(ch.sound||'').replace(/\.mp3$/i,'')
      }
      try{await ln.schedule({notifications:[notifObj]})}catch{await ln.schedule({notifications:[{...notifObj,schedule:{at:new Date(Date.now()+5000)}}]})}
      let queued=true
      try{const pend=await ln.getPending();queued=(pend?.notifications||[]).some(n=>Number(n.id)===9999)}catch{}
      if(!queued)return {ok:false,msg:'أندرويد رفض جدولة التنبيه. افتح إعدادات الإشعارات واتأكد إن قناة «تنبيه صلاة» مش مقفولة.'}
      if(!canExact)return {ok:false,needsExact:true,msg:'التنبيه اتجدول، بس أندرويد ممكن يأخره دقايق لأن «المنبهات والتذكيرات» مقفولة لرفيق. فعّلها عشان الأذان يوصل في ميعاده بالظبط.'}
      return {ok:true,msg:'تم جدولة تنبيه الصلاة. اقفل الشاشة وهيوصلك خلال 5 ثواني.'}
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

const prayerNotificationIds=[9101,9102,9103,9104,9105,9106,...Array.from({length:35},(_,i)=>9200+i)]

async function writeWorshipNotifications(timings,calendar,snapshot){
  const ln=getLN()
  if(!ln||!timings)return false
  try{
    const perm=await ln.checkPermissions()
    if(perm?.display!=='granted')return false
    await ensureAdhanChannel(ln)
    const prefs=getNotifPrefs()
    await ln.cancel({notifications:prayerNotificationIds.map(id=>({id}))}).catch(()=>{})

    const map=[['Fajr','الفجر',9101],['Dhuhr','الظهر',9102],['Asr','العصر',9103],['Maghrib','المغرب',9104],['Isha','العشاء',9105]]
    const notifs=[]
    const timezone=snapshot.timezone||'Africa/Cairo'
    const dateKey=snapshot.dateKey||localDateKey(new Date(),timezone)
    const days=upcomingPrayerDays(calendar.length?calendar:[{dateKey,timings,timezone}])
    for(const [dayIndex,day] of days.entries())for(const [prayerIndex,[k,label]] of map.entries()){
      const mode=prefs.prayers?.[k]||'adhan'
      if(mode==='off')continue
      const at=prayerInstant(day.dateKey,day.timings?.[k],day.timezone)
      if(!at||at<=new Date())continue
      const vib=prefs.vibration!==false
      const useSound=mode==='adhan'&&prefs.adhanStyle!=='silent'
      const ch=useSound?adhanChannelFor(prefs.muezzin,prefs.adhanStyle,k,vib):{id:withVibSuffix('rafeeq_adhan_silent_v3',vib),sound:undefined}
      notifs.push({
        id:9200+dayIndex*5+prayerIndex,
        ...ANDROID_NOTIFICATION_BRAND,channelId:ch.id,
        title:`حان الآن موعد صلاة ${label}`,
        body:'حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.',
        schedule:{at,allowWhileIdle:true},
        sound:ch.sound,
        extra: { targetTab: 'worship' }
      })
    }
    if(prefs.fasting){
      notifs.push({
        id:9106,
        ...ANDROID_NOTIFICATION_BRAND,channelId:withVibSuffix('rafeeq_adhan_silent_v3',prefs.vibration!==false),
        title:'تذكير الصيام والمأثورات',
        body:'افتح قسم صلاتك لمراجعة أذكار الصباح وصيام الأيام الفاضلة.',
        schedule:{on:{hour:20,minute:30},repeats:true},
        extra: { targetTab: 'worship' }
      })
    }
    if(notifs.length){
      try{await ln.schedule({notifications:notifs})}
      catch{await ln.schedule({notifications:notifs.map(n=>({...n,schedule:{...n.schedule,allowWhileIdle:false}}))})}
    }
    return true
  }catch{return false}
}

export async function stopWorshipNotifications(){
  prayerNotificationUpdate=prayerNotificationUpdate.then(async()=>{
    const ln=getLN()
    if(!ln)return
    try{await ln.cancel({notifications:prayerNotificationIds.map(id=>({id}))})}catch{}
  })
  return prayerNotificationUpdate
}

export async function scheduleCustomFamilyNotification({title,body,atDate,idNum}){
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
      schedule:{at:new Date(atDate),allowWhileIdle:true},
      sound:ch.sound,
      extra: { targetTab: 'family' }
    }
    try{await ln.schedule({notifications:[fNotif]})}catch{await ln.schedule({notifications:[{...fNotif,schedule:{at:new Date(atDate)}}]})}
    return true
  }catch{return false}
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
    const soundCh=appToneChannelFor(prefs.appTone||'tone1',vib)
    const silentCh={id:withVibSuffix('rafeeq_adhan_silent_v3',vib),sound:undefined}
    const notifs=[]
    list.slice(0,35).forEach((tpl,idx)=>{
      if(!tpl||tpl.enabled===false)return
      const catKey=tpl.cat||'smartGeneral'
      const mode=prefs[catKey]||'sound'
      if(mode==='off')return
      const onObj={hour:Math.max(0,Math.min(23,Number(tpl.hour)||8)),minute:Math.max(0,Math.min(59,Number(tpl.minute)||0))}
      const inQuiet=isWithinQuietHours(onObj.hour,onObj.minute,prefs.quietHours)
      const ch=(mode==='silent'||inQuiet)?silentCh:soundCh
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

export async function autoScheduleStartupReminders(customTemplates=null) {
  try {
    if(await getNotificationPermissionState()!=='granted')return false
    const raw = localStorage.getItem('rafeeq_prayer_times')
    const parsed = raw ? JSON.parse(raw) : null
    const calendar=JSON.parse(localStorage.getItem('rfq_prayer_calendar')||'[]')
    if (upcomingPrayerDays(calendar).length) await scheduleWorshipNotifications(parsed?.timings||{},calendar)
    else if (parsed?.dateKey===localDateKey(new Date(),parsed?.timezone||'Africa/Cairo')&&parsed?.timings) await scheduleWorshipNotifications(parsed.timings,[],parsed)
    else await stopWorshipNotifications()
    await scheduleSmartNotifications(customTemplates)
    return true
  } catch {}
  return false
}

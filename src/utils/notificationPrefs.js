const KEY='rfq_notif_prefs'
const REMOTE_AUDIO_KEY='rfq_remote_audio_cfg'

export const MUEZZINS=[
  {id:'cairo_abdulbasit',label:'أذان القاهرة (بصوت عذب)',url:'/audio/adhan_cairo.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan2.mp3',raw:'adhan_cairo',notes:[440,466.16,587.33,554.37,440]},
  {id:'makkah',label:'أذان مكة المكرمة (الحرم)',url:'/audio/adhan_makkah.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan1.mp3',raw:'adhan_makkah',notes:[523.25,587.33,622.25,587.33,523.25]},
  {id:'husary',label:'أذان مصري (مقام راست)',url:'/audio/adhan_husary.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan5.mp3',raw:'adhan_husary',notes:[392,440,493.88,587.33,523.25]},
  {id:'minshawi',label:'الشيخ محمد صديق المنشاوي',url:'/audio/adhan_cairo.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan4.mp3',raw:'adhan_cairo',notes:[440,493.88,587.33,523.25,440]},
  {id:'madinah',label:'أذان المسجد النبوي (المدينة المنورة)',url:'/audio/adhan_makkah.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan3.mp3',raw:'adhan_makkah',notes:[523.25,587.33,659.25,587.33,523.25]},
  {id:'naqshbandi',label:'تواشيح وأذان مصري هادئ',url:'/audio/adhan_husary.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan6.mp3',raw:'adhan_husary',notes:[392,440,523.25,493.88,392]}
]

export const PRAYER_VOICES={
  Fajr:{label:'الفجر',url:'/audio/prayer_fajr.mp3',raw:'prayer_fajr.mp3',channelId:'rafeeq_prayer_voice_fajr_v4'},
  Dhuhr:{label:'الظهر',url:'/audio/prayer_dhuhr.mp3',raw:'prayer_dhuhr.mp3',channelId:'rafeeq_prayer_voice_dhuhr_v4'},
  Asr:{label:'العصر',url:'/audio/prayer_asr.mp3',raw:'prayer_asr.mp3',channelId:'rafeeq_prayer_voice_asr_v4'},
  Maghrib:{label:'المغرب',url:'/audio/prayer_maghrib.mp3',raw:'prayer_maghrib.mp3',channelId:'rafeeq_prayer_voice_maghrib_v4'},
  Isha:{label:'العشاء',url:'/audio/prayer_isha.mp3',raw:'prayer_isha.mp3',channelId:'rafeeq_prayer_voice_isha_v4'}
}

export const APP_TONES=[
  {id:'rafeeq',label:'نغمة رفيق الكلاسيكية',url:'/audio/rafeeq_chime.mp3',raw:'rafeeq_chime.mp3',channelId:'rafeeq_family_chime_v3'},
  {id:'bell',label:'جرس ناعم',url:'/audio/rafeeq_bell.mp3',raw:'rafeeq_bell.mp3',channelId:'rafeeq_family_bell_v4'},
  {id:'soft',label:'تنبيه دافئ',url:'/audio/rafeeq_soft.mp3',raw:'rafeeq_soft.mp3',channelId:'rafeeq_family_soft_v4'},
  {id:'pulse',label:'نبضة واضحة',url:'/audio/rafeeq_pulse.mp3',raw:'rafeeq_pulse.mp3',channelId:'rafeeq_family_pulse_v4'},
  {id:'default',label:'نغمة الموبايل الافتراضية',url:'',raw:'',channelId:'rafeeq_family_v1'}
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
      toneOverrides:cfg.toneOverrides||{},
      disabledTones:Array.isArray(cfg.disabledTones)?cfg.disabledTones:[]
    }
    localStorage.setItem(REMOTE_AUDIO_KEY,JSON.stringify(next))
  }catch{}
}

// Android plays a channel's sound, so each selectable sound gets its own channel.
export function adhanChannelFor(muezzinId,style='voice',prayerKey='Fajr'){
  if(style==='voice'){
    const pv=PRAYER_VOICES[prayerKey]||PRAYER_VOICES.Fajr
    return {id:pv.channelId,sound:pv.raw}
  }
  const m=MUEZZINS.find(x=>x.id===muezzinId)||MUEZZINS[0]
  const isTakbir=style==='takbir'
  return {id:`rafeeq_adhan_v2_${m.raw}${isTakbir?'_takbir':''}`,sound:`${m.raw}${isTakbir?'_takbir':''}.mp3`}
}

export const ADHAN_STYLES=[
  {id:'voice',label:'تنبيه صوتي باسم الصلاة'},
  {id:'takbir',label:'أول الأذان (التكبيرتين)'},
  {id:'full',label:'أذان كامل'},
  {id:'silent',label:'تنبيه صامت'}
]

export const DEFAULT_NOTIF_PREFS={
  prayers:{Fajr:'adhan',Dhuhr:'adhan',Asr:'adhan',Maghrib:'adhan',Isha:'adhan'},
  adhanStyle:'voice',
  muezzin:'cairo_abdulbasit',
  appTone:'rafeeq',
  fasting:true,
  family:true,
  general:true
}

export function getNotifPrefs(){
  const remote=getRemoteAudioConfig()
  const defStyle=remote.defaultPrayerStyle||DEFAULT_NOTIF_PREFS.adhanStyle
  const defTone=remote.defaultAppTone||DEFAULT_NOTIF_PREFS.appTone
  try{
    const raw=localStorage.getItem(KEY)
    if(!raw)return {...DEFAULT_NOTIF_PREFS,adhanStyle:defStyle,appTone:defTone}
    const p=JSON.parse(raw)
    return{
      prayers:{...DEFAULT_NOTIF_PREFS.prayers,...(p.prayers||{})},
      adhanStyle:p.adhanStyle||defStyle,
      muezzin:p.muezzin||'cairo_abdulbasit',
      appTone:p.appTone||defTone,
      fasting:p.fasting!==undefined?!!p.fasting:true,
      family:p.family!==undefined?!!p.family:true,
      general:p.general!==undefined?!!p.general:true
    }
  }catch{
    return {...DEFAULT_NOTIF_PREFS,adhanStyle:defStyle,appTone:defTone}
  }
}

export function saveNotifPrefs(prefs){
  try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch{}
}

let previewAudio=null
let previewTimer=null
export function stopAdhanPreview(){
  try{if(previewTimer){clearTimeout(previewTimer);previewTimer=null}}catch{}
  try{if(previewAudio){previewAudio.pause();previewAudio.currentTime=0;previewAudio=null}}catch{}
}

export async function previewAdhanSound(muezzinId='cairo_abdulbasit',style='voice',onEnded,prayerKey='Fajr'){
  stopAdhanPreview()
  if(style==='silent')return {ok:false,reason:'silent'}
  const remote=getRemoteAudioConfig()
  if(style==='voice'){
    const pv=PRAYER_VOICES[prayerKey]||PRAYER_VOICES.Fajr
    const src=remote?.prayerAudioOverrides?.[prayerKey]||pv.url
    try{
      const audio=new Audio(src)
      previewAudio=audio
      audio.onended=()=>{stopAdhanPreview();if(onEnded)onEnded()}
      await audio.play()
      return {ok:true}
    }catch(e){
      stopAdhanPreview()
      return {ok:false,reason:e?.message||'play_error'}
    }
  }
  const m=MUEZZINS.find(x=>x.id===muezzinId)||MUEZZINS[0]
  const src=(!window.Capacitor?.isNativePlatform?.()&&navigator.onLine!==false&&m.streamUrl)?m.streamUrl:m.url
  try{
    const audio=new Audio(src)
    previewAudio=audio
    audio.onended=()=>{stopAdhanPreview();if(onEnded)onEnded()}
    await audio.play()
    if(style==='takbir'){
      previewTimer=setTimeout(()=>{stopAdhanPreview();if(onEnded)onEnded()},12000)
    }
    return {ok:true}
  }catch{
    try{
      const fallback=new Audio(m.url)
      previewAudio=fallback
      fallback.onended=()=>{stopAdhanPreview();if(onEnded)onEnded()}
      await fallback.play()
      if(style==='takbir')previewTimer=setTimeout(()=>{stopAdhanPreview();if(onEnded)onEnded()},12000)
      return {ok:true}
    }catch(e){
      stopAdhanPreview()
      return {ok:false,reason:e?.message||'play_error'}
    }
  }
}

export async function previewRafeeqChime(toneId='rafeeq'){
  stopAdhanPreview()
  const remote=getRemoteAudioConfig()
  const t=APP_TONES.find(x=>x.id===toneId)||APP_TONES[0]
  const src=remote?.toneOverrides?.[t.id]||t.url
  if(!src)return false
  try{
    const a=new Audio(src)
    previewAudio=a
    a.onended=()=>{stopAdhanPreview()}
    await a.play()
    return true
  }catch{return false}
}

let LN=null
async function getLN(){
  if(LN)return LN
  try{
    const mod=await import('@capacitor/local-notifications')
    LN=mod.LocalNotifications
    return LN
  }catch{return null}
}

async function ensureAdhanChannel(ln){
  try{
    await ln.createChannel({
      id:'rafeeq_adhan_v2',
      name:'أذان وتنبيهات الصلاة',
      description:'تنبيهات مواقيت الصلاة والأذان في رفيق',
      importance:5,
      visibility:1,
      sound:'adhan.mp3',
      vibration:true
    })
    await ln.createChannel({id:'rafeeq_adhan_silent_v2',name:'تنبيهات الصلاة الصامتة',description:'تنبيهات مواقيت الصلاة بدون صوت أذان',importance:5,visibility:1,vibration:true}).catch(()=>{})
    for(const [pk,pv] of Object.entries(PRAYER_VOICES)){
      await ln.createChannel({id:pv.channelId,name:`تنبيه صلاة ${pv.label}`,description:`تنبيه صوتي لموعد صلاة ${pv.label}`,importance:5,visibility:1,sound:pv.raw,vibration:true}).catch(()=>{})
    }
    for(const m of MUEZZINS){
      const ch=adhanChannelFor(m.id,'full')
      await ln.createChannel({id:ch.id,name:`مواقيت الصلاة — ${m.label}`,description:'تنبيهات مواقيت الصلاة في رفيق',importance:5,visibility:1,sound:ch.sound,vibration:true})
    }
  }catch{}
}

export async function scheduleTestNotification(){
  const ln=await getLN()
  const isNative=!!(window.Capacitor?.isNativePlatform?.())
  if(isNative&&ln){
    try{
      const perm=await ln.requestPermissions()
      if(perm?.display!=='granted')return {ok:false,msg:'الإذن مقفول — فعّل الإشعارات من إعدادات الموبايل.'}
      await ensureAdhanChannel(ln)
      const prefs=getNotifPrefs()
      const ch=adhanChannelFor(prefs.muezzin,prefs.adhanStyle,'Fajr')
      let canExact=true
      try{const ex=await ln.checkExactNotificationSetting?.();if(ex&&ex.exact_alarm&&ex.exact_alarm!=='granted')canExact=false}catch{}
      const notifObj={
        id:9999,
        channelId:prefs.adhanStyle==='silent'?undefined:ch.id,
        title:'تجربة إشعار الصلاة — رفيق',
        body:prefs.adhanStyle==='silent'?'تنبيه صامت شغّال بنجاح!':'حان الآن موعد أذان الفجر — الإشعارات شغّالة بنجاح!',
        schedule:canExact?{at:new Date(Date.now()+5000),allowWhileIdle:true}:{at:new Date(Date.now()+5000)},
        sound:prefs.adhanStyle==='silent'?undefined:ch.sound
      }
      try{await ln.schedule({notifications:[notifObj]})}catch{await ln.schedule({notifications:[{...notifObj,schedule:{at:new Date(Date.now()+5000)}}]})}
      return {ok:true,msg:canExact?'تم جدولة إشعار التجربة! اقفل الشاشة وهيوصلك خلال 5 ثواني.':'تم جدولة الإشعار (للدقة التامة فعّل "المنبهات والتذكيرات" لرفيق من إعدادات الموبايل).'}
    }catch(e){return {ok:false,msg:'تعذر جدولة الاختبار: '+(e?.message||'')}}
  }
  if(!('Notification' in window))return {ok:false,msg:'المتصفح لا يدعم الإشعارات.'}
  let p=Notification.permission
  if(p==='default')p=await Notification.requestPermission()
  if(p!=='granted')return {ok:false,msg:'الإذن مقفول من إعدادات المتصفح.'}
  setTimeout(()=>{
    try{new Notification('تجربة إشعار رفيق',{body:'الإشعارات شغالة بنجاح على جهازك!',dir:'rtl',lang:'ar'})}catch{}
  },5000)
  return {ok:true,msg:'سيصلك إشعار التجربة خلال 5 ثواني.'}
}

export async function scheduleWorshipNotifications(timings){
  const ln=await getLN()
  if(!ln||!timings)return false
  try{
    const perm=await ln.requestPermissions()
    if(perm?.display!=='granted')return false
    await ensureAdhanChannel(ln)
    const prefs=getNotifPrefs()
    const ids=[9101,9102,9103,9104,9105,9106]
    await ln.cancel({notifications:ids.map(id=>({id}))}).catch(()=>{})

    const map=[['Fajr','الفجر',9101],['Dhuhr','الظهر',9102],['Asr','العصر',9103],['Maghrib','المغرب',9104],['Isha','العشاء',9105]]
    const notifs=[]
    for(const [k,label,id] of map){
      const mode=prefs.prayers?.[k]||'adhan'
      if(mode==='off')continue
      const m=String(timings[k]||'').match(/(\d{1,2}):(\d{2})/)
      if(!m)continue
      const useSound=mode==='adhan'&&prefs.adhanStyle!=='silent'
      const ch=useSound?adhanChannelFor(prefs.muezzin,prefs.adhanStyle,k):{id:'rafeeq_adhan_silent_v2',sound:undefined}
      notifs.push({
        id,
        channelId:ch.id,
        title:`حان الآن موعد صلاة ${label}`,
        body:'حافظ على صلاتك في وقتها — رفيق معاك في كل خطوة.',
        schedule:{on:{hour:Number(m[1]),minute:Number(m[2])},repeats:true,allowWhileIdle:true},
        sound:ch.sound
      })
    }
    if(prefs.fasting){
      notifs.push({
        id:9106,
        channelId:'rafeeq_adhan_silent_v2',
        title:'تذكير الصيام والمأثورات',
        body:'افتح قسم صلاتك لمراجعة أذكار الصباح وصيام الأيام الفاضلة.',
        schedule:{on:{hour:20,minute:30},repeats:true}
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
  const ln=await getLN()
  if(!ln)return
  try{await ln.cancel({notifications:[9101,9102,9103,9104,9105,9106].map(id=>({id}))})}catch{}
}

export async function scheduleCustomFamilyNotification({title,body,atDate,idNum}){
  const ln=await getLN()
  if(!ln||!atDate)return false
  try{
    const perm=await ln.requestPermissions()
    if(perm?.display!=='granted')return false
    await ln.createChannel({
      id:'rafeeq_family_v1',
      name:'تذكيرات الأسرة والأدوية',
      description:'تنبيهات جرعات الأدوية وتطعيمات الأطفال ومستندات الخزنة',
      importance:5,
      visibility:1,
      vibration:true
    }).catch(()=>{})
    const fNotif={id:Number(idNum)||Math.floor(2000+Math.random()*7000),channelId:'rafeeq_family_v1',title,body,schedule:{at:new Date(atDate),allowWhileIdle:true}}
    try{await ln.schedule({notifications:[fNotif]})}catch{await ln.schedule({notifications:[{...fNotif,schedule:{at:new Date(atDate)}}]})}
    return true
  }catch{return false}
}

export async function autoScheduleStartupReminders() {
  try {
    const raw = localStorage.getItem('rafeeq_prayer_times')
    if (!raw) return false
    const parsed = JSON.parse(raw)
    if (parsed?.timings) return await scheduleWorshipNotifications(parsed.timings)
  } catch {}
  return false
}

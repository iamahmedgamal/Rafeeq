const KEY='rfq_notif_prefs'

// Real Adhan recordings (full & 2-takbirat cut) are fetched & bundled during APK build; Web preview uses live streamUrl.
// Labels stay neutral until licensed recordings are added (see docs/AUDIO_ASSETS.md).
// To ship real recordings: replace the files, keep the file names, and restore the reciter labels.
export const MUEZZINS=[
  {id:'cairo_abdulbasit',label:'أذان القاهرة (بصوت عذب)',url:'/audio/adhan_cairo.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan2.mp3',raw:'adhan_cairo',notes:[440,466.16,587.33,554.37,440]},
  {id:'makkah',label:'أذان مكة المكرمة (الحرم)',url:'/audio/adhan_makkah.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan1.mp3',raw:'adhan_makkah',notes:[523.25,587.33,622.25,587.33,523.25]},
  {id:'husary',label:'أذان مصري (مقام راست)',url:'/audio/adhan_husary.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan5.mp3',raw:'adhan_husary',notes:[392,440,493.88,587.33,523.25]},
  {id:'minshawi',label:'الشيخ محمد صديق المنشاوي',url:'/audio/adhan_cairo.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan4.mp3',raw:'adhan_cairo',notes:[440,493.88,587.33,523.25,440]},
  {id:'madinah',label:'أذان المسجد النبوي (المدينة المنورة)',url:'/audio/adhan_makkah.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan3.mp3',raw:'adhan_makkah',notes:[523.25,587.33,659.25,587.33,523.25]},
  {id:'naqshbandi',label:'تواشيح وأذان مصري هادئ',url:'/audio/adhan_husary.mp3',streamUrl:'https://www.islamcan.com/audio/adhan/azan6.mp3',raw:'adhan_husary',notes:[392,440,523.25,493.88,392]}
]

// Android plays a channel's sound, so each selectable sound gets its own channel.
export function adhanChannelFor(muezzinId,style='full'){
  if(style==='chime')return {id:'rafeeq_prayer_chime_v3',sound:'prayer_alert.mp3'}
  const m=MUEZZINS.find(x=>x.id===muezzinId)||MUEZZINS[0]
  const isTakbir=style==='takbir'
  return {id:`rafeeq_adhan_v2_${m.raw}${isTakbir?'_takbir':''}`,sound:`${m.raw}${isTakbir?'_takbir':''}.mp3`}
}

export const ADHAN_STYLES=[
  {id:'chime',label:'نغمة رفيق للصلاة (هادئة ومضمونة)'},
  {id:'takbir',label:'أول الأذان (التكبيرتين)'},
  {id:'full',label:'أذان كامل'},
  {id:'silent',label:'تنبيه صامت'}
]

export const DEFAULT_NOTIF_PREFS={
  prayers:{Fajr:'adhan',Dhuhr:'adhan',Asr:'adhan',Maghrib:'adhan',Isha:'adhan'},
  adhanStyle:'full',
  muezzin:'cairo_abdulbasit',
  appTone:'rafeeq',
  fasting:true,
  family:true,
  general:true
}

export function getNotifPrefs(){
  try{
    const raw=localStorage.getItem(KEY)
    if(!raw)return DEFAULT_NOTIF_PREFS
    const p=JSON.parse(raw)
    return{
      prayers:{...DEFAULT_NOTIF_PREFS.prayers,...(p.prayers||{})},
      adhanStyle:p.adhanStyle||'full',
      muezzin:p.muezzin||'cairo_abdulbasit',
      appTone:p.appTone||'rafeeq',
      fasting:p.fasting!==undefined?!!p.fasting:true,
      family:p.family!==undefined?!!p.family:true,
      general:p.general!==undefined?!!p.general:true
    }
  }catch{
    return DEFAULT_NOTIF_PREFS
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

export async function previewAdhanSound(muezzinId='cairo_abdulbasit',style='full',onEnded){
  stopAdhanPreview()
  if(style==='silent')return {ok:false,reason:'silent'}
  const m=MUEZZINS.find(x=>x.id===muezzinId)||MUEZZINS[0]
  const src=style==='chime'?'/audio/prayer_alert.mp3':((!window.Capacitor?.isNativePlatform?.()&&navigator.onLine!==false&&m.streamUrl)?m.streamUrl:m.url)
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
    await ln.createChannel({id:'rafeeq_prayer_chime_v3',name:'نغمة رفيق لمواقيت الصلاة',description:'نغمة هادئة عند دخول وقت الصلاة',importance:5,visibility:1,sound:'prayer_alert.mp3',vibration:true}).catch(()=>{})
    for(const m of MUEZZINS){
      const ch=adhanChannelFor(m.id)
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
      const ch=adhanChannelFor(prefs.muezzin,prefs.adhanStyle)
      let canExact=true
      try{const ex=await ln.checkExactNotificationSetting?.();if(ex&&ex.exact_alarm&&ex.exact_alarm!=='granted')canExact=false}catch{}
      const notifObj={
        id:9999,
        channelId:prefs.adhanStyle==='silent'?undefined:ch.id,
        title:'تجربة إشعار الأذان — رفيق',
        body:prefs.adhanStyle==='silent'?'تنبيه صامت شغّال بنجاح!':'حي على الصلاة — إشعار الأذان شغّال بنجاح!',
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
      const useAdhan=mode==='adhan'&&prefs.adhanStyle!=='silent'
      notifs.push({
        id,
        channelId:useAdhan?adhanChannelFor(prefs.muezzin,prefs.adhanStyle).id:'rafeeq_adhan_silent_v2',
        title:`حان الآن موعد صلاة ${label}`,
        body:useAdhan?(prefs.adhanStyle==='takbir'?'الله أكبر — أول الأذان':'حي على الصلاة — اضغط لفتح المواقيت والأذكار'):'تذكير هادئ بموعد الصلاة',
        schedule:{on:{hour:Number(m[1]),minute:Number(m[2])},repeats:true,allowWhileIdle:true},
        sound:useAdhan?adhanChannelFor(prefs.muezzin,prefs.adhanStyle).sound:undefined
      })
    }
    if(prefs.fasting){
      notifs.push({
        id:9106,
        title:'تذكير رفيق بالصيام والنوافل',
        body:'راجع التقويم الهجري في العبادات لصيام الاثنين والخميس والأيام البيض.',
        schedule:{on:{hour:20,minute:30},repeats:true,allowWhileIdle:true}
      })
    }
    if(notifs.length){try{await ln.schedule({notifications:notifs})}catch{await ln.schedule({notifications:notifs.map(n=>({...n,schedule:{on:n.schedule.on,repeats:true}}))})}}
    return true
  }catch{return false}
}

export async function scheduleFamilyReminderNotification(idNum, title, body, atDate) {
  const ln = await getLN()
  if (!ln || !atDate) return false
  try {
    const perm = await ln.requestPermissions()
    if (perm?.display !== 'granted') return false
    await ln.createChannel({
      id: 'rafeeq_family_v1',
      name: 'تذكيرات الأسرة والأدوية',
      description: 'تنبيهات عالية الأهمية للأدوية والتطعيمات',
      importance: 5,
      visibility: 1,
      vibration: true
    }).catch(() => {})
    const fNotif={id:Number(idNum)||Math.floor(2000+Math.random()*7000),channelId:'rafeeq_family_v1',title,body,schedule:{at:new Date(atDate),allowWhileIdle:true}}
    try{await ln.schedule({notifications:[fNotif]})}catch{await ln.schedule({notifications:[{...fNotif,schedule:{at:new Date(atDate)}}]})}
    return true
  } catch { return false }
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

export async function previewRafeeqChime(){
  stopAdhanPreview()
  try{
    const a=new Audio('/audio/rafeeq_chime.mp3')
    previewAudio=a
    a.onended=()=>{stopAdhanPreview()}
    await a.play()
    return true
  }catch{return false}
}

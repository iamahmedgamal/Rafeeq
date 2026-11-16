const KEY='rfq_notif_prefs'

// NOTE: the bundled audio files are short placeholder tones, not adhan recordings.
// Labels stay neutral until licensed recordings are added (see docs/AUDIO_ASSETS.md).
// To ship real recordings: replace the files, keep the file names, and restore the reciter labels.
export const MUEZZINS=[
  {id:'cairo_abdulbasit',label:'نغمة هادئة (مقام حجاز)',url:'/audio/adhan_cairo.mp3',raw:'adhan_cairo',notes:[440,466.16,587.33,554.37,440]},
  {id:'makkah',label:'نغمة الحرم (مقام صبا)',url:'/audio/adhan_makkah.mp3',raw:'adhan_makkah',notes:[523.25,587.33,622.25,587.33,523.25]},
  {id:'husary',label:'نغمة مصرية (مقام راست)',url:'/audio/adhan_husary.mp3',raw:'adhan_husary',notes:[392,440,493.88,587.33,523.25]}
]

// Android plays a channel's sound, so each selectable sound gets its own channel.
export function adhanChannelFor(muezzinId){
  const m=MUEZZINS.find(x=>x.id===muezzinId)||MUEZZINS[0]
  return {id:`rafeeq_adhan_${m.raw}`,sound:`${m.raw}.mp3`}
}

export const ADHAN_STYLES=[
  {id:'full',label:'أذان كامل'},
  {id:'takbir',label:'أول الأذان (التكبيرتين)'},
  {id:'silent',label:'تنبيه صامت'}
]

export const DEFAULT_NOTIF_PREFS={
  prayers:{Fajr:'adhan',Dhuhr:'adhan',Asr:'adhan',Maghrib:'adhan',Isha:'adhan'},
  adhanStyle:'full',
  muezzin:'cairo_abdulbasit',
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
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext
    if(Ctx){
      const ctx=new Ctx()
      const seq=style==='takbir'?(m.notes||[440,554,659]).slice(0,3):(m.notes||[440,466,587,554,440])
      let t=ctx.currentTime
      seq.forEach(freq=>{
        const osc=ctx.createOscillator()
        const gain=ctx.createGain()
        osc.type='triangle'
        osc.frequency.setValueAtTime(freq,t)
        gain.gain.setValueAtTime(0.001,t)
        gain.gain.linearRampToValueAtTime(0.12,t+0.06)
        gain.gain.exponentialRampToValueAtTime(0.001,t+0.42)
        osc.connect(gain);gain.connect(ctx.destination)
        osc.start(t);osc.stop(t+0.45)
        t+=0.42
      })
      previewTimer=setTimeout(()=>{try{ctx.close()}catch{};if(onEnded)onEnded()},seq.length*430+150)
      return {ok:true}
    }
    const audio=new Audio(m.url)
    previewAudio=audio
    audio.onended=()=>{stopAdhanPreview();if(onEnded)onEnded()}
    await audio.play()
    return {ok:true}
  }catch(e){
    stopAdhanPreview()
    return {ok:false,reason:e?.message||'play_error'}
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
      id:'rafeeq_adhan_v1',
      name:'أذان وتنبيهات الصلاة',
      description:'تنبيهات مواقيت الصلاة والأذان في رفيق',
      importance:5,
      visibility:1,
      sound:'adhan.mp3',
      vibration:true
    })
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
      await ln.schedule({
        notifications:[{
          id:9999,
          channelId:prefs.adhanStyle==='silent'?undefined:'rafeeq_adhan_v1',
          title:'تجربة إشعار الأذان — رفيق',
          body:prefs.adhanStyle==='silent'?'تنبيه صامت شغّال بنجاح!':'حي على الصلاة — إشعار الأذان شغّال بنجاح!',
          schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true},
          sound:prefs.adhanStyle==='silent'?undefined:'adhan.mp3'
        }]
      })
      return {ok:true,msg:'تم جدولة إشعار التجربة! اقفل الشاشة وهيوصلك خلال 5 ثواني.'}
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
    await ln.cancel({ids:ids.map(id=>({id}))}).catch(()=>{})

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
        channelId:useAdhan?adhanChannelFor(prefs.muezzin).id:undefined,
        title:`حان الآن موعد صلاة ${label}`,
        body:useAdhan?(prefs.adhanStyle==='takbir'?'الله أكبر — أول الأذان':'حي على الصلاة — اضغط لفتح المواقيت والأذكار'):'تذكير هادئ بموعد الصلاة',
        schedule:{on:{hour:Number(m[1]),minute:Number(m[2])},repeats:true,allowWhileIdle:true},
        sound:useAdhan?adhanChannelFor(prefs.muezzin).sound:undefined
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
    if(notifs.length)await ln.schedule({notifications:notifs})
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
    await ln.schedule({
      notifications: [{
        id: Number(idNum) || Math.floor(2000 + Math.random() * 7000),
        channelId: 'rafeeq_family_v1',
        title,
        body,
        schedule: { at: new Date(atDate), allowWhileIdle: true }
      }]
    })
    return true
  } catch { return false }
}

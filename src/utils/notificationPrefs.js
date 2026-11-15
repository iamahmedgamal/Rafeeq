const KEY='rfq_notif_prefs'

export const DEFAULT_NOTIF_PREFS={
  prayers:{Fajr:'adhan',Dhuhr:'adhan',Asr:'adhan',Maghrib:'adhan',Isha:'adhan'},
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

let LN=null
async function getLN(){
  if(LN)return LN
  try{
    const mod=await import('@capacitor/local-notifications')
    LN=mod.LocalNotifications
    return LN
  }catch{return null}
}

export async function scheduleWorshipNotifications(timings){
  const ln=await getLN()
  if(!ln||!timings)return false
  try{
    const perm=await ln.requestPermissions()
    if(perm?.display!=='granted')return false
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
      notifs.push({
        id,
        title:`حان الآن موعد صلاة ${label}`,
        body:mode==='adhan'?'حي على الصلاة — اضغط لفتح المواقيت والأذكار':'تذكير هادئ بموعد الصلاة',
        schedule:{on:{hour:Number(m[1]),minute:Number(m[2])},repeats:true,allowWhileIdle:true},
        sound:mode==='adhan'?'adhan.mp3':undefined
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

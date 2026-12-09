import { useEffect, useState } from 'react'
import { LocalNotifications } from '@capacitor/local-notifications'
import { cairoDay, dailyCardOn, dailyCardReminders } from '../utils/dailyCards'
import { readPersonalCards } from '../utils/dailyCardPersonal'
import { withReadLabel } from '../utils/dailyCardRotation'
import { recordDailyCard } from '../utils/dailyCardLog'
import { getNotifPrefs, isWithinQuietHours, saveNotifPrefs } from '../utils/notificationPrefs'
import { isNative, syncGroup } from '../utils/reminders'
import { openAppSettings } from '../utils/nativeSystem'

const preference='rfq_daily_card_notice'
const optedIn=()=>{try{return localStorage.getItem(preference)==='1'}catch{return false}}
let pending=Promise.resolve()

export function useDailyCardNotifications(config,available) {
  useEffect(()=>{
    if(!isNative())return
    let active=true
    const sync=()=>{
      pending=pending.catch(()=>{}).then(()=>{
        if(!active)return
        const prefs=getNotifPrefs()
        const items=available&&optedIn()&&prefs.general
          ? dailyCardReminders(config,Date.now(),date=>isWithinQuietHours(date.getHours(),date.getMinutes(),prefs.quietHours))
          : []
        if(!items.length){
          const previous=JSON.parse(localStorage.getItem('rfq_rem_ids')||'{}')
          if(!previous['daily-card']?.length)return
        }
        return syncGroup('daily-card',items)
      })
      pending.catch(()=>{})
    }
    sync()
    window.addEventListener('rfq_notification_prefs',sync)
    document.addEventListener('visibilitychange',sync)
    return()=>{active=false;window.removeEventListener('rfq_notification_prefs',sync);document.removeEventListener('visibilitychange',sync)}
  },[config,available])
}

export default function DailyCardHome({config,lang='ar',openCard,titleHidden=false}) {
  const en=lang==='en'
  const [day,setDay]=useState(()=>cairoDay())
  const [enabled,setEnabled]=useState(optedIn)
  const [message,setMessage]=useState('')
  const [working,setWorking]=useState(false)
  const [needSettings,setNeedSettings]=useState(false)
  const [quiet,setQuiet]=useState(()=>getNotifPrefs().quietHours||{enabled:false,from:'23:00',to:'07:00'})
  // «اقفل تذكير البطاقة» بيقول إن التذكير شغال. لو أندرويد رافض الإشعارات، الكلمة دي غلط، فبنسأل النظام
  // الحقيقة وبنقولها بدل ما الزرار يوعد بتنبيه مستحيل يوصل.
  const [permBlocked,setPermBlocked]=useState(false)
  useEffect(()=>{
    if(!isNative())return
    const read=()=>{LocalNotifications.checkPermissions().then(p=>setPermBlocked(p?.display!=='granted')).catch(()=>{})}
    read()
    document.addEventListener('visibilitychange',read)
    window.addEventListener('rfq_notification_prefs',read)
    return()=>{document.removeEventListener('visibilitychange',read);window.removeEventListener('rfq_notification_prefs',read)}
  },[])
  useEffect(()=>{
    const update=()=>setDay(cairoDay())
    const timer=setInterval(update,60000)
    document.addEventListener('visibilitychange',update)
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  const card=withReadLabel(dailyCardOn(config,day,readPersonalCards(day)),day)
  // اليوم اللي البطاقة بتظهر فيه بيتكتب في السجل هنا، عشان «الأيام اللي فاتت» تبقى أيام حقيقية بس.
  useEffect(()=>{if(card)recordDailyCard(day,card)},[day,card?.id])
  if(!card)return null
  const toggle=async()=>{
    setWorking(true)
    try{
      if(!enabled){
        const old=await LocalNotifications.checkPermissions()
        const permission=old.display==='granted'?old:await LocalNotifications.requestPermissions()
        if(permission.display!=='granted'){
          setMessage(en?'Allow notifications in Android settings first.':'اسمح بالإشعارات من إعدادات أندرويد الأول.')
          setNeedSettings(true)
          return
        }
      }
      localStorage.setItem(preference,enabled?'0':'1')
      setEnabled(!enabled)
      setMessage('');setNeedSettings(false)
      window.dispatchEvent(new Event('rfq_notification_prefs'))
    }catch{setMessage(en?'The reminder setting could not be saved.':'إعداد التذكير ما اتحفظش.')}
    finally{setWorking(false)}
  }
  const label=en?'Open the card':'افتح البطاقة'
  const blockedReminder=!!(openCard&&enabled&&isNative()&&permBlocked)
  const updateQuiet=next=>{setQuiet(next);saveNotifPrefs({...getNotifPrefs(),quietHours:next})}
  const wrap = titleHidden ? 'flex flex-wrap items-center justify-start gap-3' : 'rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2'
  return <section className={wrap}>
    <h2 dir="auto" className={titleHidden?'sr-only':'mb-2 text-lg font-extrabold'}>{card.title}</h2>
    <div className="flex flex-wrap items-center gap-3">
      {openCard?<button type="button" onClick={()=>openCard(card.id)} className="rf-tap rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white dark:border dark:border-brand-light">{label}</button>:
        <a href={`?card=${encodeURIComponent(card.id)}&lang=${lang}`} className="rf-tap rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white dark:border dark:border-brand-light">{label}</a>}
      {openCard&&isNative()&&config?.daily?.notices&&<button type="button" disabled={working} aria-pressed={enabled} onClick={toggle} className="inline-flex min-h-11 items-center text-sm underline">{enabled?(en?'Turn off reminder':'اقفل تذكير البطاقة'):(en?'Remind me':'فكّرني بالبطاقة')}</button>}
    </div>
    {openCard&&enabled&&config?.daily?.notices&&<details className="mt-3 text-sm" open={quiet.enabled}>
      <summary className="cursor-pointer">{en?'Quiet hours':'ساعات الهدوء'}</summary>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label><input type="checkbox" checked={quiet.enabled} onChange={event=>updateQuiet({...quiet,enabled:event.target.checked})}/> {en?'Skip reminders during quiet hours':'تخطّي التذكير في ساعات الهدوء'}</label>
        {quiet.enabled&&<><label>{en?'From':'من'} <input className="min-h-11" dir="ltr" type="time" value={quiet.from} onChange={event=>updateQuiet({...quiet,from:event.target.value})}/></label>
          <label>{en?'Until':'لحد'} <input className="min-h-11" dir="ltr" type="time" value={quiet.to} onChange={event=>updateQuiet({...quiet,to:event.target.value})}/></label></>}
      </div>
    </details>}
    {blockedReminder&&<p role="status" className="mt-2 text-sm font-semibold text-amber-700 dark:text-amber-300">{en?'Notifications are refused, so this reminder will not arrive. Allow them in Android settings.':'الإشعارات مرفوضة، فالتذكير ده مش هيوصلك. اسمح بيها من إعدادات أندرويد.'}</p>}
    {message&&<p role="status" className="mt-2 text-sm">{message}</p>}
    {(needSettings||blockedReminder)&&<button type="button" onClick={()=>openAppSettings()} className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-3 text-sm font-bold">{en?'Open Android settings':'افتح إعدادات أندرويد'}</button>}
  </section>
}

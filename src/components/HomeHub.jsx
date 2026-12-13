import { prayerCityLabel, PRAYER_CITY_COORDS } from '../utils/prayerCities'
import { dayCardTileTitle, homeTilesWithDayCard } from '../utils/homeTiles'
import { hijriHomeLabel } from '../utils/hijriEgypt'
import { dayTimesUsable } from '../utils/highLatitude'
import { dayHijri, hijriLineForDay, nextDateKey } from '../utils/dailyEvents'
import { liveLineForDay } from '../utils/liveLine'
import { arDateTime, hijriWords, weekdayAr, remainingAr, remainingClock, arDate, todayIso } from '../utils/dateFormat'
import { applyLiveCards, LIVE_CARD_IDS, liveSection } from '../utils/liveControl'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Plus, ChevronLeft, ChevronRight, FileText, HelpCircle, MapPin, RotateCcw } from 'lucide-react'
import { fetchLocalWeather } from '../utils/freeApis'
import { useExchangeRates } from '../utils/useExchangeRates'
import { exchangeRateLabel } from '../utils/exchangeDisplay'
import { createHoldTimer } from '../utils/pressHold'
import { getDatedPrayerState, getFastingReminder, prayerDayLabel } from '../utils/worshipHelpers'
import { getCoordsIfAllowed, getLocationPermissionState, LOCATION_DENIED_HINT, onLocationPermission } from '../utils/location'
import { haptic } from '../utils/haptics'
import { formatPrayerTime, localDateKey } from '../utils/prayerCalendar'
import { loadPrayerSchedule, prayerCityPreference, prayerCountryCityPreference, prayerCountryPreference, prayerLocation, readPrayerSchedule, savePrayerSchedule } from '../utils/prayerSchedule'
import { clearObsoleteGpsPrayerNotifications, scheduleWorshipNotifications } from '../utils/notificationPrefs'
import { syncAllWidgets } from '../utils/widgets'
import { expensesCardCaption, expensesWidgetData } from '../utils/expensesStore'
import HomeSectionsHeader from './HomeSectionsHeader'
import FitWords from './FitWords'
import { arCount, MEMBERS_FORMS } from '../utils/arPlural'
import { isChildMember } from '../utils/entitlements'
import { BUILTIN } from '../data/services'
import { upcomingTrip } from '../utils/tripBasket'
import { usePageVisible } from '../utils/usePageVisible'
import askGlyph from '../assets/ask-mujarreb.png'
import { FRIDAY_KAHF_LINE } from '../utils/notificationPrefs'
// Every service id the app can open. overlayServices only enriches the rows it is given, it never adds an
// id, so this set is the whole catalog and a row outside it can never be opened.
const SERVICE_IDS = new Set(BUILTIN.map((row) => row.id))

const ls={
  getJson:(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}},
  setJson:(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}}
}

// The governorate the prayer schedule already falls back to (prayerCityPreference defaults to Cairo), so the
// weather line can be named for it instead of being left empty on a first launch.
const HOME_FALLBACK_CITY='Cairo'

export default function HomeHub({live,cards,SearchComponent,searchSections=[],openPortal,openService,visited,recent=[],openTour,onAddExpense=()=>{},disabledTabs=[],setWorshipSub=()=>{},t=(k=>k),lang='ar',remoteCfg={},dayCard=null}){
  const sectionActive=id=>liveSection(live,id).state==='active'
  const worshipActive=sectionActive('worship')
  const abroadActive=sectionActive('abroad')
  const [weather,setWeather]=useState(null)
  const {snapshot:fx}=useExchangeRates(abroadActive)
  const [,setTick]=useState(0)
  const [resume,setResume]=useState(0)
  // 9 Dec: coming back to the app is not the same as opening it. A person returns to it twenty times a day, and every
  // return was reading GPS and making two network calls. A return now refreshes at most once every five minutes; a
  // change of the Cairo day refreshes regardless, so the prayer times never sit on yesterday's.
  const lastSync=useRef({at:0,day:''})
  const [prayerMigrationError,setPrayerMigrationError]=useState(false)
  // No times and a refused location look identical on the card until it says why. This is that why.
  const [locDenied,setLocDenied]=useState(false)
  // Read on mount, again whenever the answer changes somewhere in the app, and again on the way back
  // from Android settings. Mount alone is not enough: this card is already mounted behind the setup
  // sheet when the person refuses location there.
  useEffect(()=>{
    let live=true
    const read=()=>getLocationPermissionState().then(v=>{if(live)setLocDenied(v==='denied')}).catch(()=>{})
    read()
    const off=onLocationPermission(read)
    const onBack=()=>{ if(document.visibilityState!=='hidden') read() }
    window.addEventListener('focus',onBack); document.addEventListener('visibilitychange',onBack)
    return()=>{live=false;off();window.removeEventListener('focus',onBack);document.removeEventListener('visibilitychange',onBack)}
  },[])
  const [schedule,setSchedule]=useState({snapshot:null,calendar:[]})
  const pt=schedule.snapshot
  const todayKey=localDateKey(new Date(),pt?.timezone||'Africa/Cairo')

  useEffect(()=>{
    // 9 Dec: the minute clock re-rendered the whole home for the countdown, and it did it in a hidden tab too - the
    // browser throttles background timers to about a minute anyway, so it bought nothing and cost a reconcile a
    // minute on a phone that stays open all day. The clock reads visibility now. The handler below still ticks the
    // moment the app comes back, so the countdown is never stale on return.
    const tick=()=>{if(!document.hidden){setTick(x=>x+1);setResume(x=>x+1)}}
    const iv=setInterval(()=>{if(!document.hidden)setTick(x=>x+1)},60000)
    document.addEventListener('visibilitychange',tick)
    return()=>{clearInterval(iv);document.removeEventListener('visibilitychange',tick)}
  },[])

  useEffect(()=>{
    let live=true
    const syncLocationData=async()=>{
      // no permission dialog on launch: use GPS only if already allowed, otherwise the saved city
      const pos=await getCoordsIfAllowed().catch(()=>({ok:false}))
      const savedCity=prayerCityPreference()
      const savedCoords=PRAYER_CITY_COORDS[savedCity]
      // GPS when it is already allowed, otherwise the governorate the person picked. With neither, the app's own
      // default governorate - the one the prayer times on this screen already use - is read and named on the line:
      // 10 Dec, Ahmed (item 3) asked for «المكان + الحرارة» on the thin line, and a first launch had neither GPS
      // nor a chosen governorate, so the line showed no temperature at all.
      const fallbackCity=savedCity||HOME_FALLBACK_CITY
      const fallbackCoords=savedCoords||PRAYER_CITY_COORDS[fallbackCity]
      const coords=pos?.ok&&Number.isFinite(pos.lat)&&Number.isFinite(pos.lng)?{lat:pos.lat,lng:pos.lng}
        :fallbackCoords?{lat:fallbackCoords[0],lng:fallbackCoords[1],city:prayerCityLabel(fallbackCity)}:null
      fetchLocalWeather(coords).then(w=>{if(live)setWeather(w||null)}).catch(()=>{})
      if(!worshipActive||!live)return
      const cleared=await clearObsoleteGpsPrayerNotifications()
      if(!live)return
      setPrayerMigrationError(!cleared)
      if(!cleared){setSchedule({snapshot:null,calendar:[]});return}
      // The country chosen on the prayers screen has to reach the widget and the notifications too,
      // otherwise a user who picks Nigeria sees Nigeria's times on that screen and Cairo's on the home
      // widget. «مصر» means the governorate and town picker, not the country point.
      const prefCountry=prayerCountryPreference()
      const prefCountryCity=prayerCountryCityPreference()
      const location=prayerLocation(prayerCityPreference(),pos,prefCountry==='EG'?'':prefCountry,prefCountry==='EG'?'':prefCountryCity)
      const cache=readPrayerSchedule(location)
      setSchedule(cache)
      try{
        const next=await loadPrayerSchedule(location)
        if(!live)return
        savePrayerSchedule(next)
        setSchedule(next)
        if(next.refreshed&&next.snapshot.dateKey===localDateKey(new Date(),next.snapshot.timezone)){
          scheduleWorshipNotifications(next.snapshot.timings,next.calendar,next.snapshot).catch(()=>{})
          syncAllWidgets().catch(()=>{})
        }
      }catch{}
    }
    // A return within five minutes on the same day keeps what is on screen. The first run after a fresh open has
    // at=0, so it always syncs; so does any change of day.
    const now=Date.now()
    const due=todayKey!==lastSync.current.day||now-lastSync.current.at>=5*60*1000
    if(lastSync.current.at&&!due)return()=>{live=false}
    lastSync.current={at:now,day:todayKey}
    syncLocationData()
    return()=>{live=false}
  },[todayKey,worshipActive,abroadActive,resume])

  const cardTitle=c=>c.id==='cards'?(lang==='en'?'Rafeeq cards':c.t):c.id==='products'?(lang==='en'?'Products & alternatives':c.t):(lang==='ar'&&remoteCfg?.labels?.[c.id]?.trim())||t('card_'+c.id+'_t')||c.t
  const cardDesc=c=>c.id==='cards'?(lang==='en'?'Preview and share public cards':c.d):c.id==='products'?(lang==='en'?'Search by name or barcode':c.d):t('card_'+c.id+'_d')||c.d
  const orderedCards=cards
  // The order lives in localStorage under 'rfq_home_order' and nowhere else. It does not survive a
  // reinstall, a cleared browser or a new device, and it is not part of the profile that follows the
  // account. Do not read this key as a synced user preference: moving it to the profile is an open
  // decision, not a missing line.
  const [userOrder,setUserOrder]=useState(()=>{const v=ls.getJson('rfq_home_order',null);return Array.isArray(v)?v.filter(x=>typeof x==='string'):null})
  const [editOrder,setEditOrder]=useState(false)
  const saveOrder=next=>{setUserOrder(next);if(next)ls.setJson('rfq_home_order',next);else{try{localStorage.removeItem('rfq_home_order')}catch{}}}
  const baseItems=(live?.cards?.length?applyLiveCards(orderedCards,live,lang):['expenses','products','community','bills','cards','services','transit','worship','vault','schools','goals','emergency','abroad'].map(id=>orderedCards.find(c=>c.id===id))).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
  const userOrderedCards=userOrder?[...userOrder.map(id=>baseItems.find(c=>c.id===id)).filter(Boolean),...baseItems.filter(c=>!userOrder.includes(c.id))]:baseItems
  const moveCard=(id,dir)=>{const ids=userOrderedCards.map(c=>c.id),i=ids.indexOf(id),j=i+dir;if(i<0||j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];saveOrder(ids)}
  // Long-press drag reordering (pointer events; no dependency). Arrows stay as the keyboard fallback.
  const cardRefs=useRef({})
  const pressRef=useRef(null)
  const holdRef=useRef(null)
  if(!holdRef.current)holdRef.current=createHoldTimer()
  const hold=holdRef.current
  const dragState=useRef(null)
  const [drag,setDrag]=useState(null)
  const [ghost,setGhost]=useState(null)

  const finishDrag=cancel=>{
    const st=dragState.current
    hold.stop()
    pressRef.current=null
    if(st&&!cancel){
      const ids=st.ids.slice(),from=ids.indexOf(st.id)
      if(from>=0&&st.to!=null&&st.to!==from){ids.splice(from,1);ids.splice(st.to,0,st.id);saveOrder(ids)}
    }
    dragState.current=null;setDrag(null);setGhost(null)
  }

  // Press and hold a section card to arrange the grid. With no arrange pill on the browsing screen, the hold is
  // the way in: the same gesture the reorder hint already describes, and the card you held comes up in your hand
  // instead of the grid just switching modes. A tap still opens the section, because the hold marks itself.
  const holdEntry=useRef(false)
  const onCardPointerDown=(c,items,e)=>{
    if(e.target.closest&&e.target.closest('[data-rf-arrow]'))return
    pressRef.current={id:c.id,x:e.clientX,y:e.clientY,lastY:e.clientY,moved:false}
    hold.start(()=>{
      const p=pressRef.current
      if(!p||p.moved)return
      const ids=items.map(it=>it.id)
      const el=cardRefs.current[c.id]
      const r=el?el.getBoundingClientRect():null
      dragState.current={id:c.id,ids,to:ids.indexOf(c.id)}
      setGhost(r?{x:r.left,y:r.top,w:r.width,h:r.height,dx:p.x-r.left,dy:p.y-r.top}:null)
      setDrag({id:c.id,to:ids.indexOf(c.id),card:c})
      haptic(12)
      if(!editOrder){holdEntry.current=true;setEditOrder(true)}
    })
  }

  // The release listeners are attached for the whole screen, not only in arrange mode. Gated on editOrder a
  // normal press reached the hold timer and turned the grid into arrange mode by itself, and a quick tap left
  // the timer armed so its haptic landed after the card was already gone. Ahmed, 8 Dec.
  useEffect(()=>{
    const move=e=>{
      const p=pressRef.current
      if(!dragState.current){
        if(!p)return
        const dy=p.lastY-e.clientY
        if(Math.abs(e.clientY-p.y)>8||Math.abs(e.clientX-p.x)>8){p.moved=true;hold.stop()}
        if(p.moved&&dy&&dragState.current)window.scrollBy(0,dy)
        p.lastY=e.clientY
        return
      }
      const st=dragState.current
      let best=st.to,bd=1e9
      st.ids.forEach((id,idx)=>{const el=cardRefs.current[id];if(!el)return;const r=el.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;const d=Math.hypot(e.clientX-cx,e.clientY-cy);if(d<bd){bd=d;best=idx}})
      if(best!==st.to){st.to=best;setDrag(d=>d&&d.id===st.id?{...d,to:best}:d)}
      setGhost(g=>g?{...g,x:e.clientX-g.dx,y:e.clientY-g.dy}:g)
      if(e.clientY<90)window.scrollBy(0,-14)
      else if(e.clientY>window.innerHeight-110)window.scrollBy(0,14)
    }
    const up=()=>{hold.stop();if(dragState.current)finishDrag(false);else pressRef.current=null}
    const cancel=()=>{hold.stop();if(dragState.current)finishDrag(true);else pressRef.current=null}
    window.addEventListener('pointermove',move,{passive:true})
    window.addEventListener('pointerup',up)
    window.addEventListener('pointercancel',cancel)
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel)}
  },[])

  useEffect(()=>{if(!editOrder)finishDrag(true)},[editOrder])

  // The errand the card offers is read through the same rule the «مشاويري» button counts with
  // (utils/tripBasket.js): a row is a trip only while the catalog answers for its service. Taking the
  // first stored row instead offered a card for a service nothing could open, and no screen could
  // reach the errand to remove it.
  const nextTrip=sectionActive('services')?upcomingTrip(ls.getJson('rfq_trips',[]),id=>SERVICE_IDS.has(id)):null

  const calendar=schedule.calendar
  const todayCalendarDay=calendar?.find?.(d=>d?.dateKey===todayKey)||(pt?.dateKey===todayKey?pt:null)
  // A day whose times the app cannot stand behind has no next prayer to count down to: the card keeps its place
  // and drops the clock, and the prayer screen carries the reason.
  const dated=getDatedPrayerState(pt,calendar)
  const np=dayTimesUsable(pt)?dated.next:null
  const prayerProgress=dayTimesUsable(pt)?dated.progress:null
  const docVisible=usePageVisible()
  // v5: the countdown is a live clock, so it needs a second, not a minute. The interval only runs while the page is
  // visible, and the value is recomputed from the prayer's own instant on every tick, never decremented: a phone that
  // slept through an hour shows the right number on the first frame back.
  const [clockMs,setClockMs]=useState(()=>Date.now())
  useEffect(()=>{
    if(!docVisible)return
    setClockMs(Date.now())
    const id=setInterval(()=>setClockMs(Date.now()),1000)
    return ()=>clearInterval(id)
  },[docVisible])
  const prayerPlace=pt?.locationIsGps
    ? (weather?.isGps&&weather.coordTag===pt.coordTag&&weather.city!=='موقعك الحالي'?weather.city:
        pt.gov&&!/GPS|موقعك الحالي/.test(pt.gov)?pt.gov:'حسب موقع الجهاز')
    : prayerCityLabel(pt?.city||pt?.gov)

  // The fasting line reads the same resolved day as the date above it, and an unsettled day is passed as
  // unsettled so it can only say that the month edge is near.
  const todayHijriDay=pt?.dateKey===todayKey?dayHijri({dateKey:todayKey,calendarDay:todayCalendarDay,snapshot:pt}):null
  // The one line under the prayer card: the occasion of the day, tomorrow's fast, Friday's Kahf, or the fasting rule
  // the app already had. It is chosen in one place (utils/liveLine.js) so the card cannot say two things about one
  // day, and tomorrow's Hijri day is resolved the same way today's is, so «غدًا يوم عرفة» is only said when Egypt's
  // announcement settles tomorrow too.
  const fastingToday=todayHijriDay?.date?getFastingReminder(todayHijriDay.date,new Date(),pt.timezone,{unresolved:!todayHijriDay.resolved}):null
  const tomorrowKey=nextDateKey(todayKey)
  const tomorrowCalendarDay=calendar?.find?.(d=>d?.dateKey===tomorrowKey)||null
  const tomorrowHijriDay=todayHijriDay?.date?dayHijri({dateKey:tomorrowKey,calendarDay:tomorrowCalendarDay,snapshot:pt}):null
  const fr=todayHijriDay?.date?liveLineForDay({dateKey:todayKey,hijri:todayHijriDay.date,resolved:todayHijriDay.resolved,hijriSource:todayHijriDay.source,tomorrowHijri:tomorrowHijriDay?.date||'',tomorrowResolved:tomorrowHijriDay?.resolved===true,fasting:fastingToday}):null
  // The day of the next prayer, and only when it is not today: a countdown and a clock time say the rest.
  const npDay=np?.dateKey?prayerDayLabel(np.dateKey,todayKey,lang):''
  const hrs=np?Math.floor(np.minsLeft/60):0
  const mins=np?np.minsLeft%60:0
  const remainingText=remainingAr((hrs||0)*60+mins)
  // `np.at` is a Date, not epoch ms: `Number.isFinite(Date)` is false, which is why the timer rendered nothing.
  const nextAtMs=np?new Date(np.at).getTime():NaN
  const remainingMs=Number.isFinite(nextAtMs)?Math.max(0,nextAtMs-clockMs):null
  const clockText=remainingMs===null?'':remainingClock(remainingMs)
  // The live line: a Friday says its two clauses (the same constant the Friday notification uses), any other day
  // keeps getFastingReminder's own copy. Occasion only is gold; the rest is white.
  const fridayLine=weekdayAr(new Date()).includes('جمعة')
  const liveLine=fridayLine
    ? (()=>{const [occasion,...rest]=FRIDAY_KAHF_LINE.split(' · ');return {occasion,detail:rest.join(' · ')}})()
    // The hijri-edge reminder is one 67-character sentence with no short form, and the card's box is 326x20dp with
    // nowrap, so it does not go on the card at all: the notification still fires and the prayer screen explains it.
    // For the rest, the detail is the reminder's first clause, and it is printed only when title · clause fits the
    // box (32 characters is the budget the 25-character sunnah line sets at 220.6dp of 326dp). A clause that does not
    // fit drops to the occasion alone rather than spilling past the card's edge.
    : (fr&&fr.kind!=='boundary'?(()=>{const short=fr.detail.split('.')[0].trim();return {occasion:fr.title,detail:(short&&(fr.title+' · '+short).length<=32)?short:''}})():null)
  const welcomeTitle=(lang==='ar'&&remoteCfg?.welcomeTitle?.trim())||(lang==='en'?'What would you like to get done today?':'إيه اللي محتاج تخلصه النهارده؟')
  // The tour card is for someone who has not taken the tour. App marks tour_done when it closes, whether the
  // person finished it or skipped it, so the card does not come back to a person who has already been through it.
  const tourPending=(()=>{try{return localStorage.getItem('tour_done')!=='1'}catch{return true}})()
  const Chev=lang==='en'?ChevronRight:ChevronLeft
  // The two runs that must not reorder inside an Arabic line: the temperature and the rate's number. Written
  // as escapes so the pair is readable in the source, U+2066 (LRI) opening and U+2069 (PDI) closing, and
  // nothing else on the card is isolated.
  const LRI='\u2066', PDI='\u2069'

  // Home dates follow the prayer location; with no cached schedule they follow the phone's own zone, never Cairo.
  const homeZone=pt?.timezone||(typeof Intl!=='undefined'?Intl.DateTimeFormat().resolvedOptions().timeZone:'')
  const todayStr=`${weekdayAr(new Date(),homeZone)} ${arDate(todayIso(new Date(),homeZone))}`
  // One Hijri calendar everywhere: Egypt's announced month row for the day when the place is in Egypt, the
  // provider's own date everywhere else, resolved in one place so the header and the prayer card cannot print
  // two different days. The device's Umm al-Qura calendar is the first-run case only, before any schedule has
  // ever loaded. The announced table can also run out before the next month is published: the date still shows
  // and says which kind of date it is, «(تقدير)» being a calculated day and not Dar al-Ifta's statement.
  const hijriTodayText=hijriLineForDay({ dateKey: todayKey, calendarDay: todayCalendarDay, snapshot: pt })
    ||hijriHomeLabel(hijriWords(new Date(),homeZone),false)
  // The thin line's two ends, and whether there is a line at all: with neither value nothing is drawn under
  // the card rather than an empty row.
  const stripPlace=worshipActive?prayerPlace:''
  const homeRate=abroadActive&&fx?.rates?.USD?exchangeRateLabel(fx.rates.USD):''
  const align=lang==='en'?'text-left':'text-right'
  // Every control on this screen answers a press with the same named answer: 120ms on
  // cubic-bezier(.2,.7,.3,1), a small press-in. Written at the element that uses it so the duration and the
  // curve are readable in the code and not only inside a stylesheet class name.
  const TAP='transition-[transform,background-color,border-color,color] duration-[120ms] ease-[cubic-bezier(.2,.7,.3,1)] active:scale-[.97]'
  // v5 (13 Dec): nothing on the prayer card moves on its own. The pulsing dot, its halo and the progress bar are gone,
  // and the countdown is a plain 1s clock with no animation; the only motion left on this screen is the tile rise,
  // which the reduced-motion rules in index.css remove.

  const [prayerClock,prayerPeriod]=np?formatPrayerTime(np.time,lang).split(' '):['','']
  return <div className="rf-home space-y-4">
    {prayerMigrationError&&<p role="alert" className="rounded-xl border border-red-300 p-3 text-xs text-red-700">تعذر إلغاء تنبيهات الصلاة القديمة. ممكن أوقاتها تكون غير صحيحة؛ اقفل إشعارات رفيق من إعدادات الجهاز مؤقتاً وافتح قسم الصلاة لإعادة المحاولة.</p>}
    <section className="rf-home-intro space-y-3">
      <div className="px-0.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-medium text-slate-600 dark:text-slate-400">{todayStr}</p>
          <div className="flex min-w-0 items-center gap-2">
            {/* 9 Dec, at 320: 126dp of date in a 115dp box, cut mid-word. It wraps to two lines; the badge and the words are unchanged. */}
            <p data-testid="home-hijri-date" className="min-h-[18px] text-[12px] font-medium text-slate-600 dark:text-slate-400">{hijriTodayText}</p>
            {/* The tour's way in, 8 Dec: it was a whole card under the prayer card. It is now a «؟» sitting with
                the greeting it explains, so the screen stops spending a block on it while the way in stays. */}
            {tourPending&&<button type="button" data-testid="home-tour-card" onClick={openTour} aria-label={t('tourTitle')} title={t('tourTitle')} className={'rf-home-tour-q rf-tap '+TAP+' grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-brand dark:border-night-line dark:text-mint'}><HelpCircle size={14} aria-hidden="true"/></button>}
          </div>
        </div>
        <h2 className="overflow-hidden whitespace-nowrap text-[clamp(15px,5.2vw,18px)] font-extrabold leading-relaxed text-nile dark:text-white">{welcomeTitle}</h2>
        <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{lang==='en'?'Find a guide, plan a trip or open your daily tools.':'ابحث عن إجراء، خطّط لمشوارك أو افتح أدواتك.'}</p>
      </div>
      <SearchComponent openPortal={openPortal} openService={openService} sections={searchSections} t={t} lang={lang} remoteCfg={remoteCfg} live={live}/>
    </section>

    {/* The prayer card, 7 Dec: a 134dp body with a strip fused to its bottom edge. Ahmed, 9 Dec (17:11 video):
        «الجيزة» comes out of that green foot, and the place, its temperature and the dollar sit on one thin line
        under the card instead - so the card ends on its own surface now and the line carries both ends. */}
    <div className="space-y-2">
      {worshipActive&&<section aria-label="النهارده" className="rf-prayer-card">
        <button onClick={()=>{setWorshipSub('prayers');openPortal('worship')}} className={'rf-prayer-body rf-tap '+TAP+' '+align}>
          {np
            ?<div className="flex min-h-[52px] items-center justify-between gap-2">
              {/* Reading order: prayer name, then its clock, then the time left. One row, as in Ahmed's frame. */}
              <div className="flex min-w-0 items-center gap-2">
                <span className="whitespace-nowrap text-[28px] font-bold">{np.label}{npDay?<span className="ms-1 text-[12px] font-normal" style={{color:'var(--rf-card-2nd-ink)'}}>{npDay}</span>:null}</span>
                {/* Muse, 13 Dec: a 32dp capsule with 15sp inside it. Its fill, its border and its horizontal padding are not
                decided, so it carries none of them yet - no background, no border, no invented padding - and reads as the
                clock until she gives them. */}
              <span data-testid="home-prayer-clock-capsule" className="rf-prayer-clock-capsule rf-num inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-[16px] border-0 bg-[#F4B942] px-3 text-[15px] font-bold leading-none">{prayerClock}{prayerPeriod?<span className="ms-[3px] text-[13px] font-semibold leading-none">{prayerPeriod}</span>:null}</span>
              </div>
              {/* role=timer, aria-live=off: a screen reader gets the words from remainingAr, never a second-by-second
                  announcement. Each digit sits in a fixed cell so nothing on this line can shift. */}
              {clockText&&<span role="timer" aria-live="off" aria-label={remainingAr(Math.ceil(remainingMs/60000))} data-testid="home-prayer-timer" className="rf-prayer-timer shrink-0">
                {clockText.split('').map((ch,i)=><span key={i} aria-hidden="true" className={ch===':'?'rf-prayer-colon':'rf-prayer-digit'}>{ch}</span>)}
              </span>}
            </div>
            :<><p className="mt-2 text-[18px] font-bold leading-[22px]">{t('tapForPrayer')}</p>{locDenied&&<p data-testid="home-location-denied" className="mt-1 text-[12px] font-normal leading-4" style={{color:'var(--rf-card-2nd-ink)'}}>{LOCATION_DENIED_HINT}</p>}</>}
          {/* v5 §1.1 item 2: the bar sits under the countdown row, not pinned to the card's bottom edge (no mt-auto),
              2dp and rounded, the card's own track and amber, width from prayerProgress and a 1s linear transition. */}
          {np&&prayerProgress&&<div role="progressbar" aria-label={`الوقت الباقي حتى صلاة ${np.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={100-prayerProgress.pct} className="mt-[14px] h-[4px] w-full shrink-0 overflow-hidden rounded-full" style={{background:'var(--rf-card-amber-track)'}}>
            <div className="rf-prayer-fill h-full rounded-full" style={{width:`${100-prayerProgress.pct}%`,background:'var(--rf-card-amber)'}}/>
          </div>}
          {liveLine&&<p data-testid="home-live-line" className="rf-prayer-live mt-3"><span className="rf-prayer-live-occasion">{liveLine.occasion}</span>{liveLine.detail?<><span className="rf-prayer-live-sep">·</span>{liveLine.detail}</>:null}</p>}
        </button>
      </section>}
      {/* Ahmed, 9 Dec (17:11 video): the place left the card's green foot and the dollar left its own row. One
          thin line under the card holds both ends of it now - the place and its temperature at one end, the dollar
          at the other - and each end is its own tap, so nothing on this line is decoration. The ward line («وردك»)
          is not on this card any more: it lives in the worship tab, where the reading happens. */}
      {(stripPlace||homeRate)&&<div data-testid="home-thin-line" className="rf-thin-line">
        {stripPlace&&<button type="button" data-testid="home-place-line" onClick={()=>{setWorshipSub('prayers');openPortal('worship')}} className={'rf-thin-line-end rf-tap '+TAP}>
          <MapPin size={12} className="shrink-0" aria-hidden="true"/>
          <span className="min-w-0 truncate text-[12.5px] font-semibold leading-4">{stripPlace}</span>
          {weather?.temp!=null&&<span className="rf-num shrink-0 text-[12.5px] font-normal leading-4" style={{color:'rgb(var(--c-brand-ink))'}}>{LRI}{weather.temp}°{PDI}</span>}
        </button>}
        {homeRate&&<button type="button" data-testid="home-rate-row" onClick={()=>openPortal('abroad',{section:'currency'})} className={'rf-thin-line-end rf-thin-line-rate rf-tap '+TAP}>
          {/* The row read «دولار = 54.09 ج.م» with nothing saying what the number was. The label names it, and it is
              «الدولار النهارده» rather than «سعر الدولار النهارده» because this end now shares the line with the
              place: at 320 the longer label left the two ends 2dp of air between them. */}
          <span className="min-w-0 truncate text-[12.5px] font-semibold leading-4">الدولار النهارده</span>
          <span className="shrink-0 text-[12.5px] font-normal leading-4 rf-num" style={{color:'rgb(var(--c-brand-ink))'}}>= {LRI}{homeRate}{PDI} ج.م</span>
        </button>}
      </div>}
      {nextTrip&&<button type="button" data-testid="home-trip-row" onClick={()=>nextTrip.svc?openService(nextTrip.svc):openPortal('services')} className={'rf-trip-row rf-tap '+TAP}>
        <FileText size={16} className="shrink-0" style={{color:'var(--rf-card-2nd-ink)'}} aria-hidden="true"/>
        <span className="shrink-0 text-[12.5px] font-semibold leading-4" style={{color:'var(--rf-card-ink)'}}>مشوار قادم</span>
        {nextTrip.name&&<FitWords text={'· '+nextTrip.name} className="min-w-0 flex-1 overflow-hidden whitespace-nowrap text-[12.5px] font-normal leading-4" style={{color:'var(--rf-card-2nd-ink)'}}/>}
        <Chev size={16} className="ms-auto shrink-0" style={{color:'var(--rf-card-2nd-ink)'}} aria-hidden="true"/>
      </button>}
    </div>

    {(lang==='en'?live?.banner?.textEn:live?.banner?.text)&&<div className="flex">
      {live.banner.target&&!disabledTabs.includes(live.banner.target)?<button type="button" onClick={()=>openPortal(live.banner.target)} className={'rf-tap '+TAP+' inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl border border-line bg-white px-3.5 py-2 text-start text-[13px] font-bold text-brand dark:border-night-line dark:bg-night-2 dark:text-mint'}>{lang==='en'?live.banner.textEn:live.banner.text}<Chev size={15} className="shrink-0"/></button>:<p className="rounded-2xl border border-line bg-white px-3.5 py-2 text-sm dark:border-night-line dark:bg-night-2">{lang==='en'?live.banner.textEn:live.banner.text}</p>}
    </div>}

    <section className="space-y-2.5">
      <HomeSectionsHeader title={t('mainSections')} lang={lang} editOrder={editOrder} hasUserOrder={Boolean(userOrder)} onDone={()=>{haptic(8);setEditOrder(false)}} onReset={()=>saveOrder(null)} onEnter={()=>{haptic(8);setEditOrder(true)}}/>
      {(userOrder?[{title:lang==='en'?'My order':'ترتيبي',ids:userOrder}]:live?.cards?.length?[{title:lang==='en'?'Explore Rafeeq':'أقسام رفيق',ids:LIVE_CARD_IDS}]:[
        { title: '', ids: ['expenses','products','community','bills','cards','services','transit','worship','vault','schools','goals','emergency','abroad'] }
      ]).map(grp=>{
        const items=(userOrder?userOrderedCards:live?.cards?.length?applyLiveCards(orderedCards,live,lang):grp.ids.map(id=>orderedCards.find(c=>c.id===id))).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
        if(!items.length)return null
        return <div key={grp.title} className="space-y-1.5 pt-0.5">
          {grp.title&&<p className="px-0.5 text-xs font-extrabold text-slate-500 dark:text-slate-400">{grp.title}</p>}
          {!editOrder?(
          (()=>{const rest=items.slice(5)
            const e=(()=>{try{return expensesWidgetData(localStorage)}catch{return {}}})()
            const spent=String(e.expMain||'').trim()
            const noSpend=!spent||/^0([.,]0+)?\s*(ج\.م)?$/.test(spent)
            const bill=(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_bill_calc_last')||'null');if(!v)return null;const t=(Number(v.elec)||0)+(Number(v.water)||0)+(Number(v.gas)||0);return t>0?t:null}catch{return null}})()
            const byId=id=>items.find(c=>c.id===id)
            const card=(id)=>byId(id)
            const ex=card('expenses'),day=card('cards'),prod=card('products'),ask=card('community'),billCard=card('bills')
            const ProdIcon=prod&&prod.I,AskIcon=ask&&ask.I
            const shell='rounded-[18px] border border-line p-3 text-start dark:border-night-line'
            return <>
              {/* 8 Dec: «مصروفاتك», «بدّل منتجك» and «فواتيرك بكام؟» were three surfaces stacked in the same
                  column. They are one card now: the spend keeps its number and its filled button, and the other
                  two are compact rows inside the same card, each with its own tap. */}
              {/* 9 Dec: the card carried min-h-[104px] with one child, so justify-between dumped the whole
                  surplus under the text: measured at 390 and 320, the button was 51dp tall inside a 104dp card
                  with 40dp of dead space under it and 13dp above. The card hugs its content now (77dp), and
                  nothing inside it changed. */}
              {/* v5 §2: one 58dp row. The glyph is Ahmed's own two-speech-bubbles mark, not a lucide icon, and the
                  description is the only thing allowed to truncate. */}
              {ask&&<div data-testid="home-ask-card" className="flex h-[58px] items-center rounded-[18px] bg-mint-wash dark:bg-brand/15">
                  <button type="button" onClick={()=>openPortal('community')} className={'rf-tap '+TAP+' flex h-full w-full items-center gap-3 px-3.5 text-start'}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#357871]"><img src={askGlyph} alt="" aria-hidden="true" className="h-[22px] w-auto"/></span>
                    <span className="flex min-w-0 items-baseline gap-[9px]">
                      <span className="whitespace-nowrap text-[15px] font-bold text-[#0F4A46] dark:text-mint">{ask.liveTitle||cardTitle(ask)}</span>
                      <span className="min-w-0 truncate text-[12.5px] font-medium text-[#47756D] dark:text-slate-300">{ask.liveDescription||cardDesc(ask)}</span>
                    </span>
                  </button>
                </div>}
              <div data-testid="home-lead-cards" className="space-y-1.5 rounded-[18px] border border-line bg-white p-2.5 text-start dark:border-night-line dark:bg-night-2">
                {ex&&<div data-testid="home-expenses-row" className="rounded-xl bg-mint-wash p-2.5 dark:bg-brand/15">
                  {/* 9 Dec, measured at 320: «مصروف الدورة من 1 ديسمبر · لسه مفيش مصروفات» was 369dp of text
                      in a 133dp box beside «سجّل مصروف», so it broke into three short ragged lines. The summary
                      takes the card's whole width now and the button sits under it: 246dp, two lines at 320 and
                      one line at 360 and 390. The card is 27dp taller and the action is a full-width button, which
                      is also easier to hit. Nothing is shortened and nothing is clamped. */}
                  {/* 9 Dec, the eye pass (Ahmed: «كارت المصروفات الفاضي: سطر واحد»): with nothing spent the card
                      still carried a 19px zero and a stacked green button, so an empty state was the tallest block
                      on the first screen. Empty reads as one line now - the title, the caption, and the action
                      beside it. The moment there is a number the old shape comes back. */}
                  {noSpend
                    ? <div className="flex items-center gap-2">
                        <button type="button" onClick={()=>openPortal('expenses')} className={'rf-tap '+TAP+' min-w-0 flex-1 text-start'}>
                          <span className="block text-[13px] font-bold text-nile dark:text-mint">{ex.liveTitle||cardTitle(ex)}</span>
                          <span className="mt-0.5 block text-[12px] text-slate-600 dark:text-slate-300">{expensesCardCaption(e,noSpend)}</span>
                        </button>
                        <button type="button" onClick={onAddExpense} className="rf-hit rf-tap inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl bg-brand px-3 text-[12px] font-bold text-white">سجّل مصروف</button>
                      </div>
                    : /* v5 §6: one 56dp band split in half. The number and its label on one side, the add action on the
                        other, so the card has no dead middle and the caption that forced the stack is gone. */
                      <div className="flex h-14 overflow-hidden rounded-[18px] border border-[#E7EEEC] bg-white shadow-[0_1px_2px_rgba(15,74,70,.05)] dark:border-night-line dark:bg-night-2">
                        <button type="button" onClick={()=>openPortal('expenses')} className={'rf-tap '+TAP+' flex min-w-0 flex-1 basis-1/2 flex-col items-start justify-center px-[18px] text-start'}>
                          <span className="block text-[12px] font-medium text-[#6B8A84]">{ex.liveTitle||cardTitle(ex)}</span>
                          <span className="mt-0.5 flex items-baseline gap-1">
                            <span className="text-[19px] font-bold tabular-nums text-[#0F4A46] dark:text-white">{spent||'0.00'}</span>
                            <span className="text-[12.5px] font-semibold text-[#7A968F]">ج.م</span>
                          </span>
                        </button>
                        <button type="button" onClick={onAddExpense} aria-label="سجّل مصروف" className="rf-tap flex flex-1 basis-1/2 items-center justify-center border-s border-[#E6F0EB] bg-[#EFF7F3] dark:border-night-line dark:bg-brand/20">
                          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#F7E9C6] text-[#8A6A1F] dark:bg-brass/25 dark:text-brass"><Plus size={18} aria-hidden="true"/></span>
                        </button>
                      </div>}
                </div>}
                {prod&&<button type="button" data-testid="home-products-card" onClick={()=>openPortal('products')} className={'rf-tap '+TAP+' flex w-full items-center gap-2 rounded-xl px-1 py-1.5 text-start'}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint/70 text-nile dark:bg-brand/30 dark:text-mint"><ProdIcon size={17}/></span>
                  <span className="min-w-0 flex-1"><span className="block text-[13px] font-bold text-nile dark:text-white">{prod.liveTitle||cardTitle(prod)}</span><span className="mt-0.5 block truncate text-[12px] leading-4 text-slate-500 dark:text-slate-400">امسح باركود أو اكتب الاسم</span></span>
                  <Chev size={16} className="shrink-0 text-brand dark:text-mint"/>
                </button>}
                {/* 9 Dec, at 360 and 320: the bills line was 297dp of text in a 274dp box at 360 and 234dp at 320, so it
                  ended in an ellipsis - and the number is what the card exists to show. It is clamped at two lines
                  instead: the number stays, the card grows 17dp, and the clamp stops the row growing past two lines. */}
              {billCard&&bill&&<button type="button" onClick={()=>openPortal('bills')} className={'rf-tap '+TAP+' flex w-full items-center gap-2 rounded-xl px-1 py-1.5 text-start'}>
                  <span className="min-w-0 flex-1"><span className="block text-[13px] font-bold text-nile dark:text-mint">{billCard.liveTitle||cardTitle(billCard)}</span><span className="mt-0.5 line-clamp-2 text-[12px] text-slate-600 dark:text-slate-300">فواتير الكهرباء والمياه والغاز · تقدير من حاسبتك: {bill} ج.م</span></span>
                  <Chev size={16} className="shrink-0 text-brand dark:text-mint"/>
                </button>}
              </div>
              {ask&&<div data-testid="home-more-cards" className="grid grid-cols-1 gap-3">

              {(()=>{const tiles=homeTilesWithDayCard(rest,day);if(!tiles.length)return null
                // v5 §5: rows of three, centred, so five tiles read 3 + 2 with no empty cell. Below 360dp the rows
                // hold two, so the same five read 2 + 2 + 1, still centred. The tile itself is untouched.
                const perRow=typeof window!=='undefined'&&window.innerWidth<360?2:3
                const rows=[];for(let i=0;i<tiles.length;i+=perRow)rows.push(tiles.slice(i,i+perRow))
                return <div data-testid="home-small-tiles" className="space-y-2.5">{rows.map((row,ri)=><div key={ri} className="flex justify-center gap-2.5">{row.map((c,i)=>{const Icon=c.I,isDay=c.id==='cards';return <button key={c.id} type="button" onClick={()=>openPortal(c.id)} style={{animationDelay:`${i*20}ms`,flex:'0 0 calc((100% - '+(perRow-1)*10+'px) / '+perRow+')'}} className={'rf-service-card rf-tile-in rf-tap flex min-h-[76px] flex-col items-center justify-center rounded-[18px] border border-line bg-white px-1.5 text-center dark:border-night-line dark:bg-night-2 '+(isDay?'gap-1 py-1.5':'gap-1.5 py-2.5')}>
                <span className={'grid place-items-center rounded-xl bg-mint/70 text-nile dark:bg-brand/30 dark:text-mint '+(isDay?'h-8 w-8':'h-9 w-9')}><Icon size={20}/></span>
                {/* مربّع بطاقة اليوم بيقول عنوان بطاقة النهارده (العنوان القصير)، عشان ما يتقصّرش بنقط */}
                <span className={'text-nile dark:text-white '+(isDay?'line-clamp-2 text-[12px] font-bold leading-[15px]':'text-[12px] font-bold leading-tight')}>{isDay?dayCardTileTitle(dayCard,c.liveTitle||cardTitle(c)):(c.liveTitle||cardTitle(c))}</span>
              </button>})}</div>)}</div>})()}
              </div>}
            </>})()
          ):(
          <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((c,cardIdx)=>{
              const Icon=c.I,big=cardIdx<5
              const tone='bg-mint/70 text-nile dark:bg-brand/30 dark:text-mint'
              const isDragged=drag&&drag.id===c.id
              const isTarget=drag&&drag.to===cardIdx&&drag.id!==c.id
              return <button key={c.id} ref={el=>{cardRefs.current[c.id]=el}} onPointerDown={e=>onCardPointerDown(c,items,e)} onClick={()=>{if(holdEntry.current){holdEntry.current=false;return}if(!editOrder)openPortal(c.id)}} onKeyDown={e=>{if(editOrder&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();moveCard(c.id,e.key==='ArrowUp'?-1:1)}}} className={'rf-service-card rf-tap flex min-w-0 rounded-[18px] border border-line bg-white dark:border-night-line dark:bg-night-2 '+(big?'min-h-[96px] flex-col gap-2.5 p-3 ':'min-h-[56px] flex-row items-center gap-2.5 p-2.5 ')+align+(editOrder?' select-none border-brand ring-1 ring-brand/50 ':'')+(isDragged?' opacity-40 ':'')+(isTarget?' ring-2 ring-brand ring-offset-2 dark:ring-offset-night ':'')} style={editOrder?{touchAction:'none'}:undefined}>
                <span className={(big?'w-full ':'shrink-0 ')+'flex items-start justify-between'}>
                  <span className={(big?'h-11 w-11 ':'h-8 w-8 ')+'grid place-items-center rounded-xl '+tone}><Icon size={big?28:15}/></span>
                  {editOrder&&<span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-brand text-white"><Check size={16}/></span>}
                </span>
                <span className="block min-w-0 break-words">
                  <span className="block text-sm font-bold leading-snug text-nile dark:text-white">{c.liveTitle||cardTitle(c)}</span>
                  {(c.liveDescription||cardDesc(c))&&<span className="mt-0.5 block text-xs leading-[1.45] text-slate-500 dark:text-slate-400">{c.liveDescription||cardDesc(c)}</span>}
                </span>
              </button>
            })}
          </div>
          )}
        </div>
      })}
    </section>

    {drag&&ghost&&createPortal((()=>{const c=drag.card;const Ic=c.I;return <div aria-hidden="true" style={{position:'fixed',left:ghost.x,top:ghost.y,width:ghost.w,height:ghost.h,zIndex:95,pointerEvents:'none'}} className="rounded-[18px] border border-brand/60 bg-white p-3 shadow-2xl dark:border-brand dark:bg-night-2">
      <span className="flex w-full items-start justify-between"><span className="grid h-9 w-9 place-items-center rounded-xl bg-mint-wash text-brand dark:bg-brand/15 dark:text-mint"><Ic size={17}/></span></span>
      <span className="mt-2 block min-w-0 break-words text-sm font-bold leading-snug text-nile dark:text-white">{c.liveTitle||cardTitle(c)}</span>
    </div>})(),document.body)}
  </div>
}


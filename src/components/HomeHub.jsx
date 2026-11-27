import { prayerCityLabel } from '../utils/prayerCities'
import { applyLiveCards, LIVE_CARD_IDS, liveSection } from '../utils/liveControl'
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, CloudSun, DollarSign, FileText, HelpCircle, Pill, RotateCcw, Syringe } from 'lucide-react'
import { fetchLocalWeather } from '../utils/freeApis'
import { useExchangeRates } from '../utils/useExchangeRates'
import { exchangeRateLabel } from '../utils/exchangeDisplay'
import { getDatedPrayerState, getFastingReminder } from '../utils/worshipHelpers'
import { FAMILY_VACCINES } from '../data/family'
import { getCoordsIfAllowed } from '../utils/location'
import { formatPrayerTime, localDateKey } from '../utils/prayerCalendar'
import { loadPrayerSchedule, prayerCityPreference, prayerLocation, readPrayerSchedule, savePrayerSchedule } from '../utils/prayerSchedule'
import { clearObsoleteGpsPrayerNotifications, scheduleWorshipNotifications } from '../utils/notificationPrefs'
import { syncAllWidgets } from '../utils/widgets'

const ls={
  getJson:(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}},
  setJson:(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}}
}

export default function HomeHub({live,cards,SearchComponent,openPortal,openService,visited,recent=[],openTour,disabledTabs=[],setWorshipSub=()=>{},t=(k=>k),lang='ar',remoteCfg={}}){
  const sectionActive=id=>liveSection(live,id).state==='active'
  const worshipActive=sectionActive('worship')
  const abroadActive=sectionActive('abroad')
  const [weather,setWeather]=useState(null)
  const {snapshot:fx}=useExchangeRates(abroadActive)
  const [,setTick]=useState(0)
  const [resume,setResume]=useState(0)
  const [prayerMigrationError,setPrayerMigrationError]=useState(false)
  const [schedule,setSchedule]=useState({snapshot:null,calendar:[]})
  const pt=schedule.snapshot
  const todayKey=localDateKey(new Date(),pt?.timezone||'Africa/Cairo')

  useEffect(()=>{
    const tick=()=>{if(!document.hidden){setTick(x=>x+1);setResume(x=>x+1)}}
    const iv=setInterval(()=>setTick(x=>x+1),60000)
    document.addEventListener('visibilitychange',tick)
    return()=>{clearInterval(iv);document.removeEventListener('visibilitychange',tick)}
  },[])

  useEffect(()=>{
    let live=true
    const syncLocationData=async()=>{
      // no permission dialog on launch: use GPS only if already allowed, otherwise the saved city
      const pos=await getCoordsIfAllowed().catch(()=>({ok:false}))
      const coords=pos?.ok&&Number.isFinite(pos.lat)&&Number.isFinite(pos.lng)?{lat:pos.lat,lng:pos.lng}:null
      fetchLocalWeather(coords).then(w=>{if(live&&w)setWeather(w)}).catch(()=>{})
      if(!worshipActive||!live)return
      const cleared=await clearObsoleteGpsPrayerNotifications()
      if(!live)return
      setPrayerMigrationError(!cleared)
      if(!cleared){setSchedule({snapshot:null,calendar:[]});return}
      const location=prayerLocation(prayerCityPreference(),pos)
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
    syncLocationData()
    return()=>{live=false}
  },[todayKey,worshipActive,abroadActive,resume])

  const cardTitle=c=>c.id==='cards'?(lang==='en'?'Rafeeq cards':c.t):c.id==='products'?(lang==='en'?'Products & alternatives':c.t):(lang==='ar'&&remoteCfg?.labels?.[c.id]?.trim())||t('card_'+c.id+'_t')||c.t
  const cardDesc=c=>c.id==='cards'?(lang==='en'?'Preview and share public cards':c.d):c.id==='products'?(lang==='en'?'Search by name or barcode':c.d):t('card_'+c.id+'_d')||c.d
  const orderedCards=cards
  const [userOrder,setUserOrder]=useState(()=>{const v=ls.getJson('rfq_home_order',null);return Array.isArray(v)?v.filter(x=>typeof x==='string'):null})
  const [editOrder,setEditOrder]=useState(false)
  const saveOrder=next=>{setUserOrder(next);if(next)ls.setJson('rfq_home_order',next);else{try{localStorage.removeItem('rfq_home_order')}catch{}}}
  const baseItems=(live?.cards?.length?applyLiveCards(orderedCards,live,lang):['community','expenses','cards','products','services','transit','worship','family','bills','vault','schools','goals','emergency','abroad'].map(id=>orderedCards.find(c=>c.id===id))).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
  const userOrderedCards=userOrder?[...userOrder.map(id=>baseItems.find(c=>c.id===id)).filter(Boolean),...baseItems.filter(c=>!userOrder.includes(c.id))]:baseItems
  const moveCard=(id,dir)=>{const ids=userOrderedCards.map(c=>c.id),i=ids.indexOf(id),j=i+dir;if(i<0||j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];saveOrder(ids)}

  const famMeds=ls.getJson('rfq_fam_meds',[])
  const famMembers=ls.getJson('rfq_fam_members',[])
  const nextMed=sectionActive('family')&&Array.isArray(famMeds)?famMeds.find(m=>(m.taken||0)<(m.total||1)):null
  const savedTrips=ls.getJson('rfq_trips',[])
  const nextTrip=sectionActive('services')&&Array.isArray(savedTrips)&&savedTrips.length?savedTrips[0]:null
  const nextVac=(()=>{
    if(!sectionActive('family')||!Array.isArray(famMembers))return null
    for(const mm of famMembers){
      if(!mm?.birthDate)continue
      const b=new Date(mm.birthDate);if(isNaN(b.getTime()))continue
      const months=Math.max(0,(new Date().getFullYear()-b.getFullYear())*12+(new Date().getMonth()-b.getMonth()))
      const due=FAMILY_VACCINES.find(st=>st.months>=months&&st.mandatory.filter(v=>!v.supplement).some(v=>!(mm.vaccines||[]).includes(v.id)))
      if(due)return {member:mm.name,stage:due.label,monthsLeft:Math.max(0,due.months-months)}
    }
    return null
  })()

  const calendar=schedule.calendar
  const {next:np,progress:prayerProgress}=getDatedPrayerState(pt,calendar)
  const prayerPlace=pt?.locationIsGps
    ? (weather?.isGps&&weather.coordTag===pt.coordTag&&weather.city!=='موقعك الحالي'?weather.city:
        pt.gov&&!/GPS|موقعك الحالي/.test(pt.gov)?pt.gov:'حسب موقع الجهاز')
    : prayerCityLabel(pt?.city||pt?.gov)

  const fr=pt?.dateKey===todayKey&&pt.hijri?getFastingReminder(pt.hijri,new Date(),pt.timezone):null
  const hrs=np?Math.floor(np.minsLeft/60):0
  const mins=np?np.minsLeft%60:0
  const welcomeTitle=(lang==='ar'&&remoteCfg?.welcomeTitle?.trim())||'إيه اللي محتاج تخلصه النهارده؟'
  const Chev=lang==='en'?ChevronRight:ChevronLeft

  const todayStr=new Date().toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'})
  const align=lang==='en'?'text-left':'text-right'

  return <div className="rf-home space-y-4">
    {prayerMigrationError&&<p role="alert" className="rounded-xl border border-red-300 p-3 text-xs text-red-700">تعذر إلغاء تنبيهات الصلاة القديمة. ممكن أوقاتها تكون غير صحيحة؛ اقفل إشعارات رفيق من إعدادات الجهاز مؤقتاً وافتح قسم الصلاة لإعادة المحاولة.</p>}
    <section className="space-y-2">
      <div className="px-0.5">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{todayStr}</p>
        <h2 className="text-[18px] font-extrabold leading-snug text-nile dark:text-white">{welcomeTitle}</h2>
      </div>
      <SearchComponent openPortal={openPortal} openService={openService} t={t} lang={lang} remoteCfg={remoteCfg} live={live}/>
    </section>

    {/* Compact Today Card */}
    <div className="space-y-2">
      {(sectionActive('worship')||nextVac||nextMed||nextTrip)&&<section aria-label="النهارده" className="rf-today overflow-hidden rounded-[20px] bg-nile text-white shadow-sm">
        {sectionActive('worship')&&<button onClick={()=>{setWorshipSub('prayers');openPortal('worship')}} className={'rf-tap block w-full px-4 py-3 '+align}>
          <div className="flex items-center justify-between gap-2 text-[11px] text-white/75">
            <span className="font-medium">{np?'الصلاة الجاية':'مواقيت الصلاة'}{prayerPlace?` · ${prayerPlace}`:''}</span>
            <span className="flex items-center gap-1">
              {fr&&<span className="rounded-full bg-brass/20 px-2 py-0.5 text-[10px] font-bold text-brass">{fr.title}</span>}
              <Chev size={14} className="text-white/60"/>
            </span>
          </div>
          {np
            ?<div className="mt-1 flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <p className="text-[21px] font-extrabold leading-none">{np.label}</p>
                <span className="text-[11px] text-white/80 rf-num">{`متبقي ${hrs?hrs+' س ':''}${mins} د`}</span>
              </div>
              <p className="text-[21px] font-extrabold leading-none rf-num whitespace-nowrap">{formatPrayerTime(np.time,lang)}</p>
            </div>
            :<p className="mt-1 text-[15px] font-bold">{t('tapForPrayer')}</p>}
          {weather&&<p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-white/80"><CloudSun size={13} className="shrink-0 text-brass"/><span className="truncate">{weather.city}: <span className="rf-num" dir="ltr">{weather.temp}°C</span> · {weather.label}</span></p>}
          {np&&prayerProgress&&<div className="mt-3" role="progressbar" aria-label={`الوقت المنقضي حتى صلاة ${np.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prayerProgress.pct}>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-brass transition-[width] duration-500" style={{width:`${prayerProgress.pct}%`}}/>
            </div>
          </div>}
        </button>}
        {(nextVac||nextMed||nextTrip)&&<div className="divide-y divide-white/10 border-t border-white/10 bg-black/15">
          {nextVac&&<button onClick={()=>openPortal('family')} className={'rf-tap flex w-full items-center gap-2.5 px-4 py-2 '+align}>
            <Syringe size={14} className="shrink-0 text-brass"/>
            <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{nextVac.monthsLeft<=1?'تطعيم قرّب ميعاده':`التطعيم القادم (بعد ${nextVac.monthsLeft} شهور)`} <span className="text-[11px] font-normal text-white/70">· {nextVac.member}</span></span>
            <Chev size={13} className="shrink-0 text-white/50"/>
          </button>}
          {nextMed&&<button onClick={()=>openPortal('family')} className={'rf-tap flex w-full items-center gap-2.5 px-4 py-2 '+align}>
            <Pill size={14} className="shrink-0 text-mint"/>
            <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">ميعاد دوا <span className="text-[11px] font-normal text-white/70">· {nextMed.name} ({nextMed.dose})</span></span>
            <Chev size={13} className="shrink-0 text-white/50"/>
          </button>}
          {nextTrip&&<button onClick={()=>openPortal('services')} className={'rf-tap flex w-full items-center gap-2.5 px-4 py-2 '+align}>
            <FileText size={14} className="shrink-0 text-brass"/>
            <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">مشوار قادم{nextTrip.name?<span className="text-[11px] font-normal text-white/70"> · {nextTrip.name}</span>:''}</span>
            <Chev size={13} className="shrink-0 text-white/50"/>
          </button>}
        </div>}
      </section>}

      {/* Weather and clearly sourced indicative exchange snapshot. */}
      {(abroadActive&&fx?.rates?.USD)&&<div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-white px-3.5 py-2 text-[11px] font-bold shadow-sm dark:border-night-line dark:bg-night-2">
        {weather
          ?<span className="flex min-w-0 items-center gap-1.5 text-nile dark:text-slate-200">
            <CloudSun size={14} className="shrink-0 text-brand"/>
            <span className="truncate">{weather.city}: <span className="rf-num" dir="ltr">{weather.temp}°C</span> · {weather.label}</span>
          </span>
          :<span/>}
        {sectionActive('abroad')&&fx?.rates?.USD&&<button data-testid="home-fx-original" type="button" onClick={()=>openPortal('abroad',{section:'currency'})} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-mint-wash px-2 py-0.5 text-brand dark:bg-brand/20 dark:text-mint" dir="ltr">
          <DollarSign size={11}/>1 USD = {exchangeRateLabel(fx.rates.USD)} ج.م
        </button>}
      </div>}
    </div>

    {(lang==='en'?live?.banner?.textEn:live?.banner?.text)&&<section className="rounded-2xl border border-line bg-white p-3 text-sm dark:bg-night-2">
      {live.banner.target&&!disabledTabs.includes(live.banner.target)?<button type="button" onClick={()=>openPortal(live.banner.target)} className="min-h-11 w-full text-start font-bold text-brand dark:text-mint">{lang==='en'?live.banner.textEn:live.banner.text}</button>:<p>{lang==='en'?live.banner.textEn:live.banner.text}</p>}
    </section>}

    {(()=>{const rc=(Array.isArray(recent)?recent:[]).map(id=>cards.find(c=>c.id===id)).filter(c=>c&&!(disabledTabs||[]).includes(c.id)&&liveSection(live,c.id).state!=='hidden').slice(0,3)
      return rc.length>0&&!editOrder&&<section aria-label={lang==='en'?'Last opened':'آخر ما فتحته'} className="space-y-1.5">
        <p className="px-0.5 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">{lang==='en'?'Last opened':'آخر ما فتحته'}</p>
        <div className="flex flex-wrap gap-2">{rc.map(c=>{const Ic=c.I;return <button key={c.id} type="button" onClick={()=>openPortal(c.id)} className="rf-tap inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-3 text-xs font-bold text-nile dark:border-night-line dark:bg-night-2 dark:text-white"><Ic size={15} className="text-brand dark:text-mint"/>{cardTitle(c)}</button>})}</div>
      </section>})()}

    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <h2 className="text-[14px] font-bold text-nile dark:text-white">{t('mainSections')}</h2>
        <span className="flex items-center gap-2">
          {userOrder&&!editOrder&&<button type="button" onClick={()=>{saveOrder(null);setEditOrder(false)}} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 text-[11px] font-bold text-slate-600 dark:border-night-line dark:text-slate-300"><RotateCcw size={12}/>{lang==='en'?'Reset order':'رجّع الترتيب الأصلي'}</button>}
          <button type="button" onClick={()=>setEditOrder(v=>!v)} className="inline-flex min-h-9 items-center rounded-full bg-mint-wash px-3 text-[11px] font-bold text-brand dark:bg-brand/15 dark:text-mint">{editOrder?(lang==='en'?'Done':'تم'):(lang==='en'?'Arrange cards':'رتّب الأقسام')}</button>
          {editOrder&&<button type="button" onClick={()=>saveOrder(null)} disabled={!userOrder} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-[11px] font-bold text-slate-600 disabled:opacity-40 dark:border-night-line dark:text-slate-300">{lang==='en'?'Reset to default':'رجّع الترتيب الأصلي'}</button>}
        </span>
      </div>
      {(userOrder?[{title:lang==='en'?'My order':'ترتيبي',ids:userOrder}]:live?.cards?.length?[{title:lang==='en'?'Explore Rafeeq':'أقسام رفيق',ids:LIVE_CARD_IDS}]:[
        { title: '', ids: ['services','worship','transit','family','expenses','community','bills','vault','cards','products','schools','goals','emergency','abroad'] }
      ]).map(grp=>{
        const items=(userOrder?userOrderedCards:live?.cards?.length?applyLiveCards(orderedCards,live,lang):grp.ids.map(id=>orderedCards.find(c=>c.id===id))).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
        if(!items.length)return null
        return <div key={grp.title} className="space-y-1.5 pt-0.5">
          {grp.title&&<p className="px-0.5 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">{grp.title}</p>}
          <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((c,cardIdx)=>{
              const Icon=c.I,isNew=!visited.includes(c.id)
              const tone='bg-mint-wash text-brand dark:bg-brand/15 dark:text-mint'
              return <button key={c.id} onClick={()=>{if(!editOrder)openPortal(c.id)}} className={(items.length%2===1&&cardIdx===items.length-1?'col-span-2 sm:col-span-1 ':'')+'rf-service-card rf-tap flex min-h-[96px] min-w-0 flex-col gap-2.5 rounded-[18px] border border-line bg-white p-3 dark:border-night-line dark:bg-night-2 '+align}>
                <span className="flex w-full items-start justify-between">
                  <span className={'grid h-9 w-9 place-items-center rounded-xl '+tone}><Icon size={17}/></span>
                  {editOrder&&<span className="flex gap-1"><span role="button" tabIndex={0} aria-label="فوق" onClick={e=>{e.stopPropagation();moveCard(c.id,-1)}} className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white"><ArrowUp size={16}/></span><span role="button" tabIndex={0} aria-label="تحت" onClick={e=>{e.stopPropagation();moveCard(c.id,1)}} className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white"><ArrowDown size={16}/></span></span>}
                  {!editOrder&&isNew&&<span className="mt-1 h-2 w-2 rounded-full bg-brand" title="لسه ما فتحتهوش"/>}
                </span>
                <span className="block min-w-0 break-words">
                  <span className="block text-sm font-bold leading-snug text-nile dark:text-white">{c.liveTitle||cardTitle(c)}</span>
                  <span className="mt-0.5 block text-[11px] leading-[1.45] text-slate-500 dark:text-slate-400">{c.liveDescription||cardDesc(c)}</span>
                </span>
              </button>
            })}
          </div>
        </div>
      })}
    </section>

    <button onClick={openTour} className="mx-auto flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold text-brand"><HelpCircle size={14}/>{t('tourBtn')}</button>
  </div>
}

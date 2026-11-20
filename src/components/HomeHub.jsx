import { prayerCityLabel } from '../utils/prayerCities'
import { applyLiveCards, LIVE_CARD_IDS, liveSection } from '../utils/liveControl'
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, CloudSun, DollarSign, FileText, HelpCircle, Pill, Syringe } from 'lucide-react'
import LifeTimeline from './LifeTimeline'
import { fetchLocalWeather, fetchExchangeRates } from '../utils/freeApis'
import { getDatedPrayerState, getFastingReminder } from '../utils/worshipHelpers'
import { FAMILY_VACCINES } from '../data/family'
import { getCoordsIfAllowed } from '../utils/location'
import { fetchPrayerCalendar, localDateKey } from '../utils/prayerCalendar'
import { scheduleWorshipNotifications } from '../utils/notificationPrefs'
import { syncAllWidgets } from '../utils/widgets'

const ls={
  getJson:(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}},
  setJson:(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val))}catch{}}
}

export default function HomeHub({live,cards,SearchComponent,openPortal,openService,visited,openTour,disabledTabs=[],setWorshipSub=()=>{},t=(k=>k),lang='ar',remoteCfg={}}){
  const sectionActive=id=>liveSection(live,id).state==='active'
  const worshipActive=sectionActive('worship')
  const abroadActive=sectionActive('abroad')
  const [weather,setWeather]=useState(null)
  const [fx,setFx]=useState(null)
  const [,setTick]=useState(0)
  const pt=ls.getJson('rafeeq_prayer_times',null)
  const todayKey=localDateKey(new Date(),pt?.timezone||'Africa/Cairo')

  useEffect(()=>{
    const tick=()=>setTick(x=>x+1)
    const iv=setInterval(()=>setTick(x=>x+1),60000)
    document.addEventListener('visibilitychange',tick)
    return()=>{clearInterval(iv);document.removeEventListener('visibilitychange',tick)}
  },[])

  useEffect(()=>{
    let live=true
    if(abroadActive)fetchExchangeRates().then(f=>{if(live&&f)setFx(f)}).catch(()=>{})
    const syncLocationData=async()=>{
      // no permission dialog on launch: use GPS only if already allowed, otherwise the saved city
      const pos=await getCoordsIfAllowed().catch(()=>({ok:false}))
      const coords=pos?.ok&&pos.lat&&pos.lng?{lat:pos.lat,lng:pos.lng}:null
      const coordTag=coords?`${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`:''
      fetchLocalWeather(coords).then(w=>{if(live&&w)setWeather(w)}).catch(()=>{})
      if(!worshipActive)return
      const cached=ls.getJson('rafeeq_prayer_times',null)
      const today=todayKey
      const city=ls.getJson('rafeeq_prayer_city','Cairo')
      if(!cached?.timings||cached.dateKey!==today||Boolean(coords)!==Boolean(cached.locationIsGps)||
          (coords?cached.coordTag!==coordTag:cached.city!==city)){
        try{
          const url=coords
            ?`https://api.aladhan.com/v1/timings?latitude=${coords.lat}&longitude=${coords.lng}&method=5`
            :`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=Egypt&method=5`
          const j=await fetch(url).then(r=>r.json())
          if(live&&j?.code===200&&j?.data?.timings){
            const tm=j.data.timings
            const gov=coords?(pos.label&&pos.label!=='موقعك الحالي'?pos.label:'حسب موقع الجهاز'):prayerCityLabel(city)
            const payload={
              date:j.data.date?.readable||'',
              dateKey:String(j.data.date?.gregorian?.date||'').split('-').reverse().join('-')||today,
              gov,
              timezone:j.data.meta?.timezone||'Africa/Cairo',
              locationIsGps:Boolean(coords),
              coordTag,
              city,
              hijri:j.data.date?.hijri?.date||'',
              timings:{Fajr:tm.Fajr,Sunrise:tm.Sunrise,Dhuhr:tm.Dhuhr,Asr:tm.Asr,Maghrib:tm.Maghrib,Isha:tm.Isha}
            }
            ls.setJson('rafeeq_prayer_times',payload)
            setTick(x=>x+1)
            const cal=await fetchPrayerCalendar({latitude:coords?.lat,longitude:coords?.lng,city}).catch(()=>[])
            if(!live)return
            ls.setJson('rfq_prayer_calendar',cal)
            setTick(x=>x+1)
            scheduleWorshipNotifications(payload.timings,cal,payload).catch(()=>{})
            syncAllWidgets().catch(()=>{})
          }
        }catch{}
      }else{
        syncAllWidgets().catch(()=>{})
      }
    }
    syncLocationData()
    return()=>{live=false}
  },[todayKey,worshipActive,abroadActive])

  const cardTitle=c=>c.id==='cards'?(lang==='en'?'Rafeeq cards':c.t):c.id==='products'?(lang==='en'?'Products & alternatives':c.t):(lang==='ar'&&remoteCfg?.labels?.[c.id]?.trim())||t('card_'+c.id+'_t')||c.t
  const cardDesc=c=>c.id==='cards'?(lang==='en'?'Preview and share public cards':c.d):c.id==='products'?(lang==='en'?'Search by name or barcode':c.d):t('card_'+c.id+'_d')||c.d
  const orderedCards=cards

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
      const due=FAMILY_VACCINES.find(st=>st.months>=months&&st.mandatory.some(v=>!(mm.vaccines||[]).includes(v.id)))
      if(due)return {member:mm.name,stage:due.label,monthsLeft:Math.max(0,due.months-months)}
    }
    return null
  })()

  const calendar=ls.getJson('rfq_prayer_calendar',[])
  const {next:np,progress:prayerProgress}=getDatedPrayerState(pt,calendar)
  const prayerPlace=pt?.locationIsGps
    ? (weather?.isGps&&weather.city!=='موقعك الحالي'?weather.city:
        pt.gov&&!/GPS|موقعك الحالي/.test(pt.gov)?pt.gov:'حسب موقع الجهاز')
    : prayerCityLabel(pt?.city||pt?.gov)

  const fr=pt?.dateKey===todayKey&&pt.hijri?getFastingReminder(pt.hijri):null
  const hrs=np?Math.floor(np.minsLeft/60):0
  const mins=np?np.minsLeft%60:0
  const welcomeTitle=(lang==='ar'&&remoteCfg?.welcomeTitle?.trim())||'إيه اللي محتاج تخلصه النهارده؟'
  const Chev=lang==='en'?ChevronRight:ChevronLeft

  const todayStr=new Date().toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'})
  const align=lang==='en'?'text-left':'text-right'

  return <div className="rf-home space-y-4">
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
              <p className="text-[21px] font-extrabold leading-none rf-num" dir="ltr">{np.time}</p>
            </div>
            :<p className="mt-1 text-[15px] font-bold">{t('tapForPrayer')}</p>}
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
            <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">مشوار قادم <span className="text-[11px] font-normal text-white/70">· {nextTrip.name}</span></span>
            <Chev size={13} className="shrink-0 text-white/50"/>
          </button>}
        </div>}
      </section>}

      {/* Thin GPS Weather + USD/EGP Ticker Strip */}
      {(weather||abroadActive&&fx?.rates?.USD)&&<div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-white px-3.5 py-2 text-[11px] font-bold shadow-sm dark:border-night-line dark:bg-night-2">
        {weather
          ?<span className="flex min-w-0 items-center gap-1.5 text-nile dark:text-slate-200">
            <CloudSun size={14} className="shrink-0 text-brand"/>
            <span className="truncate">{weather.city}: <span className="rf-num" dir="ltr">{weather.temp}°C</span> · {weather.label}</span>
          </span>
          :<span/>}
        {sectionActive('abroad')&&fx?.rates?.USD&&<button type="button" onClick={()=>openPortal('abroad')} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-mint-wash px-2 py-0.5 text-brand dark:bg-brand/20 dark:text-mint" dir="ltr">
          <DollarSign size={11}/>1 USD = {fx.rates.USD} ج.م
        </button>}
      </div>}
    </div>

    {(lang==='en'?live?.banner?.textEn:live?.banner?.text)&&<section className="rounded-2xl border border-line bg-white p-3 text-sm dark:bg-night-2">
      {live.banner.target&&!disabledTabs.includes(live.banner.target)?<button type="button" onClick={()=>openPortal(live.banner.target)} className="min-h-11 w-full text-start font-bold text-brand dark:text-mint">{lang==='en'?live.banner.textEn:live.banner.text}</button>:<p>{lang==='en'?live.banner.textEn:live.banner.text}</p>}
    </section>}
    <LifeTimeline onNavigate={openPortal} disabledSections={['worship','bills','family','vault','transit'].filter(id=>!sectionActive(id))}/>

    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <h2 className="text-[14px] font-bold text-nile dark:text-white">{t('mainSections')}</h2>
      </div>
      {(live?.cards?.length?[{title:lang==='en'?'Explore Rafeeq':'أقسام رفيق',ids:LIVE_CARD_IDS}]:[
        { title: 'الأهم والأكثر استخداماً', ids: ['community','services','transit','family','vault','worship'] },
        { title: 'البيت والمدارس والأهداف', ids: ['bills','schools','goals','products','cards'] },
        { title: 'السفر والطوارئ', ids: ['abroad','emergency'] }
      ]).map(grp=>{
        const items=(live?.cards?.length?applyLiveCards(orderedCards,live,lang):grp.ids.map(id=>orderedCards.find(c=>c.id===id))).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
        if(!items.length)return null
        return <div key={grp.title} className="space-y-1.5 pt-0.5">
          <p className="px-0.5 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">{grp.title}</p>
          <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map(c=>{
              const Icon=c.I,isNew=!visited.includes(c.id)
              const tone=['services','transit'].includes(c.id)?'bg-nile text-white':
                ['worship','cards'].includes(c.id)?'bg-brass/20 text-nile dark:text-brass':
                'bg-mint-wash text-brand dark:bg-brand/15'
              return <button key={c.id} onClick={()=>openPortal(c.id)} className={'rf-service-card rf-tap flex min-h-[116px] min-w-0 flex-col gap-2.5 rounded-[18px] border border-line bg-white p-3 dark:border-night-line dark:bg-night-2 '+align}>
                <span className="flex w-full items-start justify-between">
                  <span className={'grid h-9 w-9 place-items-center rounded-xl '+tone}><Icon size={17}/></span>
                  {isNew&&<span className="mt-1 h-2 w-2 rounded-full bg-brand" title="لسه ما فتحتهوش"/>}
                </span>
                <span className="block min-w-0 break-words">
                  <span className="block text-sm font-bold leading-snug text-nile dark:text-white">{c.liveTitle||cardTitle(c)}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600 dark:text-slate-400">{c.liveDescription||cardDesc(c)}</span>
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

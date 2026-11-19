import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, FileText, HelpCircle, Pill, Syringe } from 'lucide-react'
import LifeTimeline from './LifeTimeline'
import { fetchCairoWeather } from '../utils/freeApis'
import { getNextPrayer, getFastingReminder } from '../utils/worshipHelpers'
import { FAMILY_VACCINES } from '../data/family'
const ls={getJson:(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}}

export default function HomeHub({cards,SearchComponent,openPortal,openService,visited,openTour,disabledTabs=[],setWorshipSub=()=>{},t=(k=>k),lang='ar',remoteCfg={}}){
  const [weather,setWeather]=useState(null)
  const [,setTick]=useState(0)
  useEffect(()=>{const iv=setInterval(()=>setTick(x=>x+1),60000);return()=>clearInterval(iv)},[])
  useEffect(()=>{fetchCairoWeather().then(w=>w&&setWeather(w))},[])
  const cardTitle=c=>(lang==='ar'&&remoteCfg?.labels?.[c.id]?.trim())||t('card_'+c.id+'_t')||c.t
  const cardDesc=c=>t('card_'+c.id+'_d')||c.d
  const orderedCards=cards

  const famMeds=ls.getJson('rfq_fam_meds',[])
  const famMembers=ls.getJson('rfq_fam_members',[])
  const nextMed=Array.isArray(famMeds)?famMeds.find(m=>(m.taken||0)<(m.total||1)):null
  const savedTrips=ls.getJson('rfq_trips',[])
  const nextTrip=Array.isArray(savedTrips)&&savedTrips.length?savedTrips[0]:null
  const nextVac=(()=>{
    if(!Array.isArray(famMembers))return null
    for(const mm of famMembers){
      if(!mm?.birthDate)continue
      const b=new Date(mm.birthDate);if(isNaN(b.getTime()))continue
      const months=Math.max(0,(new Date().getFullYear()-b.getFullYear())*12+(new Date().getMonth()-b.getMonth()))
      const due=FAMILY_VACCINES.find(st=>st.months>=months&&st.mandatory.some(v=>!(mm.vaccines||[]).includes(v.id)))
      if(due)return {member:mm.name,stage:due.label,monthsLeft:Math.max(0,due.months-months)}
    }
    return null
  })()

  const pt=ls.getJson('rafeeq_prayer_times',null)
  const np=pt?.timings?getNextPrayer(pt.timings):null
  const fr=pt?.hijri?getFastingReminder(pt.hijri):null
  const hrs=np?Math.floor(np.minsLeft/60):0
  const mins=np?np.minsLeft%60:0
  const welcomeTitle=(lang==='ar'&&remoteCfg?.welcomeTitle?.trim())||(lang==='en'?'What do you need to get done today?':'إيه اللي محتاج تخلصه النهارده؟')
  const Chev=lang==='en'?ChevronRight:ChevronLeft

  const todayStr=new Date().toLocaleDateString(lang==='en'?'en-GB':'ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'})
  const align=lang==='en'?'text-left':'text-right'

  return <div className="rf-home space-y-7">
    <section className="space-y-3">
      <div className="px-1">
        <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{todayStr}</p>
        <h2 className="mt-1 text-[22px] font-bold leading-[1.45] text-nile dark:text-white">{welcomeTitle}</h2>
      </div>
      <SearchComponent openPortal={openPortal} openService={openService} t={t} lang={lang} remoteCfg={remoteCfg}/>
    </section>

    {/* Today: the one bold surface on the home screen */}
    <section aria-label={lang==='en'?'Today':'النهارده'} className="rf-today overflow-hidden rounded-[22px] bg-nile text-white">
      <button onClick={()=>{setWorshipSub('prayers');openPortal('worship')}} className={'rf-tap block w-full px-5 pb-5 pt-4 '+align}>
        <div className="flex items-center justify-between gap-3 text-[13px] text-white/75">
          <span className="font-medium">{np?(lang==='en'?'Next prayer':'الصلاة الجاية'):(lang==='en'?'Prayer times':'مواقيت الصلاة')}</span>
          <span className="flex items-center gap-1.5">
            {weather&&<span className="rounded-full bg-white/12 px-2.5 py-0.5 font-semibold rf-num" dir="ltr">{weather.temp}°C</span>}
            <Chev size={16} className="text-white/60"/>
          </span>
        </div>
        {np
          ?<>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <p className="text-[26px] font-bold leading-none">{np.label}</p>
              <p className="text-[26px] font-bold leading-none rf-num" dir="ltr">{np.time}</p>
            </div>
            <p className="mt-2 text-[13px] text-white/80 rf-num">{`${t('remainingPrefix')} ${hrs?hrs+' '+t('hourUnit')+' ':''}${mins} ${t('minUnit')}`}</p>
          </>
          :<p className="mt-2 text-[17px] font-bold">{t('tapForPrayer')}</p>}
        {fr&&<p className="mt-3 inline-block rounded-full bg-brass/20 px-3 py-1 text-xs font-semibold text-brass">{fr.title}</p>}
      </button>
      {(nextVac||nextMed||nextTrip)&&<div className="divide-y divide-white/10 border-t border-white/10 bg-black/10">
        {nextVac&&<button onClick={()=>openPortal('family')} className={'rf-tap flex w-full items-center gap-3 px-5 py-3 '+align}>
          <Syringe size={17} className="shrink-0 text-brass"/>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{nextVac.monthsLeft<=1?(lang==='en'?'Vaccination due soon':'تطعيم قرّب ميعاده'):(lang==='en'?`Next vaccination (in ${nextVac.monthsLeft} mo)`:`التطعيم القادم (بعد ${nextVac.monthsLeft} شهور)`)}</span><span className="block truncate text-xs text-white/70">{nextVac.member} · {nextVac.stage}</span></span>
          <Chev size={15} className="shrink-0 text-white/50"/>
        </button>}
        {nextMed&&<button onClick={()=>openPortal('family')} className={'rf-tap flex w-full items-center gap-3 px-5 py-3 '+align}>
          <Pill size={17} className="shrink-0 text-mint"/>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{lang==='en'?'Medication':'ميعاد دوا'}</span><span className="block truncate text-xs text-white/70">{nextMed.name} ({nextMed.dose})</span></span>
          <Chev size={15} className="shrink-0 text-white/50"/>
        </button>}
        {nextTrip&&<button onClick={()=>openPortal('services')} className={'rf-tap flex w-full items-center gap-3 px-5 py-3 '+align}>
          <FileText size={17} className="shrink-0 text-brass"/>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{lang==='en'?'Upcoming errand':'مشوار قادم'}</span><span className="block truncate text-xs text-white/70">{nextTrip.name}</span></span>
          <Chev size={15} className="shrink-0 text-white/50"/>
        </button>}
      </div>}
    </section>



    <LifeTimeline onNavigate={openPortal}/>

    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-[15px] font-bold text-nile dark:text-white">{t('mainSections')}</h2>

      </div>
      {[
        { title: lang==='en'?'Essentials & Most Used':'الأهم والأكثر استخداماً', ids: ['community','services','transit','family','vault','worship'] },
        { title: lang==='en'?'Home, Schools & Goals':'البيت والمدارس والأهداف', ids: ['bills','schools','goals'] },
        { title: lang==='en'?'Travel & Emergency':'السفر والطوارئ', ids: ['abroad','emergency'] }
      ].map(grp=>{
        const items=grp.ids.map(id=>orderedCards.find(c=>c.id===id)).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
        if(!items.length)return null
        return <div key={grp.title} className="space-y-2 pt-1">
          <p className="px-1 text-xs font-extrabold text-slate-500 dark:text-slate-400">{grp.title}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map(c=>{
              const Icon=c.I,isNew=!visited.includes(c.id)
              return <button key={c.id} onClick={()=>openPortal(c.id)} className={'rf-service-card rf-tap flex min-h-[108px] flex-col gap-2.5 rounded-[18px] border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2 '+align}>
                <span className="flex w-full items-start justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-mint-wash text-brand dark:bg-brand/15"><Icon size={18}/></span>
                  {isNew&&<span className="mt-1 h-2 w-2 rounded-full bg-brand" title={lang==='en'?'Not opened yet':'لسه ما فتحتهوش'}/>}
                </span>
                <span className="block">
                  <span className="block text-[13px] font-bold leading-snug text-nile dark:text-white">{cardTitle(c)}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[11px] leading-4 text-slate-500 dark:text-slate-400">{cardDesc(c)}</span>
                </span>
              </button>
            })}
          </div>
        </div>
      })}
    </section>

    <button onClick={openTour} className="mx-auto flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-brand"><HelpCircle size={15}/>{t('tourBtn')}</button>
  </div>
}


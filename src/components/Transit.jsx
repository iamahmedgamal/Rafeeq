import {useState} from 'react'
import {Train,Navigation,Compass,MapPin,ArrowUpDown,Search,ExternalLink,Bookmark,Trash2,Clock,Ticket} from 'lucide-react'
import {METRO_STATIONS,solveMetroRoute,LRT_AND_MONORAIL,TRAIN_STATIONS,TRAINS,TRANSIT_SOURCES} from '../data/transit'

function distKm(lat1,lng1,lat2,lng2){
  const r=d=>(d*Math.PI)/180,dLat=r(lat2-lat1),dLng=r(lng2-lng1)
  const a=Math.sin(dLat/2)**2+Math.cos(r(lat1))*Math.cos(r(lat2))*Math.sin(dLng/2)**2
  return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))
}

function findNearest(list,cb){
  const pick=(lat,lng,fb=false)=>{
    let best=list[0],min=Infinity
    list.forEach(item=>{const d=distKm(lat,lng,item.lat,item.lng);if(d<min){min=d;best=item}})
    cb({item:best,km:min.toFixed(1),url:`https://www.google.com/maps/dir/?api=1&destination=${best.lat},${best.lng}`,fb})
  }
  if('geolocation' in navigator){
    navigator.geolocation.getCurrentPosition(p=>pick(p.coords.latitude,p.coords.longitude,false),()=>pick(30.0444,31.2357,true),{enableHighAccuracy:true,timeout:6000})
  }else pick(30.0444,31.2357,true)
}

const LINE_STYLE={
  line1:{label:'الخط الأول',dot:'bg-blue-600',badge:'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'},
  line2:{label:'الخط الثاني',dot:'bg-red-600',badge:'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300'},
  line3:{label:'الخط الثالث',dot:'bg-emerald',badge:'bg-emerald/15 text-[#0F7A68] dark:text-emerald'},
  line4:{label:'الخط الرابع',dot:'bg-amber-600',badge:'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'}
}

export default function Transit(){
  const [sub,setSub]=useState('metro')
  const [fromSt,setFromSt]=useState('عدلي منصور')
  const [toSt,setToSt]=useState('السادات')
  const [incLine4,setIncLine4]=useState(false)
  const [nearest,setNearest]=useState(null)
  const [trainQ,setTrainQ]=useState('')
  const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem('rfq_metro_saved')||'[]')}catch{return []}})

  const route=solveMetroRoute(fromSt,toSt,incLine4)
  const visibleStations=incLine4?METRO_STATIONS:METRO_STATIONS.filter(s=>!(s.lines.length===1&&s.lines[0]==='line4'))

  const saveTrip=()=>{
    if(!route)return
    const id=`${route.from}_${route.to}`
    if(saved.some(x=>x.id===id))return
    const next=[{id,from:route.from,to:route.to,count:route.count,fare:route.fare},...saved]
    setSaved(next);try{localStorage.setItem('rfq_metro_saved',JSON.stringify(next))}catch{}
  }

  const filteredTrains=TRAINS.filter(t=>{
    const q=trainQ.trim().toLowerCase()
    return !q||t.no.includes(q)||t.type.toLowerCase().includes(q)||t.line.toLowerCase().includes(q)||t.stops.some(s=>s.toLowerCase().includes(q))
  })

  return <div className="space-y-4">
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="font-bold text-base">المواصلات والمترو والقطارات</h2><p className="text-xs text-slate-500 dark:text-slate-400">89 محطة مترو عاملة + الخط الرابع وLRT والمونوريل والسكة الحديد</p></div>
      <button onClick={()=>findNearest(METRO_STATIONS,r=>{setNearest(r);if(r.item)setFromSt(r.item.name)})} className="inline-flex items-center gap-1.5 rounded-2xl bg-[#0F7A68] px-3.5 py-2 text-xs font-bold text-white"><Compass size={15}/>أقرب محطة ليا</button>
    </div>

    {nearest&&nearest.item&&<div className="rounded-2xl bg-emerald/10 border border-emerald/30 p-3 text-xs flex items-center justify-between flex-wrap gap-2">
      <span className="font-bold">أقرب محطة لموقعك: {nearest.item.name} ({nearest.km} كم)</span>
      <a href={nearest.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#0F7A68] px-3 py-1.5 font-bold text-white"><MapPin size={13}/>ودّيني للمحطة</a>
    </div>}

    <div className="grid grid-cols-3 gap-2">
      {[['metro','المترو',Navigation],['lrt','LRT والمونوريل',Train],['trains','القطارات',Search]].map(([k,l,I])=>
        <button key={k} onClick={()=>setSub(k)} className={'inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold '+(sub===k?'bg-navy text-white dark:bg-[#0F7A68]':'bg-white shadow-sm dark:bg-[#103238]')}>
          <I size={15}/>{l}
        </button>
      )}
    </div>

    {sub==='metro'&&<div className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center">
          <select value={fromSt} onChange={e=>setFromSt(e.target.value)} className="sm:col-span-5 rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs font-bold dark:border-[#1E4D54] dark:bg-[#0B2529]">
            {visibleStations.map(s=><option key={'f_'+s.name} value={s.name}>هتركب من: {s.name}</option>)}
          </select>
          <button onClick={()=>{const t=fromSt;setFromSt(toSt);setToSt(t)}} className="sm:col-span-1 flex justify-center p-2 rounded-xl bg-slate-100 dark:bg-slate-700" aria-label="تبديل"><ArrowUpDown size={15}/></button>
          <select value={toSt} onChange={e=>setToSt(e.target.value)} className="sm:col-span-5 rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs font-bold dark:border-[#1E4D54] dark:bg-[#0B2529]">
            {visibleStations.map(s=><option key={'t_'+s.name} value={s.name}>هتنزل في: {s.name}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={incLine4} onChange={e=>setIncLine4(e.target.checked)} className="accent-[#168B78]"/>
          <span>تضمين محطات الخط الرابع (قيد التنفيذ: حدائق الأشجار - الهرم - الفسطاط)</span>
        </label>
      </div>

      {route&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-2xl bg-[#F7F8F4] p-3 dark:bg-[#0B2529]">
            <p className="flex items-center justify-center gap-1 text-slate-500"><Ticket size={13}/>التذكرة</p>
            <p className="mt-1 text-base font-bold text-[#0F7A68]">{route.fare} ج</p>
          </div>
          <div className="rounded-2xl bg-[#F7F8F4] p-3 dark:bg-[#0B2529]">
            <p className="text-slate-500">المحطات</p>
            <p className="mt-1 text-base font-bold">{route.count}</p>
          </div>
          <div className="rounded-2xl bg-[#F7F8F4] p-3 dark:bg-[#0B2529]">
            <p className="flex items-center justify-center gap-1 text-slate-500"><Clock size={13}/>الوقت</p>
            <p className="mt-1 text-base font-bold">{route.minutes} د</p>
          </div>
        </div>

        {!!route.interchanges.length&&<div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-950 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200">
          {route.interchanges.map((ic,i)=><p key={i}>تبديل في محطة <strong>{ic.station}</strong> ({LINE_STYLE[ic.from]?.label} ← {LINE_STYLE[ic.to]?.label})</p>)}
        </div>}

        <div className="flex flex-wrap justify-between items-center gap-2">
          <button onClick={saveTrip} className="inline-flex items-center gap-1 text-xs font-bold text-[#0F7A68]"><Bookmark size={14}/>حفظ المشوار</button>
          <div className="flex gap-2">
            {[{lbl:'محطة الركوب',st:route.from},{lbl:'محطة النزول',st:route.to}].map((x,i)=>{
              const obj=METRO_STATIONS.find(m=>m.name===x.st)
              return obj?<a key={i} href={`https://www.google.com/maps/dir/?api=1&destination=${obj.lat},${obj.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold dark:bg-slate-700"><MapPin size={12}/>{x.lbl}</a>:null
            })}
          </div>
        </div>

                {!!route.steps?.length&&<div className="rounded-2xl bg-[#F7F8F4] p-3 dark:bg-[#0B2529]">
          <p className="mb-2 text-[11px] font-bold text-slate-500">خريطة المسار البصرية:</p>
          <div className="flex items-center justify-between gap-2 text-center text-[11px] font-bold">
            <div className="flex-1 rounded-xl bg-white p-2 shadow-sm dark:bg-[#103238]"><span className="block text-[10px] text-slate-400">ركوب</span>{route.from}</div>
            <div className="h-1 flex-1 rounded-full bg-[#0F7A68]"/>
            {!!route.interchanges.length&&<><div className="flex-1 rounded-xl border border-amber-400 bg-amber-50 p-2 text-amber-950 dark:bg-amber-950/40 dark:text-amber-200"><span className="block text-[10px]">تبديل</span>{route.interchanges[0].station}</div><div className="h-1 flex-1 rounded-full bg-blue-600"/></>}
            <div className="flex-1 rounded-xl bg-white p-2 shadow-sm dark:bg-[#103238]"><span className="block text-[10px] text-slate-400">نزول</span>{route.to}</div>
          </div>
        </div>}

        <div className="relative space-y-2 pt-3 border-t border-slate-200 dark:border-[#1E4D54] max-h-80 overflow-y-auto pr-2">
          {route.steps.map((s,idx)=>{
            const st=LINE_STYLE[s.line]||LINE_STYLE.line1
            const isEdge=idx===0||idx===route.steps.length-1
            const isXfer=route.interchanges.some(ic=>ic.station===s.station)
            return <div key={idx} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className={'h-3 w-3 rounded-full shrink-0 '+(isEdge?'ring-4 ring-emerald/25 ':'')+st.dot}/>
                <span className={isEdge||isXfer?'font-bold':'font-medium'}>{idx+1}. {s.station}</span>
              </div>
              <span className={'rounded-lg px-2 py-0.5 text-[10px] font-bold '+st.badge}>{isXfer?'تبديل':st.label}</span>
            </div>
          })}
        </div>
      </div>}

      {!!saved.length&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2">
        <p className="text-xs font-bold">مشاويرك المحفوظة:</p>
        {saved.map(t=><div key={t.id} onClick={()=>{setFromSt(t.from);setToSt(t.to)}} className="flex justify-between items-center rounded-2xl bg-[#F7F8F4] p-3 text-xs cursor-pointer dark:bg-[#0B2529]">
          <span className="font-semibold">{t.from} ← {t.to} ({t.fare} ج · {t.count} محطة)</span>
          <button onClick={e=>{e.stopPropagation();const nx=saved.filter(x=>x.id!==t.id);setSaved(nx);localStorage.setItem('rfq_metro_saved',JSON.stringify(nx))}} className="text-slate-400 hover:text-red-600"><Trash2 size={14}/></button>
        </div>)}
      </div>}

      <p className="text-xs text-slate-500 px-2">المصدر: {TRANSIT_SOURCES.metro.source} · آخر مراجعة: {TRANSIT_SOURCES.metro.verifiedAt}. {TRANSIT_SOURCES.metro.note}</p>
    </div>}

    {sub==='lrt'&&<div className="space-y-3">
      {LRT_AND_MONORAIL.map(n=><div key={n.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2.5 text-xs">
        <h3 className="font-bold text-sm">{n.name}</h3>
        <p className="text-[#0F7A68] font-bold">{n.fares}</p>
        <div className="flex flex-wrap gap-1.5">{n.stations.map((s,i)=><a key={i} href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#F7F8F4] border border-slate-200 px-2.5 py-1.5 font-semibold dark:bg-[#0B2529] dark:border-[#1E4D54]"><MapPin size={12} className="text-[#0F7A68]"/>{s.name}</a>)}</div>
      </div>)}
    </div>}

    {sub==='trains'&&<div className="space-y-3">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <button onClick={()=>findNearest(TRAIN_STATIONS,setNearest)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700"><Compass size={14}/>أقرب محطة قطار</button>
          <a href="https://obs.enr.gov.eg" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#0F7A68] px-3.5 py-2 text-xs font-bold text-white">موقع الحجز الرسمي (سكك حديد مصر)<ExternalLink size={13}/></a>
        </div>
        <input type="text" value={trainQ} onChange={e=>setTrainQ(e.target.value)} placeholder="ابحث برقم القطار أو المحطة (مثال: 2023، أسيوط، الإسكندرية)..." className="w-full rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
      </div>
      {filteredTrains.map(t=><div key={t.no} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-1.5 text-xs">
        <div className="flex justify-between font-bold"><span className="text-sm">قطار {t.no} — {t.type}</span><span className="text-[#0F7A68]">{t.line}</span></div>
        <p>قيام: {t.dep} · وصول: {t.arr}</p>
        <p className="text-slate-500">المحطات: {t.stops.join(' ← ')}</p>
        <p className="font-bold">الأسعار التقريبية: {t.price}</p>
      </div>)}
      <p className="text-xs text-slate-500 px-2">المصدر: {TRANSIT_SOURCES.rail.source} · آخر مراجعة: {TRANSIT_SOURCES.rail.verifiedAt}. {TRANSIT_SOURCES.rail.note}</p>
    </div>}
  </div>
}

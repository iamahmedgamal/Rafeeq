import {useState} from 'react'
import {Zap,Droplets,Flame,ExternalLink,Info} from 'lucide-react'
import {calcElectricityBill,calcWaterBill,calcGasBill,DEFAULT_ELECTRICITY_SLABS,DEFAULT_WATER_SLABS} from '../utils/billCalc'
import {haptic} from '../utils/haptics'

export default function BillCalculator({remoteCfg={}}){
  const [mode,setMode]=useState('elec')
  const [kwh,setKwh]=useState(220)
  const [m3,setM3]=useState(25)
  const [sewage,setSewage]=useState(true)
  const [gasM3,setGasM3]=useState(28)
  const [meterType,setMeterType]=useState('regular')
  const [netBill,setNetBill]=useState(()=>Number(localStorage.getItem('rfq_net_bill')||260))
  const [mobBill,setMobBill]=useState(()=>Number(localStorage.getItem('rfq_mob_bill')||200))
  const [savedMonths,setSavedMonths]=useState(()=>{try{return JSON.parse(localStorage.getItem('rfq_household_budget_history')||'[]')}catch{return []}})
  const transitSpend=(()=>{try{const lg=JSON.parse(localStorage.getItem('rfq_trip_logs')||'[]');return Array.isArray(lg)?lg.reduce((a,x)=>a+(Number(x.fare)||0),0):0}catch{return 0}})()

  const elecSlabs=Array.isArray(remoteCfg.electricitySlabs)&&remoteCfg.electricitySlabs.length===7?remoteCfg.electricitySlabs:DEFAULT_ELECTRICITY_SLABS
  const waterSlabs=Array.isArray(remoteCfg.waterSlabs)&&remoteCfg.waterSlabs.length===4?remoteCfg.waterSlabs:DEFAULT_WATER_SLABS
  const updatedLabel=remoteCfg.tariffsUpdatedAt||'أغسطس 2026'

  const elecRes=calcElectricityBill(kwh,elecSlabs)
  const waterRes=calcWaterBill(m3,sewage,waterSlabs)
  const gasRes=calcGasBill(gasM3)

  const switchMode=next=>{haptic(8);setMode(next)}

  return <div className="rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="font-bold text-sm text-nile dark:text-white">حاسبة الكهرباء والمياه والغاز</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">تقدير فوري للفاتورة المنزلية · آخر تحديث للتعريفة: {updatedLabel}</p>
      </div>
      <div className="inline-flex rounded-2xl bg-paper p-1 dark:bg-night">
        <button onClick={()=>switchMode('elec')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all '+(mode==='elec'?'bg-brand text-white shadow-sm':'text-slate-600 dark:text-slate-300')}>
          <Zap size={13}/>كهرباء
        </button>
        <button onClick={()=>switchMode('water')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all '+(mode==='water'?'bg-brand text-white shadow-sm':'text-slate-600 dark:text-slate-300')}>
          <Droplets size={13}/>مياه
        </button>
        <button onClick={()=>switchMode('gas')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all '+(mode==='gas'?'bg-brand text-white shadow-sm':'text-slate-600 dark:text-slate-300')}>
          <Flame size={13}/>غاز
        </button>
      </div>
    </div>

    {mode==='elec'?<div className="space-y-3">
      <div className="flex flex-wrap gap-1.5 text-[11px]">{[['regular','منزلي عادي / كودي'],['prepaid','مسبق الدفع (كارت)'],['old','عداد قديم']].map(([k,l])=><button key={k} type="button" onClick={()=>setMeterType(k)} className={'rounded-xl px-2.5 py-1 font-bold '+(meterType===k?'bg-nile text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{l}</button>)}</div>
      <div>
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span>الاستهلاك الشهري (كيلووات/ساعة)</span>
          <span className="text-brand">{kwh} ك.و.س</span>
        </div>
        <input type="range" min="0" max="1200" step="10" value={kwh} onChange={e=>setKwh(Number(e.target.value))} className="w-full accent-brand"/>
        <div className="flex items-center gap-2 mt-2">
          <input type="number" min="0" max="5000" value={kwh} onChange={e=>setKwh(Math.max(0,Number(e.target.value)||0))} className="w-28 rounded-xl border border-softgray bg-paper px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night"/>
          <span className="rounded-xl bg-mint-wash px-2.5 py-1.5 text-[11px] font-bold text-nile dark:bg-brand/20 dark:text-mint">{elecRes.slabLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center dark:bg-night">
        <div><div className="text-[10px] text-slate-500">قيمة الاستهلاك</div><div className="text-sm font-extrabold">{elecRes.energyCost} ج.م</div></div>
        <div><div className="text-[10px] text-slate-500">خدمة العملاء (رسوم ثابتة للشريحة)</div><div className="text-sm font-extrabold">{elecRes.customerFee} ج.م</div></div>
        <div><div className="text-[10px] text-slate-500">الإجمالي التقديري</div><div className="text-base font-extrabold text-brand">{elecRes.total} ج.م</div></div>
      </div>

      <a href="https://egyptera.org/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline">
        <ExternalLink size={12}/>جهاز تنظيم مرفق الكهرباء وحماية المستهلك
      </a>
    </div>:mode==='water'?<div className="space-y-3">
      <div>
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span>الاستهلاك الشهري (م³ — 25 م³ مجرد مثال افتراضي)</span>
          <span className="text-brand">{m3} م³</span>
        </div>
        <input type="range" min="0" max="80" step="1" value={m3} onChange={e=>setM3(Number(e.target.value))} className="w-full accent-brand"/>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
          <div className="flex items-center gap-2">
            <input type="number" min="0" max="500" value={m3} onChange={e=>setM3(Math.max(0,Number(e.target.value)||0))} className="w-24 rounded-xl border border-softgray bg-paper px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night"/>
            <span className="rounded-xl bg-[#EDF2F8] px-2.5 py-1.5 text-[11px] font-bold text-nile dark:bg-[#6488B9]/20 dark:text-mint">{waterRes.slabLabel}</span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={sewage} onChange={e=>setSewage(e.target.checked)} className="accent-brand"/>
            مخدوم بالصرف الصحي
          </label>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center dark:bg-night">
        <div><div className="text-[10px] text-slate-500">المياه</div><div className="text-sm font-extrabold">{waterRes.waterCost} ج.م</div></div>
        <div><div className="text-[10px] text-slate-500">الصرف والرسوم</div><div className="text-sm font-extrabold">{(waterRes.sewageCost+waterRes.serviceFee).toFixed(2)} ج.م</div></div>
        <div><div className="text-[10px] text-slate-500">الإجمالي التقديري</div><div className="text-base font-extrabold text-brand">{waterRes.total} ج.م</div></div>
      </div>

      <a href="https://dsp.hcww.com.eg/calcBill" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline">
        <ExternalLink size={12}/>الحاسبة الرسمية للشركة القابضة للمياه
      </a>
    </div>:<div className="space-y-3">
      <div className="flex items-center justify-between text-xs"><span className="font-bold">استهلاك الغاز الطبيعي (م³)</span><span className="font-extrabold text-brand">{gasM3} م³</span></div>
      <input type="range" min="1" max="150" value={gasM3} onChange={e=>setGasM3(Number(e.target.value))} className="w-full accent-brand"/>
      <div className="rounded-2xl bg-paper p-3 text-xs dark:bg-night flex items-center justify-between"><span>{gasRes.tier}</span><strong className="text-base text-brand">{gasRes.total} ج.م</strong></div>
    </div>}

    {/* Unified Household Monthly Budget Tracker */}
    <div className="rounded-2xl border border-brand/30 bg-mint-wash/40 p-3.5 text-xs dark:bg-night space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold text-nile dark:text-mint">📒 ميزانية البيت والفواتير الشهرية الموحدة</span>
        <span className="rounded-full bg-brand px-3 py-0.5 text-[11px] font-extrabold text-white">
          إجمالي الشهر: {Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend)} ج.م
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-[11px]">
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <span className="block text-slate-500">كهرباء + مياه + غاز</span>
          <strong className="text-nile dark:text-white">{Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total))} ج.م</strong>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <label className="block text-slate-500">إنترنت وموبايل (ج.م)</label>
          <input type="number" min="0" value={netBill+mobBill} onChange={e=>{const v=Math.max(0,Number(e.target.value)||0);setNetBill(Math.round(v*0.55));setMobBill(Math.round(v*0.45));try{localStorage.setItem('rfq_net_bill',String(Math.round(v*0.55)));localStorage.setItem('rfq_mob_bill',String(Math.round(v*0.45)))}catch{}}} className="mt-0.5 w-full rounded bg-paper px-1.5 py-0.5 font-bold text-nile dark:bg-night dark:text-white"/>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2 col-span-2 sm:col-span-1">
          <span className="block text-slate-500">مصاريف المشاوير المسجلة</span>
          <strong className="text-brand">{transitSpend} ج.م</strong>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button type="button" onClick={()=>{
          const monthLabel=new Date().toLocaleDateString('ar-EG',{month:'long',year:'numeric'})
          const total=Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend)
          const next=[{id:'m_'+Date.now(),month:monthLabel,total,elec:elecRes.total,water:waterRes.total,gas:gasRes.total,transit:transitSpend},...savedMonths.slice(0,5)]
          setSavedMonths(next)
          try{localStorage.setItem('rfq_household_budget_history',JSON.stringify(next))}catch{}
        }} className="rounded-xl bg-nile px-3 py-1.5 text-[11px] font-bold text-white dark:bg-brand">+ حفظ إجمالي هذا الشهر في السجل</button>
        {savedMonths.length>0&&<span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">آخر شهر محفوظ ({savedMonths[0].month}): <strong>{savedMonths[0].total} ج.م</strong></span>}
      </div>
    </div>

        <div className="rounded-2xl border border-softgray bg-paper p-3 text-[11px] leading-6 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300 space-y-1">
      <p className="font-extrabold text-nile dark:text-mint">إزاي تقرأ العداد وتحسبها؟</p>
      <p>1. <strong>الاستهلاك الشهري</strong> = القراءة الحالية في العداد − قراءة الشهر اللي فات (بالكيلووات للكهرباء أو بالمتر المكعب للمياه).</p>
      <p>2. <strong>الحسبة</strong> = استهلاكك بيتقسم على الشريحة المناسبة + <strong>خدمة العملاء</strong> (رسوم ثابتة بتحددها الشركة حسب الشريحة، زي 11 ج.م في شريحة 4 كهرباء) + الصرف الصحي للمياه.</p>
    </div>
    <p className="flex items-start gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
      <Info size={12} className="shrink-0 mt-0.5"/>
      الأرقام تقديرية للاسترشاد ولا تشمل متأخرات أو دمغات خاصة بالمحافظة أو قراءات تراكمية.
    </p>
  </div>
}

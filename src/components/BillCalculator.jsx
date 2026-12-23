import { ltrRange } from '../utils/bidi'
import { trEn } from '../utils/i18nContent'
import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import {useState,useEffect} from 'react'
import {UTILITY_RATES} from '../data/utilityRates'
import {Zap,Droplets,Flame,ExternalLink,Info} from 'lucide-react'
import {calcElectricityBill,calcKodiMeterBill,KODI_METER_RATE,calcWaterBill,calcGasBill,DEFAULT_ELECTRICITY_SLABS,DEFAULT_WATER_SLABS,EXPENSE_CATEGORIES,parseSmartExpenseText} from '../utils/billCalc'
import {haptic} from '../utils/haptics'
import {budgetPeriod, monthBudget, parseAmount} from '../utils/budgetTotals'
import {arDate} from '../utils/dateFormat'

const slabEn=(l,en)=>en?String(l||'').replace('الشريحة','Tier').replace('ك.و.س','kWh').replace('م³','m³').replace('جنيه','EGP').replace('سعر موحد','Flat'):l
export default function BillCalculator({remoteCfg={},lang='ar'}){ const en=lang==='en'
  const [mode,setMode]=useState('elec')
  const [kwh,setKwh]=useState(220)
  const [m3,setM3]=useState(25)
  const [sewage,setSewage]=useState(true)
  const [gasM3,setGasM3]=useState(28)
  const [meterType,setMeterType]=useState('regular')
  const [hasUserInput,setHasUserInput]=useState(false)
  const maxKwh=5000


  const elecSlabs=Array.isArray(remoteCfg.electricitySlabs)&&remoteCfg.electricitySlabs.length===7?remoteCfg.electricitySlabs:DEFAULT_ELECTRICITY_SLABS
  const waterSlabs=Array.isArray(remoteCfg.waterSlabs)&&remoteCfg.waterSlabs.length===4?remoteCfg.waterSlabs:DEFAULT_WATER_SLABS
  const tariff=remoteCfg.tariffsSources?.[mode]
  const kodiRate=Number(remoteCfg.kodiMeterRate)>0?Number(remoteCfg.kodiMeterRate):KODI_METER_RATE
  const isKodi=meterType==='kodi'

  const elecRes=isKodi?calcKodiMeterBill(kwh,kodiRate):calcElectricityBill(kwh,elecSlabs)
  const exampleElectricity=calcElectricityBill(220,elecSlabs)
  const tariffRecord=UTILITY_RATES.find(r=>r.id==='electricity')
  const tariffAsOf=en?tariffRecord?.tariffAsOf?.en:tariffRecord?.tariffAsOf?.ar
  const increaseNote=tariffRecord?.increaseNote
  const increaseEffectiveMonth=en?increaseNote?.effectiveMonth?.en:increaseNote?.effectiveMonth?.ar
  const increaseDetail=en?increaseNote?.detail?.en:increaseNote?.detail?.ar
  const tariffSummary=trEn('تقريبي، بآخر جدول رسمي منشور للكهرباء ({tariffAsOf}). الوزارة أعلنت زيادة متوسطها {rate}% من فاتورة {effectiveMonth}، {detail}. راجع التعريفة الحالية عند شركة المرافق.',lang,{tariffAsOf,rate:increaseNote?.rate,effectiveMonth:increaseEffectiveMonth,detail:increaseDetail})
  const kodiNote=en
    ? `A code meter is billed at a flat ${kodiRate} EGP per kWh with no tiers, and no customer-service fee is published for code meters, so none is included here. If you hold a utility connection approval certificate, distributors bill the code meter on tiers until it becomes a legal meter (Egyptian Electricity Holding Company statement, 6 September 2026), so ask your distributor about your case.`
    : trEn('العداد الكودي بيتحاسب بسعر موحد {rate} جنيه للكيلووات من غير شرائح، ومفيش رسوم خدمة عملاء منشورة للعداد الكودي فمش محسوبة هنا. ولو معاك شهادة موافقة على توصيل المرافق، شركات التوزيع بتحاسب العداد الكودي بنظام الشرائح لحد ما يتحول لعداد قانوني (بيان الشركة القابضة لكهرباء مصر 6 سبتمبر 2026)، فاسأل شركة التوزيع عن حالتك.',lang,{rate:kodiRate})
  const exampleTier=ltrRange(slabEn(exampleElectricity.slabLabel,en))
  const waterRes=calcWaterBill(m3,sewage,waterSlabs)
  const gasRes=calcGasBill(gasM3)

  useEffect(()=>{if(!hasUserInput)return;try{localStorage.setItem('rfq_bill_calc_last',JSON.stringify({elec:elecRes.total,water:waterRes.total,gas:gasRes.total,kwh,m3,gasM3}))}catch{}},[hasUserInput,elecRes.total,waterRes.total,gasRes.total,kwh,m3,gasM3])
  const switchMode=next=>{haptic(8);setMode(next)}

  return <div className="rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="font-bold text-sm text-nile dark:text-white">{trEn('حاسبة الكهرباء والمياه والغاز', lang)}</h3>
        <p className="text-xs text-slate-500">{tariffSummary}</p>
      </div>
      <div className="inline-flex rounded-2xl bg-paper p-1 dark:bg-night">
        <button onClick={()=>switchMode('elec')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all '+(mode==='elec'?'bg-brand text-white shadow-sm':'text-slate-600 dark:text-slate-300')}>
          <Zap size={13}/>{trEn('كهرباء', lang)}
        </button>
        <button onClick={()=>switchMode('water')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all '+(mode==='water'?'bg-brand text-white shadow-sm':'text-slate-600 dark:text-slate-300')}>
          <Droplets size={13}/>{trEn('مياه', lang)}
        </button>
        <button onClick={()=>switchMode('gas')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all '+(mode==='gas'?'bg-brand text-white shadow-sm':'text-slate-600 dark:text-slate-300')}>
          <Flame size={13}/>{trEn('غاز', lang)}
        </button>
      </div>
    </div>

    {mode==='elec'?<div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5 text-xs">{[['regular',trEn('منزلي عادي', lang),trEn('فاتورة بشرائح ورقم اشتراك', lang)],['kodi',trEn('عداد كودي', lang),trEn('كود بيتكتب في العداد', lang)],['prepaid',trEn('مسبق الدفع (كارت)', lang),trEn('شحن بكارت في العداد', lang)],['old',trEn('عداد قديم', lang),trEn('عداد قديم مش مسبق الدفع ولا كودي', lang)]].map(([k,l,hint])=><button key={k} type="button" onClick={()=>setMeterType(k)} className={'rounded-xl px-2.5 py-1.5 text-start font-bold '+(meterType===k?'bg-nile text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}><span className="block">{l}</span><span className={'mt-0.5 block text-xs font-normal '+(meterType===k?'text-white/80':'text-slate-500 dark:text-slate-400')}>{hint}</span></button>)}</div>
      <div>
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span>{trEn('الاستهلاك الشهري (كيلووات/ساعة)', lang)}</span>
          <span className="text-brand">{kwh} {trEn('ك.و.س', lang)}</span>
        </div>
        <p className="mb-1.5 text-xs leading-4 text-slate-500 dark:text-slate-400">{trEn('الرقم ده في الفاتورة غالبًا اسمه «الاستهلاك» أو «كمية الاستهلاك»، وبالكيلووات ساعة.', lang)}</p>
        <input type="range" min="0" max={maxKwh} step="10" value={kwh} onChange={e=>{setHasUserInput(true);setKwh(Math.min(maxKwh,Math.max(0,Number(e.target.value)||0)))}} className="w-full accent-brand"/>
        <div className="flex items-center gap-2 mt-2">
          <input type="number" min="0" max={maxKwh} value={kwh} onChange={e=>{setHasUserInput(true);setKwh(Math.min(maxKwh,Math.max(0,Number(e.target.value)||0)))}} className="w-28 rounded-xl border border-softgray bg-paper px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night"/>
          <span className="rounded-xl bg-mint-wash px-2.5 py-1.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{isKodi?(en?`Flat ${kodiRate} EGP/kWh`:`سعر موحد ${kodiRate} جنيه/ك.و.س`):ltrRange(slabEn(elecRes.slabLabel,en))}</span>
        </div>
      </div>

      {isKodi?<div className="grid grid-cols-2 gap-2 rounded-2xl bg-paper p-3 text-center dark:bg-night">
        <div><div className="text-xs text-slate-500">{trEn('قيمة الاستهلاك (سعر موحد بدون شرائح)', lang)}</div><div className="text-sm font-extrabold">{elecRes.energyCost} {trEn('ج.م', lang)}</div></div>
        <div><div className="text-xs text-slate-500">{trEn('الإجمالي التقديري', lang)}</div><div className="text-base font-extrabold text-brand">{elecRes.total} {trEn('ج.م', lang)}</div></div>
      </div>:<div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center dark:bg-night">
        <div><div className="text-xs text-slate-500">{trEn('قيمة الاستهلاك', lang)}</div><div className="text-sm font-extrabold">{elecRes.energyCost} {trEn('ج.م', lang)}</div></div>
        <div><div className="text-xs text-slate-500">{trEn('خدمة العملاء (رسوم ثابتة للشريحة)', lang)}</div><div className="text-sm font-extrabold">{elecRes.customerFee} {trEn('ج.م', lang)}</div></div>
        <div><div className="text-xs text-slate-500">{trEn('الإجمالي التقديري', lang)}</div><div className="text-base font-extrabold text-brand">{elecRes.total} {trEn('ج.م', lang)}</div></div>
      </div>}
      {isKodi?<p className="rounded-2xl bg-mint-wash p-3 text-xs text-nile dark:bg-brand/20 dark:text-mint">{kodiNote}</p>:null}

      <a href="https://egyptera.org/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
        <ExternalLink size={12}/>{trEn('جهاز تنظيم مرفق الكهرباء وحماية المستهلك', lang)}
      </a>
    </div>:mode==='water'?<div className="space-y-3">
      <div>
        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
          <span>{trEn('الاستهلاك الشهري (م³ — 25 م³ مجرد مثال افتراضي)', lang)}</span>
          <span className="text-brand">{m3} {trEn('م³', lang)}</span>
        </div>
        <input type="range" min="0" max="500" step="1" value={m3} onChange={e=>{setHasUserInput(true);setM3(Number(e.target.value))}} className="w-full accent-brand"/>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
          <div className="flex items-center gap-2">
            <input type="number" min="0" max="500" value={m3} onChange={e=>{setHasUserInput(true);setM3(Math.max(0,Number(e.target.value)||0))}} className="w-24 rounded-xl border border-softgray bg-paper px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night"/>
            <span className="rounded-xl bg-[#EDF2F8] px-2.5 py-1.5 text-xs font-bold text-nile dark:bg-[#6488B9]/20 dark:text-mint">{ltrRange(slabEn(waterRes.slabLabel,en))}</span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={sewage} onChange={e=>setSewage(e.target.checked)} className="accent-brand"/>
            {trEn('مخدوم بالصرف الصحي', lang)}
          </label>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center dark:bg-night">
        <div><div className="text-xs text-slate-500">{trEn('المياه', lang)}</div><div className="text-sm font-extrabold">{waterRes.waterCost} {trEn('ج.م', lang)}</div></div>
        <div><div className="text-xs text-slate-500">{trEn('الصرف والرسوم', lang)}</div><div className="text-sm font-extrabold">{(waterRes.sewageCost+waterRes.serviceFee).toFixed(2)} {trEn('ج.م', lang)}</div></div>
        <div><div className="text-xs text-slate-500">{trEn('الإجمالي التقديري', lang)}</div><div className="text-base font-extrabold text-brand">{waterRes.total} {trEn('ج.م', lang)}</div></div>
      </div>

      <a href="https://dsp.hcww.com.eg/calcBill" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
        <ExternalLink size={12}/>{trEn('الحاسبة الرسمية للشركة القابضة للمياه', lang)}
      </a>
    </div>:<div className="space-y-3">
      <div className="flex items-center justify-between text-xs"><span className="font-bold">{trEn('استهلاك الغاز الطبيعي (م³)', lang)}</span><span className="font-extrabold text-brand">{gasM3} {trEn('م³', lang)}</span></div>
      <input type="range" min="1" max="150" value={gasM3} onChange={e=>{setHasUserInput(true);setGasM3(Number(e.target.value))}} className="w-full accent-brand"/>
      <div className="rounded-2xl bg-paper p-3 text-xs dark:bg-night flex items-center justify-between"><span>{ltrRange(gasRes.tier)}</span><div className="text-end"><div className="text-xs text-slate-500">{trEn('الإجمالي التقديري', lang)}</div><strong className="text-base text-brand">{gasRes.total} {trEn('ج.م', lang)}</strong></div></div>
    </div>}

        <div className="rounded-2xl border border-softgray bg-paper p-3 text-xs leading-6 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300 space-y-1">
      <p className="font-extrabold text-nile dark:text-mint">{trEn('إزاي تقرأ العداد وتحسبها؟', lang)}</p>
      <p>1. <strong>{trEn('الاستهلاك الشهري', lang)}</strong> {trEn('= القراءة الحالية في العداد − قراءة الشهر اللي فات (بالكيلووات للكهرباء أو بالمتر المكعب للمياه).', lang)}</p>
      <p>2. <strong>{trEn('الحسبة', lang)}</strong> {trEn('= استهلاكك بيتقسم على الشريحة المناسبة +', lang)} <strong>{trEn('خدمة العملاء', lang)}</strong> {trEn('(رسوم ثابتة بتحددها الشركة حسب الشريحة، زي {fee} ج.م في {tier}) + الصرف الصحي للمياه.', lang, { fee: exampleElectricity.customerFee, tier: exampleTier })}</p>
    </div>
    <details data-testid="utility-rates" className="rounded-2xl border border-softgray bg-paper p-3 text-xs leading-6 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">
      <summary className="cursor-pointer select-none font-extrabold text-nile dark:text-mint">{trEn('أسعار تانية: الأنبوبة والإنترنت وتعريفة المياه', lang)}</summary>
      <div className="mt-2 space-y-3">
        {UTILITY_RATES.map(r=><div key={r.id}>
          <p className="font-bold">{en ? (r.titleEn || r.title) : r.title}{r.state==='estimate'&&<span className="mr-1 rounded-md bg-amber-100 px-1.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{trEn('تقدير', lang)}</span>}</p>
          {/* The figures are the source's own words, kept in Arabic rather than retyped: a number translated by hand is a
              number nobody checked. In English mode the block says so once instead of printing Arabic with no explanation. */}
          {en&&<p className="text-xs text-slate-500 dark:text-slate-400">{trEn('الأرقام دي منشورة بالعربي في المصدر، ومنقولة زي ما هي.', lang)}</p>}
          <ul className="list-disc pr-4" dir={en ? 'rtl' : undefined}>{r.lines.map((l,i)=><li key={i}>{l}</li>)}</ul>
          <p className="text-slate-500 dark:text-slate-400">{r.note} {trEn('آخر مراجعة', lang)} <bdi dir="auto">{arDate(r.checkedAt)}</bdi>.{r.source&&<> </>}</p>
        </div>)}
      </div>
    </details>
    <p className="flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
      <Info size={12} className="shrink-0 mt-0.5"/>
      {trEn('الأرقام تقديرية للاسترشاد ولا تشمل متأخرات أو دمغات خاصة بالمحافظة أو قراءات تراكمية.', lang)}
    </p>
  </div>
}


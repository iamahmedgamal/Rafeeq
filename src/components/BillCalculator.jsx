import CatalogEvidence from './ui/CatalogEvidence'
import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import {useState} from 'react'
import {Zap,Droplets,Flame,ExternalLink,Info} from 'lucide-react'
import {calcElectricityBill,calcWaterBill,calcGasBill,DEFAULT_ELECTRICITY_SLABS,DEFAULT_WATER_SLABS,EXPENSE_CATEGORIES,parseSmartExpenseText} from '../utils/billCalc'
import {haptic} from '../utils/haptics'
import {budgetPeriod, monthBudget, parseAmount} from '../utils/budgetTotals'

export default function BillCalculator({remoteCfg={},lang='ar'}){ const en=lang==='en'
  const [mode,setMode]=useState('elec')
  const [kwh,setKwh]=useState(220)
  const [m3,setM3]=useState(25)
  const [sewage,setSewage]=useState(true)
  const [gasM3,setGasM3]=useState(28)
  const [meterType,setMeterType]=useState('regular')
  const [netBill,setNetBill]=useState(()=>Number(localStorage.getItem('rfq_net_bill')||0))
  const [mobBill,setMobBill]=useState(()=>Number(localStorage.getItem('rfq_mob_bill')||0))
  const [savedMonths,setSavedMonths]=useState(()=>{try{return JSON.parse(localStorage.getItem('rfq_household_budget_history')||'[]')}catch{return []}})
  const [smartInput,setSmartInput]=useState('')
  const [voiceBusy,setVoiceBusy]=useState(false)
  const [voiceMsg,setVoiceMsg]=useState('')
  const [monthlyLimit,setMonthlyLimit]=useState(()=>Number(localStorage.getItem('rfq_monthly_budget_limit')||12000))
  const [month,setMonth]=useState(budgetPeriod)
  const [visibleEntries,setVisibleEntries]=useState(8)
  const [entryKind,setEntryKind]=useState('expense')
  const [category,setCategory]=useState('')
  const [newCategory,setNewCategory]=useState('')
  const [customCategories,setCustomCategories]=useState(()=>{try{const rows=JSON.parse(localStorage.getItem('rfq_budget_categories')||'[]');return Array.isArray(rows)?rows:[]}catch{return []}})
  const [budgetAlert,setBudgetAlert]=useState(()=>localStorage.getItem('rfq_budget_alert')==='1')
  const [expenses,setExpenses]=useState(()=>{try{return JSON.parse(localStorage.getItem('rfq_smart_expenses')||'[]')}catch{return []}})

  const addSmartExpense=txt=>{
    const parsed=parseSmartExpenseText(txt||smartInput)
    const chosen=[...EXPENSE_CATEGORIES,...customCategories].find(item=>item.id===category)
    if(parsed&&chosen){parsed.category=chosen.id;parsed.categoryLabel=chosen.label}
    if(parsed)parsed.kind=entryKind
    if(!parsed){setVoiceMsg('اكتب أو انطق المبلغ والسبب (مثال: 150 جنيه بنزين أو الصق رسالة البنك)');return}
    const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date())
    parsed.date=['year','month','day'].map(key=>date.find(part=>part.type===key).value).join('-')
    if(month!==parsed.date.slice(0,7))setMonth(parsed.date.slice(0,7))
    const {raw,...entry}=parsed
    const next=[entry,...expenses]
    setExpenses(next)
    setSmartInput('')
    setVoiceMsg(`تم تسجيل ${parsed.amount} ج.م في (${parsed.categoryLabel}) ✓`)
    try{localStorage.setItem('rfq_smart_expenses',JSON.stringify(next))}catch{}
  }

  const startVoiceExpense=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!SR){setVoiceMsg('متصفحك الحالي لا يدعم الإملاء الصوتي المباشر — اكتب الجملة أو الصق رسالة البنك في المربع.');return}
    try{
      const rec=new SR()
      rec.lang='ar-EG'
      rec.interimResults=false
      setVoiceBusy(true)
      setVoiceMsg('🎤 اتكلم دلوقتي (مثال: دفعت 200 جنيه سوبرماركت)...')
      rec.onresult=ev=>{
        const transcript=ev?.results?.[0]?.[0]?.transcript||''
        setVoiceBusy(false)
        if(transcript){setSmartInput(transcript);addSmartExpense(transcript)}
      }
      rec.onerror=()=>{setVoiceBusy(false);setVoiceMsg('تعذر التقاط الصوت — جرّب مرة تانية أو اكتب المبلغ.')}
      rec.onend=()=>setVoiceBusy(false)
      rec.start()
    }catch{
      setVoiceBusy(false)
    }
  }
  const trips=(()=>{try{return JSON.parse(localStorage.getItem('rfq_transit_expense_log')??localStorage.getItem('rfq_trip_logs')??'[]')}catch{return []}})()
  const budget=monthBudget(expenses,trips,month)
  const transitSpend=budget.transit
  const smartExpenseTotal=budget.spending-transitSpend
  const addCategory=()=>{
    const label=newCategory.trim().slice(0,30)
    if(!label||customCategories.length>=20||[...EXPENSE_CATEGORIES,...customCategories].some(item=>item.label===label))return
    const row={id:'custom_'+crypto.randomUUID(),label}
    const next=[...customCategories,row]
    setCustomCategories(next);setCategory(row.id);setNewCategory('')
    try{localStorage.setItem('rfq_budget_categories',JSON.stringify(next))}catch{}
  }

  const elecSlabs=Array.isArray(remoteCfg.electricitySlabs)&&remoteCfg.electricitySlabs.length===7?remoteCfg.electricitySlabs:DEFAULT_ELECTRICITY_SLABS
  const waterSlabs=Array.isArray(remoteCfg.waterSlabs)&&remoteCfg.waterSlabs.length===4?remoteCfg.waterSlabs:DEFAULT_WATER_SLABS
  const tariff=remoteCfg.tariffsSources?.[mode]

  const elecRes=calcElectricityBill(kwh,elecSlabs)
  const waterRes=calcWaterBill(m3,sewage,waterSlabs)
  const gasRes=calcGasBill(gasM3)

  const switchMode=next=>{haptic(8);setMode(next)}

  return <div className="ms-12 rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="font-bold text-sm text-nile dark:text-white">حاسبة الكهرباء والمياه والغاز</h3>
        <p className="text-xs text-slate-500">{en?'Estimated bill. Check the current tariff with your provider.':'الفاتورة تقديرية. راجع التعريفة الحالية عند شركة المرافق.'}</p>
        <CatalogEvidence record={tariff} lang={lang}/>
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

    {/* Local expense and income log */}
    <div className="rounded-2xl border border-line bg-white p-3.5 text-xs shadow-sm dark:border-night-line dark:bg-night-2 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-extrabold text-nile dark:text-white">{en?'Monthly budget and transactions':'الميزانية الشهرية والحركات'}</h4>
          <p className="mt-1 text-slate-500">{en?'Records are stored on this device.':'الحركات بتتحفظ على الجهاز ده.'}</p>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <label htmlFor="rfq-monthly-limit" className="text-slate-500">{en?'Monthly limit':'هدف الميزانية'}</label>
          <input id="rfq-monthly-limit" type="number" min="500" step="500" value={monthlyLimit} onChange={e=>{const v=Math.max(500,Number(e.target.value)||10000);setMonthlyLimit(v);try{localStorage.setItem('rfq_monthly_budget_limit',String(v))}catch{}}} className="w-24 rounded-lg border border-line bg-paper px-2 py-1 font-extrabold text-nile dark:border-night-line dark:bg-night dark:text-mint"/>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <label className="grid gap-1">{en?'Month':'الشهر'}<input type="month" className="min-w-0 w-full rounded-lg border border-line bg-paper p-2 dark:border-night-line dark:bg-night" value={month} onChange={event=>{setMonth(event.target.value||budgetPeriod());setVisibleEntries(8)}}/></label>
        <label className="grid gap-1">{en?'Entry type':'نوع الحركة'}<select className="min-w-0 w-full rounded-lg border border-line bg-paper p-2 dark:border-night-line dark:bg-night" value={entryKind} onChange={event=>setEntryKind(event.target.value)}><option value="expense">{en?'Expense':'مصروف'}</option><option value="income">{en?'Income':'دخل'}</option></select></label>
        <label className="grid gap-1">{en?'Category':'التصنيف'}<select className="min-w-0 w-full rounded-lg border border-line bg-paper p-2 dark:border-night-line dark:bg-night" value={category} onChange={event=>setCategory(event.target.value)}><option value="">{en?'Suggested category':'تصنيف مقترح'}</option>{[...EXPENSE_CATEGORIES,...customCategories].map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      </div>
      <details><summary className="cursor-pointer font-bold">{en?'Add a custom category':'إضافة تصنيف مخصص'}</summary><div className="mt-2 flex gap-2"><input className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night" aria-label={en?'New category name':'اسم التصنيف الجديد'} value={newCategory} maxLength={30} onChange={event=>setNewCategory(event.target.value)}/><button type="button" className="rounded-xl bg-brand px-3 py-2 font-bold text-white" onClick={addCategory}>{en?'Add':'أضف'}</button></div></details>
      <div className="flex flex-wrap gap-1.5">
        <input
          value={smartInput}
          onChange={e=>setSmartInput(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addSmartExpense()}}}
          placeholder="مثال: 150 جنيه بنزين، أو الصق رسالة خصم البنك / إنستا باي..."
          className="min-w-0 flex-1 basis-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold dark:border-night-line dark:bg-night"
        />
        <button type="button" onClick={startVoiceExpense} className={'rounded-xl px-3 py-2 text-xs font-extrabold text-white '+(voiceBusy?'bg-rose-600 animate-pulse':'bg-nile dark:bg-brand')}>
          {voiceBusy?'جاري الاستماع...':'🎤 بالصوت'}
        </button>
        <button type="button" onClick={()=>addSmartExpense()} className="rounded-xl bg-brand px-3.5 py-2 text-xs font-extrabold text-white">
          + تسجيل
        </button>
      </div>
      {voiceMsg&&<p className="text-[11px] font-bold text-brand dark:text-mint">{voiceMsg}</p>}

      {(()=>{
        const grandTotal=budget.spending
        const rem=monthlyLimit-grandTotal
        const pct=Math.min(100,Math.round((grandTotal/Math.max(1,monthlyLimit))*100))
        return <div className="space-y-2 rounded-xl bg-paper p-3 dark:bg-night">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
            <span>{en?'Recorded spending':'المصروف الفعلي'} · <strong className="text-brand">{grandTotal} {en?'EGP':'ج.م'}</strong></span>
            <span className={rem>=0?'text-emerald':'text-rose-600'}>{rem>=0?`متبقي من الميزانية: ${rem} ج.م`:`تجاوزت الميزانية بـ ${Math.abs(rem)} ج.م`}</span>
          </div>
          <p>{en?'Recorded income':'الدخل المسجل'} · {budget.income} {en?'EGP':'ج.م'}</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={budgetAlert} onChange={event=>{setBudgetAlert(event.target.checked);localStorage.setItem('rfq_budget_alert',event.target.checked?'1':'0')}}/>{en?'Show budget warning here':'ورّيني تنبيه الميزانية هنا'}</label>
          {budgetAlert&&pct>=80&&<p role="status" className="font-bold text-amber-800 dark:text-amber-200">{en?'Recorded spending reached 80% of the monthly limit.':'المصروف المسجل وصل لـ80٪ أو أكتر من الميزانية.'}</p>}
          <div className="h-2 w-full overflow-hidden rounded-full bg-white dark:bg-night-2" role="progressbar" aria-label={en?'Monthly budget usage':'المصروف من الميزانية'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className={'h-full rounded-full transition-all '+(pct>=90?'bg-rose-600':pct>=75?'bg-amber-500':'bg-brand')} style={{width:`${pct}%`}}/>
          </div>
          {budget.rows.length>0&&(
            <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
              {budget.rows.slice(0,visibleEntries).map(ex=>(
                <div key={ex.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] dark:bg-night-2">
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-nile dark:text-white">{ex.note}</span>
                    <span className="mx-1 text-[10px] text-slate-400">· {ex.categoryLabel}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-brand">{ex.kind==='income'?'+':'−'}{ex.amount} {en?'EGP':'ج.م'}</span>
                    <button type="button" aria-label={`${en?'Delete transaction':'حذف الحركة'}: ${ex.note}`} onClick={()=>{const nx=expenses.filter(i=>i.id!==ex.id);setExpenses(nx);try{localStorage.setItem('rfq_smart_expenses',JSON.stringify(nx))}catch{}}} className="text-rose-500 font-bold">✕</button>
                  </div>
                </div>
              ))}
              {budget.rows.length>visibleEntries&&<button type="button" className="w-full rounded-lg border border-line px-3 py-2 font-bold text-brand dark:text-mint" onClick={()=>setVisibleEntries(count=>count+20)}>{en?'Show older transactions':'اعرض حركات أقدم'} ({budget.rows.length-visibleEntries})</button>}
            </div>
          )}
        </div>
      })()}
    </div>

    {/* Unified Household Monthly Budget Tracker */}
    <div className="rounded-2xl border border-brand/30 bg-mint-wash/40 p-3.5 text-xs dark:bg-night space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold text-nile dark:text-mint">📒 ميزانية البيت والفواتير الشهرية الموحدة</span>
        <span className="rounded-full bg-brand px-3 py-0.5 text-[11px] font-extrabold text-white">
          تقدير الشهر مع الفواتير: {Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend+smartExpenseTotal)} ج.م
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-[11px]">
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <span className="block text-slate-500">كهرباء + مياه + غاز</span>
          <strong className="text-nile dark:text-white">{Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total))} ج.م</strong>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <label className="block text-slate-500">إنترنت (ج.م، اختياري)</label>
          <input type="text" inputMode="decimal" aria-label="إنترنت (ج.م)" defaultValue={netBill||''} placeholder="0" onChange={e=>{const n=parseAmount(e.target.value);const v=Number.isFinite(n)&&n>0?n:0;setNetBill(v);try{localStorage.setItem('rfq_net_bill',String(v))}catch{}}} className="mt-0.5 w-full rounded bg-paper px-1.5 py-0.5 font-bold text-nile dark:bg-night dark:text-white"/>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <label className="block text-slate-500">موبايل (ج.م، اختياري)</label>
          <input type="text" inputMode="decimal" aria-label="موبايل (ج.م)" defaultValue={mobBill||''} placeholder="0" onChange={e=>{const n=parseAmount(e.target.value);const v=Number.isFinite(n)&&n>0?n:0;setMobBill(v);try{localStorage.setItem('rfq_mob_bill',String(v))}catch{}}} className="mt-0.5 w-full rounded bg-paper px-1.5 py-0.5 font-bold text-nile dark:bg-night dark:text-white"/>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2 col-span-2 sm:col-span-1">
          <span className="block text-slate-500">مصاريف المشاوير المسجلة</span>
          <strong className="text-brand">{transitSpend} ج.م</strong>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <span className="block text-slate-500">المصاريف اليومية المسجلة</span>
          <strong className="text-brand">{smartExpenseTotal} ج.م</strong>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button type="button" onClick={()=>{
          const monthLabel=new Date().toLocaleDateString('ar-EG-u-nu-latn',{month:'long',year:'numeric'})
          const total=Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend+smartExpenseTotal)
          const next=[{id:'m_'+Date.now(),month:monthLabel,total,elec:elecRes.total,water:waterRes.total,gas:gasRes.total,transit:transitSpend,smartExpenses:smartExpenseTotal},...savedMonths.slice(0,5)]
          setSavedMonths(next)
          try{localStorage.setItem('rfq_household_budget_history',JSON.stringify(next))}catch{}
        }} className="rounded-xl bg-nile px-3 py-1.5 text-[11px] font-bold text-white dark:bg-brand">+ حفظ إجمالي هذا الشهر في السجل</button>
        <button type="button" onClick={async()=>{
          const total=Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend+smartExpenseTotal)
          const blob=await generateServiceSummaryCardPng({
            name:'ملخص فواتير وميزانية البيت الشهرية',
            badge:'ميزانية البيت · رفيق',
            subtitle:`إجمالي الشهر التقديري: ${total} ج.م · الحد الشهري: ${monthlyLimit} ج.م`,
            detailsTitle:'تفاصيل المصروفات',
            stepsTitle:'المتبقي من الميزانية',
            docs:[
              `⚡ فاتورة الكهرباء (${kwh} ك.و.س): ${elecRes.total} ج.م`,
              `💧 فاتورة المياه (${m3} م³): ${waterRes.total} ج.م`,
              `🔥 فاتورة الغاز الطبيعي (${gasM3} م³): ${gasRes.total} ج.م`,
              `🌐 إنترنت وموبايل: ${Number(netBill||0)+Number(mobBill||0)} ج.م`,
              `🚇 مصاريف المشاوير المسجلة: ${transitSpend} ج.م`,
              `🧾 المصاريف اليومية المسجلة: ${smartExpenseTotal} ج.م`
            ],
            steps:[`المتبقي من ميزانية الشهر (${monthlyLimit} ج.م): ${Math.max(0,monthlyLimit-total)} ج.م`]
          })
          await shareOrDownloadPngBlob(blob,'rafeeq-monthly-budget.png','ملخص ميزانية وفواتير البيت — رفيق')
        }} className="rounded-xl bg-brand px-3 py-1.5 text-[11px] font-bold text-white shadow-sm">📸 بطاقة الفواتير والميزانية (صورة)</button>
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

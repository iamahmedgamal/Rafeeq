import {useState,useEffect} from 'react'
import MonthInput from './ui/MonthInput.jsx'
import {ExternalLink,Info, Camera, BookText, Utensils, Bus, Pill, Zap, GraduationCap, Package, Banknote} from 'lucide-react'
// Line icons for budget categories, matching the مصروفاتك icon set (no emoji).
const CAT_ICONS={food:Utensils,transit:Bus,health:Pill,bills:Zap,schools:GraduationCap,other:Package}
import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import {EXPENSE_CATEGORIES,parseSmartExpenseText} from '../utils/billCalc'
import {budgetPeriod, monthBudget, parseAmount} from '../utils/budgetTotals'
import {loadExpenses, saveExpenses, EXPENSES_CHANGED_EVENT, catOf, loadBudgetLimit, saveBudgetLimit, deleteExpense} from '../utils/expensesStore'
import {syncAllWidgets} from '../utils/widgets'
import {et} from '../utils/expensesI18n.js'

/** Monthly budget, transactions, voice logging and the household budget.
 *  Lives under مصروفاتك. The Bills screen only publishes its last calculator totals. */
export default function BudgetPanel({lang='ar'}){ const en=lang==='en'
  const lastBills=(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_bill_calc_last')||'{}');return {elec:Number(v.elec)||0,water:Number(v.water)||0,gas:Number(v.gas)||0,kwh:v.kwh,m3:v.m3,gasM3:v.gasM3}}catch{return {elec:0,water:0,gas:0}}})()
  const elecRes={total:lastBills.elec},waterRes={total:lastBills.water},gasRes={total:lastBills.gas}
  const kwh=lastBills.kwh??'-',m3=lastBills.m3??'-',gasM3=lastBills.gasM3??'-'
  // Every other read in this file is wrapped: these two were not, and a WebView with storage disabled threw during
  // render, which takes the whole expenses screen down instead of showing a zero (23 Dec 2026).
  const [netBill,setNetBill]=useState(()=>{try{return Number(localStorage.getItem('rfq_net_bill')||0)}catch{return 0}})
  const [mobBill,setMobBill]=useState(()=>{try{return Number(localStorage.getItem('rfq_mob_bill')||0)}catch{return 0}})
  const [savedMonths,setSavedMonths]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_household_budget_history')||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}})
  const [smartInput,setSmartInput]=useState('')
  const [voiceBusy,setVoiceBusy]=useState(false)
  const [voiceMsg,setVoiceMsg]=useState('')
  // No default limit: the budget figures stay hidden until the user sets their own number.
  const [monthlyLimit,setMonthlyLimit]=useState(()=>loadBudgetLimit())
  const [month,setMonth]=useState(budgetPeriod)
  const [visibleEntries,setVisibleEntries]=useState(8)
  const [entryKind,setEntryKind]=useState('expense')
  const [category,setCategory]=useState('')
  const [newCategory,setNewCategory]=useState('')
  const [customCategories,setCustomCategories]=useState(()=>{try{const rows=JSON.parse(localStorage.getItem('rfq_budget_categories')||'[]');return Array.isArray(rows)?rows:[]}catch{return []}})
  const [budgetAlert,setBudgetAlert]=useState(()=>localStorage.getItem('rfq_budget_alert')==='1')
  const [expenses,setExpenses]=useState(()=>loadExpenses())
  useEffect(()=>{const sync=()=>setExpenses(loadExpenses());window.addEventListener(EXPENSES_CHANGED_EVENT,sync);return()=>window.removeEventListener(EXPENSES_CHANGED_EVENT,sync)},[])
  const LEGACY_TO_STORE={food:'food',transit:'transport',health:'health',bills:'home',schools:'kids',other:'other'}
  const persistExpenses=next=>{setExpenses(next);saveExpenses(next);syncAllWidgets().catch(()=>{})}
  const addSmartExpense=txt=>{
    const parsed=parseSmartExpenseText(txt||smartInput)
    const chosen=[...EXPENSE_CATEGORIES,...customCategories].find(item=>item.id===category)
    if(parsed&&chosen){parsed.category=chosen.id;parsed.categoryLabel=chosen.label}
    if(parsed)parsed.kind=entryKind
    if(!parsed){setVoiceMsg(et('اكتب أو انطق المبلغ والسبب (مثال: 150 جنيه بنزين أو الصق رسالة البنك)'));return}
    const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date())
    parsed.date=['year','month','day'].map(key=>date.find(part=>part.type===key).value).join('-')
    if(month!==parsed.date.slice(0,7))setMonth(parsed.date.slice(0,7))
    const {raw,...legacyEntry}=parsed
    const entry={...legacyEntry,category:LEGACY_TO_STORE[legacyEntry.category]||'other',categoryLabel:legacyEntry.categoryLabel||catOf(LEGACY_TO_STORE[legacyEntry.category]||'other').label,createdAt:Date.now()}
    const next=[entry,...expenses]
    persistExpenses(next)
    setSmartInput('')
    setVoiceMsg(et('تم تسجيل {amount} ج.م في ({label}) ✓',{amount:parsed.amount,label:et(parsed.categoryLabel)}))
  }

  const startVoiceExpense=async()=>{
    // The APK's WebView has no SpeechRecognition at all, so on a native build ask the system
    // recogniser through the RafeeqSystem bridge and take the transcript back from it. Only text
    // comes back; it goes to the same local parser below, and nothing is stored or uploaded.
    const sys=window.Capacitor?.isNativePlatform?.()?window.Capacitor?.Plugins?.RafeeqSystem:null
    if(sys?.startVoiceRecognition){
      setVoiceBusy(true)
      setVoiceMsg(et('اتكلم دلوقتي (مثال: دفعت 200 جنيه سوبرماركت)...'))
      try{
        const res=await sys.startVoiceRecognition({lang:'ar-EG'})
        setVoiceBusy(false)
        const transcript=String(res?.text||'').trim()
        if(transcript){setSmartInput(transcript);addSmartExpense(transcript)}
        else setVoiceMsg(res?.reason==='permission_denied'?et('التطبيق محتاج إذن الميكروفون عشان الإملاء الصوتي — فعّله من إعدادات التطبيق.'):et('تعذر التقاط الصوت — جرّب مرة تانية أو اكتب المبلغ.'))
        return
      }catch{
        setVoiceBusy(false)
        setVoiceMsg(et('تعذر التقاط الصوت — جرّب مرة تانية أو اكتب المبلغ.'))
        return
      }
    }
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!SR){setVoiceMsg(et('متصفحك الحالي لا يدعم الإملاء الصوتي المباشر — اكتب الجملة أو الصق رسالة البنك في المربع.'));return}
    try{
      const rec=new SR()
      rec.lang='ar-EG'
      rec.interimResults=false
      setVoiceBusy(true)
      setVoiceMsg(et('اتكلم دلوقتي (مثال: دفعت 200 جنيه سوبرماركت)...'))
      rec.onresult=ev=>{
        const transcript=ev?.results?.[0]?.[0]?.transcript||''
        setVoiceBusy(false)
        if(transcript){setSmartInput(transcript);addSmartExpense(transcript)}
      }
      rec.onerror=e=>{setVoiceBusy(false);setVoiceMsg(et('تعذر التقاط الصوت{detail} — جرّب مرة تانية أو اكتب المبلغ.',{detail:e&&e.error?' ('+e.error+')':''}))}
      rec.onend=()=>setVoiceBusy(false)
      rec.start()
    }catch{
      setVoiceBusy(false)
    }
  }
  const trips=(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_transit_expense_log')??localStorage.getItem('rfq_trip_logs')??'[]');return Array.isArray(v)?v:[]}catch{return []}})()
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
  return <div className="space-y-4">
    {/* Local expense and income log */}
    <div className="rounded-2xl border border-line bg-white p-3.5 text-xs shadow-sm dark:border-night-line dark:bg-night-2 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-extrabold text-nile dark:text-white">{et('الميزانية الشهرية والحركات')}</h4>
          <p className="mt-1 text-slate-500">{et('الحركات بتتحفظ على الجهاز ده.')}</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <label htmlFor="rfq-monthly-limit" className="text-slate-500">{et('هدف الميزانية')}</label>
          <input id="rfq-monthly-limit" type="number" min="500" step="500" value={monthlyLimit??''} placeholder="—" onChange={e=>{const raw=e.target.value;if(!raw){setMonthlyLimit(null);saveBudgetLimit(null);return}
            // The field used to clamp every keystroke to at least 500, so the first digit became 500 and 1000, 2000 or
            // 3000 could not be typed at all. Typing is left alone; the floor is applied when the field is left.
            const n=Number(raw);if(!Number.isFinite(n))return;setMonthlyLimit(n);if(n>=500)saveBudgetLimit(n)}}
          onBlur={()=>{const n=Number(monthlyLimit);const v=Number.isFinite(n)&&n>=500?n:500;setMonthlyLimit(v);saveBudgetLimit(v)}} className="w-24 rounded-lg border border-line bg-paper px-2 py-1 font-extrabold text-nile dark:border-night-line dark:bg-night dark:text-mint"/>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <label className="grid gap-1">{et('الشهر')}<MonthInput className="min-w-0 w-full rounded-lg border border-line bg-paper p-2 dark:border-night-line dark:bg-night" value={month} onChange={event=>{setMonth(event.target.value||budgetPeriod());setVisibleEntries(8)}}/></label>
        <label className="grid gap-1">{et('نوع الحركة')}<select className="min-w-0 w-full rounded-lg border border-line bg-paper p-2 dark:border-night-line dark:bg-night" value={entryKind} onChange={event=>setEntryKind(event.target.value)}><option value="expense">{et('مصروف')}</option><option value="income">{et('دخل')}</option></select></label>
        <label className="grid gap-1">{et('التصنيف')}<select className="min-w-0 w-full rounded-lg border border-line bg-paper p-2 dark:border-night-line dark:bg-night" value={category} onChange={event=>setCategory(event.target.value)}><option value="">{et('تصنيف مقترح')}</option>{[...EXPENSE_CATEGORIES,...customCategories].map(item=><option key={item.id} value={item.id}>{et(item.label)}</option>)}</select></label>
      </div>
      <details><summary className="cursor-pointer font-bold">{et('إضافة تصنيف مخصص')}</summary><div className="mt-2 flex gap-2"><input className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night" aria-label={et('اسم التصنيف الجديد')} value={newCategory} maxLength={30} onChange={event=>setNewCategory(event.target.value)}/><button type="button" className="rounded-xl bg-brand px-3 py-2 font-bold text-white" onClick={addCategory}>{et('أضف')}</button></div></details>
      <div className="flex flex-wrap gap-1.5">
        <input
          value={smartInput}
          onChange={e=>setSmartInput(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addSmartExpense()}}}
          placeholder={et('مثال: 150 جنيه بنزين، أو الصق رسالة خصم البنك / إنستا باي...')}
          className="min-w-0 flex-1 basis-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold dark:border-night-line dark:bg-night"
        />
        <button type="button" onClick={startVoiceExpense} className={'rounded-xl px-3 py-2 text-xs font-extrabold text-white '+(voiceBusy?'bg-rose-600 animate-pulse':'bg-nile dark:bg-brand')}>
          {voiceBusy?et('جاري الاستماع...'):et('بالصوت')}
        </button>
        <button type="button" onClick={()=>addSmartExpense()} className="rounded-xl bg-brand px-3.5 py-2 text-xs font-extrabold text-white">
          {et('+ تسجيل')}
        </button>
      </div>
      {voiceMsg&&<p className="text-xs font-bold text-brand dark:text-mint">{voiceMsg}</p>}

      {(()=>{
        const grandTotal=budget.spending
        const rem=monthlyLimit==null?null:monthlyLimit-grandTotal
        const pct=monthlyLimit==null?0:Math.min(100,Math.round((grandTotal/Math.max(1,monthlyLimit))*100))
        return <div className="space-y-2 rounded-xl bg-paper p-3 dark:bg-night">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>{et('المصروف الفعلي')} · <strong className="text-brand">{grandTotal} {et('ج.م')}</strong></span>
            {rem!=null&&<span className={rem>=0?'text-emerald':'text-rose-600'}>{rem>=0?et('متبقي من الميزانية: {amount} ج.م',{amount:rem}):et('تجاوزت الميزانية بـ {amount} ج.م',{amount:Math.abs(rem)})}</span>}
          </div>
          <p>{et('الدخل المسجل')} · {budget.income} {et('ج.م')}</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={budgetAlert} onChange={event=>{setBudgetAlert(event.target.checked);try{localStorage.setItem('rfq_budget_alert',event.target.checked?'1':'0')}catch{}}}/>{et('ورّيني تنبيه الميزانية هنا')}</label>
          {budgetAlert&&monthlyLimit!=null&&pct>=80&&<p role="status" className="font-bold text-amber-800 dark:text-amber-200">{et('المصروف المسجل وصل لـ80٪ أو أكتر من الميزانية.')}</p>}
          <div className="h-2 w-full overflow-hidden rounded-full bg-white dark:bg-night-2" role="progressbar" aria-label={et('المصروف من الميزانية')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className={'h-full rounded-full transition-all '+(pct>=90?'bg-rose-600':pct>=75?'bg-amber-500':'bg-brand')} style={{width:`${pct}%`}}/>
          </div>
          {budget.rows.length>0&&(
            <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
              {budget.rows.slice(0,visibleEntries).map(ex=>(
                <div key={ex.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs dark:bg-night-2">
                  <div className="flex min-w-0 items-center gap-1.5 truncate">
                    {(()=>{const Icon=ex.kind==='income'?Banknote:(CAT_ICONS[ex.category]||Package);return <Icon size={14} className="shrink-0 text-brand" aria-hidden="true"/>})()}
                    <span className="font-bold text-nile dark:text-white">{ex.note&&ex.note===ex.categoryLabel?et(ex.note):ex.note}</span>
                    <span className="mx-1 text-xs text-slate-400">· {et(ex.categoryLabel)}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-brand">{ex.kind==='income'?'+':'−'}{ex.amount} {et('ج.م')}</span>
                    <button type="button" aria-label={et('حذف الحركة: {note}',{note:ex.note})} onClick={()=>{persistExpenses(deleteExpense(expenses,ex.id));import('../utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',[ex])).catch(()=>{})}} className="text-rose-500 font-bold">✕</button>
                  </div>
                </div>
              ))}
              {budget.rows.length>visibleEntries&&<button type="button" className="w-full rounded-lg border border-line px-3 py-2 font-bold text-brand dark:text-mint" onClick={()=>setVisibleEntries(count=>count+20)}>{et('اعرض حركات أقدم')} ({budget.rows.length-visibleEntries})</button>}
            </div>
          )}
        </div>
      })()}
    </div>

    {/* Unified Household Monthly Budget Tracker */}
    <div className="rounded-2xl border border-brand/30 bg-mint-wash/40 p-3.5 text-xs dark:bg-night space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold text-nile dark:text-mint"><BookText size={14} className="me-1 inline-block align-[-2px]" aria-hidden="true"/> {et('ميزانية البيت والفواتير الشهرية الموحدة')}</span>
        <span className="rounded-full bg-brand px-3 py-0.5 text-xs font-extrabold text-white">
          {et('تقدير الشهر مع الفواتير: {total} ج.م',{total:Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend+smartExpenseTotal)})}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <span className="block text-slate-500">{et('كهرباء + مياه + غاز')}</span>
          <strong className="text-nile dark:text-white">{Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total))} {et('ج.م')}</strong>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <label className="block text-slate-500">{et('إنترنت (ج.م، اختياري)')}</label>
          <input type="text" inputMode="decimal" aria-label={et('إنترنت (ج.م)')} defaultValue={netBill||''} placeholder="0" onChange={e=>{const n=parseAmount(e.target.value);const v=Number.isFinite(n)&&n>0?n:0;setNetBill(v);try{localStorage.setItem('rfq_net_bill',String(v))}catch{}}} className="mt-0.5 w-full rounded bg-paper px-1.5 py-0.5 font-bold text-nile dark:bg-night dark:text-white"/>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <label className="block text-slate-500">{et('موبايل (ج.م، اختياري)')}</label>
          <input type="text" inputMode="decimal" aria-label={et('موبايل (ج.م)')} defaultValue={mobBill||''} placeholder="0" onChange={e=>{const n=parseAmount(e.target.value);const v=Number.isFinite(n)&&n>0?n:0;setMobBill(v);try{localStorage.setItem('rfq_mob_bill',String(v))}catch{}}} className="mt-0.5 w-full rounded bg-paper px-1.5 py-0.5 font-bold text-nile dark:bg-night dark:text-white"/>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2">
          <span className="block text-slate-500">{et('مصاريف المشاوير المسجلة')}</span>
          <strong className="text-brand">{transitSpend} {et('ج.م')}</strong>
        </div>
        <div className="rounded-xl bg-white p-2 dark:bg-night-2 col-span-2 sm:col-span-1">
          <span className="block text-slate-500">{et('المصاريف اليومية المسجلة')}</span>
          <strong className="text-brand">{smartExpenseTotal} {et('ج.م')}</strong>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button type="button" onClick={()=>{
          const monthLabel=new Date().toLocaleDateString(en?'en-GB':'ar-EG-u-nu-latn',{month:'long',year:'numeric'})
          const total=Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend+smartExpenseTotal)
          const next=[{id:'m_'+Date.now(),month:monthLabel,total,elec:elecRes.total,water:waterRes.total,gas:gasRes.total,transit:transitSpend,smartExpenses:smartExpenseTotal},...savedMonths.slice(0,5)]
          const dropped=savedMonths.slice(5)
          setSavedMonths(next)
          try{localStorage.setItem('rfq_household_budget_history',JSON.stringify(next))}catch{}
          if(dropped.length)import('../utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',dropped,'rfq_household_budget_history')).catch(()=>{})
        }} className="rounded-xl bg-nile px-3 py-1.5 text-xs font-bold text-white dark:bg-brand">{et('+ حفظ إجمالي هذا الشهر في السجل')}</button>
        <button type="button" onClick={async()=>{
          const total=Math.round(Number(elecRes.total)+Number(waterRes.total)+Number(gasRes.total)+Number(netBill||0)+Number(mobBill||0)+transitSpend+smartExpenseTotal)
          const billRows=total>0?[
              et('⚡ فاتورة الكهرباء ({kwh} ك.و.س): {total} ج.م',{kwh,total:elecRes.total}),
              et('💧 فاتورة المياه ({m3} م³): {total} ج.م',{m3,total:waterRes.total}),
              et('فاتورة الغاز الطبيعي ({gasM3} م³): {total} ج.م',{gasM3,total:gasRes.total}),
              et('🌐 إنترنت وموبايل: {total} ج.م',{total:Number(netBill||0)+Number(mobBill||0)}),
              et('🚇 مصاريف المشاوير المسجلة: {total} ج.م',{total:transitSpend}),
              et('🧾 المصاريف اليومية المسجلة: {total} ج.م',{total:smartExpenseTotal})
            ]:[et('لسه مسجلتش فواتير الشهر ده. سجّل قراءة العداد عشان البطاقة تطلع بأرقامك.')]
          const blob=await generateServiceSummaryCardPng({
            name:et('ملخص فواتير وميزانية البيت الشهرية'),
            badge:et('ميزانية البيت · رفيق'),
            subtitle:et('إجمالي الشهر التقديري: {total} ج.م',{total})+(monthlyLimit!=null?et(' · الحد الشهري: {limit} ج.م',{limit:monthlyLimit}):''),
            detailsTitle:et('تفاصيل المصروفات'),
            stepsTitle:et('المتبقي من الميزانية'),
            docs:billRows,
            steps:monthlyLimit!=null?[et('المتبقي من ميزانية الشهر ({limit} ج.م): {remaining} ج.م',{limit:monthlyLimit,remaining:Math.max(0,monthlyLimit-total)})]:[]
          })
          await shareOrDownloadPngBlob(blob,'rafeeq-monthly-budget.png',et('ملخص ميزانية وفواتير البيت — رفيق'))
        }} className="rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white shadow-sm"><Camera size={14} className="me-1 inline-block align-[-2px]" aria-hidden="true"/> {et('بطاقة الفواتير والميزانية (صورة)')}</button>
        {savedMonths.length>0&&<span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{et('آخر شهر محفوظ ({month}):',{month:savedMonths[0].month})} <strong>{savedMonths[0].total} {et('ج.م')}</strong></span>}
      </div>
    </div>

  </div>
}

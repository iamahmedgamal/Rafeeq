import { useEffect, useMemo, useRef, useState } from 'react'
import { trEn } from '../utils/i18nContent'
import { HEALTH_FEATURES } from '../utils/features.js'
import { Plus, Settings2, Trash2, Check, Wallet, Utensils, Bus, ShoppingBag, Home, Pill, Baby, PartyPopper, Package, Pencil, Share2, Loader2 } from 'lucide-react'
import BudgetPanel from './BudgetPanel'
import DateInput from './ui/DateInput'
import { haptic } from '../utils/haptics'
import { motion } from '../motion/motion.js'
import { useSubscription } from '../utils/pro'
import { openProLocked } from './ProUpsell'
import DataBackupCard from './DataBackupCard'
import { expensesToCsv } from '../utils/expensesCsv'
import { expensesReportHtml } from '../utils/expensesReport'
import { expensesShareCardSpec } from '../utils/expensesShare'
import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import { syncAllWidgets } from '../utils/widgets'
import {
  EXPENSE_CATS, catOf, cairoDateKey, fmtDay, fmtMoney, loadExpenses, loadStartDay, makeExpense,
  EXPENSES_CHANGED_EVENT, periodFor, saveExpenses, saveStartDay, summarize, updateExpense
} from '../utils/expensesStore'

const ICONS = { Utensils, Bus, ShoppingBag, Home, Pill, Baby, PartyPopper, Package }
const CatIcon = ({ id, size = 16, className = '' }) => {
  const Icon = ICONS[catOf(id).icon] || Package
  return <Icon size={size} className={className} aria-hidden="true" />
}
const SHOW_STEP = 25
const DAYS = Array.from({ length: 28 }, (_, i) => i + 1)

/** مصروفاتك: fast manual logging, local only. Separate from the bills calculator.
 *  focusAdd: open with the amount field focused (used by the widget "+" deep link). */
export default function Expenses({ focusAdd = false, lang = 'ar' }){
  const en = lang === 'en'
  const [rows,setRows]=useState(loadExpenses)
  const [startDay,setStartDay]=useState(loadStartDay)
  const [amount,setAmount]=useState('')
  const [category,setCategory]=useState('food')
  const [note,setNote]=useState('')
  const [date,setDate]=useState(()=>cairoDateKey())
  const [editingId,setEditingId]=useState('')
  const [error,setError]=useState('')
  const [saved,setSaved]=useState('')
  const [shareBusy,setShareBusy]=useState(false)
  const [shareErr,setShareErr]=useState('')
  const [settings,setSettings]=useState(false)
  const [confirmId,setConfirmId]=useState('')
  const {isPro}=useSubscription()
  const [shown,setShown]=useState(SHOW_STEP)
  const amountRef=useRef(null)
  const formRef=useRef(null)
  const submitRef=useRef(null)
  const totalRef=useRef(null)
  const todayKey=cairoDateKey()
  const period=useMemo(()=>periodFor(todayKey,startDay),[todayKey,startDay])
  const sum=useMemo(()=>summarize(rows,period,todayKey),[rows,period,todayKey])
  const lastDay=useMemo(()=>{
    if(!period)return ''
    const [y,m,d]=period.end.split('-').map(Number)
    const t=new Date(Date.UTC(y,m-1,d-1))
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,'0')}-${String(t.getUTCDate()).padStart(2,'0')}`
  },[period])

  useEffect(()=>{if(focusAdd)amountRef.current?.focus()},[focusAdd])
  useEffect(()=>{const sync=()=>setRows(loadExpenses());window.addEventListener(EXPENSES_CHANGED_EVENT,sync);return()=>window.removeEventListener(EXPENSES_CHANGED_EVENT,sync)},[])

  const persist=next=>{
    setRows(next)
    if(!saveExpenses(next))setError(trEn('مقدرتش أحفظ على الجهاز. تأكد إن فيه مساحة فاضية.', lang))
    syncAllWidgets().catch(()=>{})
  }

  const exportCsv=async()=>{
    try{
      const file=new File([expensesToCsv(rows)],'rafeeq-expenses-'+todayKey+'.csv',{type:'text/csv'})
      if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:trEn('مصروفاتي', lang)});return}
      const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)
    }catch(er){if(er?.name!=='AbortError')setError(trEn('مقدرتش أجهز الملف.', lang))}
  }

  const printReport=()=>{
    const w=window.open('','_blank');if(!w){setError(trEn('المتصفح منع فتح الصفحة. اسمح بالنوافذ المنبثقة وجرّب تاني.', lang));return}
    w.document.write(expensesReportHtml(rows,period));w.document.close()
  }

  const cancelEdit=()=>{setEditingId('');setAmount('');setNote('');setDate(todayKey);setCategory('food');setError('')}

  const startEdit=r=>{
    setEditingId(r.id)
    setSaved('')
    setAmount(String(r.amount))
    setCategory(catOf(r.category).id)
    setNote(r.note||'')
    setDate(r.date)
    setError('')
    setConfirmId('')
    formRef.current?.scrollIntoView({behavior:'smooth',block:'start'})
    setTimeout(()=>amountRef.current?.focus(),350)
  }

  const submit=e=>{
    e.preventDefault()
    if(!date||date>todayKey){setError(trEn('اكتب التاريخ بالشكل ده: يوم/شهر/سنة (مثال: 05/03/2026) ومش بعد النهارده.', lang));return}
    if(editingId){
      const r=updateExpense(rows,editingId,{amount,category,note,date})
      if(!r.ok){
        setError(r.error==='missing'?trEn('المصروف ده مش موجود. ممكن يكون اتمسح.', lang):r.error==='amount_too_large'?trEn('المبلغ كبير قوي. راجعه تاني.', lang):trEn('اكتب المبلغ بالأرقام (مثال: 150).', lang))
        if(r.error!=='missing')amountRef.current?.focus()
        return
      }
      setError('')
      persist(r.rows)
      cancelEdit()
      setSaved('edit');setTimeout(()=>setSaved(''),1600)
      haptic(10)
      motion.done(submitRef.current, { haptic:false })
      motion.roll(totalRef.current)
      return
    }
    const r=makeExpense({amount,category,note,date})
    if(!r.ok){
      setError(r.error==='amount_too_large'?trEn('المبلغ كبير قوي. راجعه تاني.', lang):trEn('اكتب المبلغ بالأرقام (مثال: 150).', lang))
      amountRef.current?.focus()
      return
    }
    setError('')
    persist([r.entry,...rows])
    setAmount('');setNote('')
    setSaved('add');setTimeout(()=>setSaved(''),1600)
    haptic(10)
    motion.done(submitRef.current, { haptic:false })
    motion.roll(totalRef.current)
    amountRef.current?.focus()
  }

  const shareSummary=async()=>{
    if(shareBusy)return
    const spec=expensesShareCardSpec({sum,period,lastDay})
    if(!spec)return
    setShareBusy(true);setShareErr('')
    try{
      const blob=await generateServiceSummaryCardPng(spec)
      if(!blob)throw new Error('empty')
      await shareOrDownloadPngBlob(blob,'rafeeq-expenses-'+todayKey+'.png',trEn('ملخص مصروفاتك من رفيق', lang))
    }catch{setShareErr(trEn('الكارت ما اتجهزش. جرّب تاني.', lang))}
    finally{setShareBusy(false)}
  }

  const remove=id=>{
    if(confirmId!==id){setConfirmId(id);setTimeout(()=>setConfirmId(c=>c===id?'':c),3000);return}
    setConfirmId('')
    const gone=rows.find(r=>r.id===id)
    persist(rows.filter(r=>r.id!==id))
    // The account has to learn about the delete too. Without a tombstone the entry stays on the
    // account, this device reads it as already uploaded, and the next phone that signs in restores an
    // expense that was deleted. Fire and forget: the delete on this phone already happened.
    if(gone)import('../utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',gone)).catch(()=>{})
  }

  const changeStartDay=v=>{
    const n=Number(v)
    setStartDay(n)
    saveStartDay(n)
    syncAllWidgets().catch(()=>{})
  }

  const maxCat=sum.cats[0]?.total||1
  const visible=sum.rows.slice(0,shown)
  let lastDate=''

  return <div className="space-y-4 break-words" dir="rtl">
    <section aria-label={trEn('ملخص الشهر', lang)} className="rounded-[20px] bg-nile p-4 text-white shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-semibold text-white/75">{trEn('صرفت الشهر ده', lang)}</p>
        <button type="button" onClick={()=>setSettings(s=>!s)} aria-expanded={settings} aria-label={trEn('إعدادات بداية الشهر', lang)} className="rf-tap -m-2 flex h-11 w-11 items-center justify-center rounded-full text-white/85"><Settings2 size={19}/></button>
      </div>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 leading-tight" data-testid="spent-total">
        <span ref={totalRef} className="text-[28px] font-extrabold rf-num min-[360px]:text-[32px]" dir="ltr">{fmtMoney(sum.spent)}</span>
        <span className="text-[14px] font-bold text-white/80">{trEn('ج.م', lang)}</span>
      </p>
      <p className="mt-2 text-xs leading-5 text-white/75">
        {period&&(en?`${fmtDay(period.start)} to ${fmtDay(lastDay)}`:`من ${fmtDay(period.start)} لحد ${fmtDay(lastDay)}`)}
        {sum.today>0&&(en?` · Today ${fmtMoney(sum.today)} EGP`:` · النهارده ${fmtMoney(sum.today)} ج.م`)}
      </p>
      {settings&&<div className="mt-3 rounded-2xl bg-black/20 p-3">
        <label className="flex items-center justify-between gap-3 text-[12px] font-semibold">
          <span>{trEn('الشهر عندي بيبدأ يوم', lang)}</span>
          <select value={startDay} onChange={e=>changeStartDay(e.target.value)} className="h-11 rounded-xl border border-white/20 bg-white/10 px-3 text-[14px] font-bold text-white">
            {DAYS.map(d=><option key={d} value={d} className="text-slate-900">{d}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs leading-5 text-white/70">{trEn('مثلاً لو مرتبك بينزل يوم 27، اختار 27. الأيام من 1 لـ 28 بس عشان تكون موجودة في كل شهر.', lang)}</p>
      </div>}
    </section>

    <form ref={formRef} onSubmit={submit} className="rounded-[20px] border border-line bg-white p-3.5 shadow-sm dark:border-night-line dark:bg-night-2" aria-label={editingId?trEn('تعديل مصروف', lang):trEn('تسجيل مصروف', lang)}>
      {editingId&&<p className="mb-2 text-[12px] font-bold text-brand dark:text-mint">{trEn('بتعدّل مصروف مسجّل', lang)}</p>}
      <label className="block">
        <span className="mb-1 block text-[12px] font-semibold text-slate-600 dark:text-slate-300">{trEn('صرفت كام؟', lang)}</span>
        <div className="rf-field flex items-center gap-2 rounded-2xl border border-line bg-paper px-3 dark:border-night-line dark:bg-night">
          {/* 9 Dec, Ahmed: an empty box used to show a bold «0» with a bold «ج.م» beside it, so it read as a
              recorded zero in an app where zero is a real amount. The hint is an example in a light weight, and
              the currency only appears once there is a number to put in front of it. */}
          <input ref={amountRef} value={amount} onChange={e=>{setAmount(e.target.value);setError('')}} inputMode="decimal" autoComplete="off" placeholder={trEn('مثال: 150', lang)} dir="ltr" aria-label={trEn('المبلغ بالجنيه', lang)} className="min-w-0 flex-1 bg-transparent py-2.5 text-right text-[20px] font-extrabold text-ink outline-none placeholder:font-normal placeholder:text-slate-300 dark:text-white dark:placeholder:text-slate-600 rf-num"/>
          {amount!==''&&<span className="shrink-0 text-[13px] font-medium text-slate-400">{trEn('ج.م', lang)}</span>}
        </div>
      </label>
      <label className="mt-3 block">
        <span className="mb-1 block text-[12px] font-semibold text-slate-600 dark:text-slate-300">{trEn('التاريخ', lang)}</span>
        <DateInput value={date} max={todayKey} onChange={e=>{setDate(e.target.value);setError('')}} aria-label={trEn('تاريخ المصروف', lang)} className="rf-field w-full rounded-2xl border border-line bg-paper px-3 py-2.5 text-right text-[14px] font-bold text-ink outline-none dark:border-night-line dark:bg-night dark:text-white rf-num"/>
      </label>
      <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={trEn('النوع', lang)}>
        {EXPENSE_CATS.map(c=><button type="button" key={c.id} role="radio" aria-checked={category===c.id} onClick={()=>setCategory(c.id)}
          className={'rf-tap flex min-h-[40px] min-w-0 items-center justify-center gap-1 rounded-full border px-2 text-[12px] font-bold '+(category===c.id?'border-brand bg-brand text-white':'border-line bg-paper text-slate-700 dark:border-night-line dark:bg-night dark:text-slate-200')}><CatIcon id={c.id} size={15}/>{c.label}</button>)}
      </div>
      <input value={note} onChange={e=>setNote(e.target.value)} maxLength={80} placeholder={trEn('ملحوظة (اختياري)', lang)} aria-label={trEn('ملحوظة', lang)} className="rf-field mt-3 w-full rounded-2xl border border-line bg-paper px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-slate-400 dark:border-night-line dark:bg-night dark:text-white"/>
      <p role="status" aria-live="polite" className="sr-only">{saved==='edit'?trEn('اتحفظ التعديل', lang):saved?trEn('اتسجّل المصروف', lang):''}</p>
      {error&&<p role="alert" className="mt-2 text-[12px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      <button ref={submitRef} type="submit" className="rf-tap mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-brand text-[14px] font-extrabold text-white">
        {saved?<><Check size={16}/> {saved==='edit'?trEn('اتحفظ التعديل', lang):trEn('اتسجّل', lang)}</>:editingId?<><Check size={16}/> {trEn('احفظ التعديل', lang)}</>:<><Plus size={16}/> {trEn('سجّل المصروف', lang)}</>}
      </button>
      {editingId&&<button type="button" onClick={cancelEdit} className="rf-tap mt-2 min-h-[44px] w-full rounded-2xl border border-line text-[13px] font-bold text-slate-600 dark:border-night-line dark:text-slate-300">{trEn('إلغاء التعديل', lang)}</button>}
    </form>

    {sum.cats.length>0&&<section aria-label={trEn('حسب النوع', lang)} className="rounded-[20px] border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2">
      <h3 className="mb-2 text-[13px] font-extrabold text-nile dark:text-white">{trEn('راحت فين؟', lang)}</h3>
      <ul className="space-y-2.5">
        {sum.cats.map(c=>{const cat=catOf(c.id);return <li key={c.id}>
          <div className="flex items-baseline justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"><CatIcon id={c.id} size={14} className="shrink-0 text-brand"/><span className="truncate">{trEn(cat.label, lang)}</span></span>
            <span className="shrink-0 whitespace-nowrap font-bold text-ink rf-num dark:text-white">{fmtMoney(c.total)} {trEn('ج.م', lang)}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mint-wash dark:bg-night"><div className="h-full rounded-full bg-brand" style={{width:`${Math.max(4,Math.round(c.total/maxCat*100))}%`}}/></div>
        </li>})}
      </ul>
    </section>}

    <section aria-label={trEn('آخر المصروفات', lang)} className="overflow-hidden rounded-[20px] border border-line bg-white dark:border-night-line dark:bg-night-2">
      <h3 className="px-3.5 pt-3 text-[13px] font-extrabold text-nile dark:text-white">{trEn('آخر المصروفات', lang)}</h3>
      {visible.length===0
        ?<div className="flex flex-col items-center px-4 py-7 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint-wash text-brand dark:bg-night"><Wallet size={22}/></span>
          <p className="mt-3 text-[13px] font-bold text-ink dark:text-white">{trEn('لسه مفيش مصروفات في الشهر ده', lang)}</p>
          <p className="mt-1 text-[12px] leading-6 text-slate-500 dark:text-slate-400">{trEn('اكتب المبلغ فوق واختار النوع، وخلّصها في ثواني.', lang)}</p>
        </div>
        :<ul className="mt-1 divide-y divide-line dark:divide-night-line">
          {visible.map(r=>{
            const head=r.date!==lastDate;lastDate=r.date
            const cat=catOf(r.category)
            const asking=confirmId===r.id
            return <li key={r.id}>
              {head&&<p className="bg-paper px-3.5 py-1 text-xs font-bold text-slate-500 dark:bg-night dark:text-slate-400">{r.date===todayKey?trEn('النهارده', lang):fmtDay(r.date)}</p>}
              <div className="flex items-center gap-2.5 py-1 ps-3.5 pe-1.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint-wash text-brand dark:bg-night"><CatIcon id={r.category} size={17}/></span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 break-words text-[13px] font-semibold leading-5 text-ink dark:text-white">{r.note||cat.label}</p>
                  {r.note&&<p className="truncate text-xs text-slate-500 dark:text-slate-400">{trEn(cat.label, lang)}</p>}
                </div>
                <p className="shrink-0 whitespace-nowrap text-[13px] font-extrabold text-ink rf-num dark:text-white">{fmtMoney(r.amount)} <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('ج.م', lang)}</span></p>
                <button type="button" onClick={()=>startEdit(r)} aria-label={trEn('عدّل المصروف', lang)}
                  className="rf-tap flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400">
                  <Pencil size={16}/>
                </button>
                <button type="button" onClick={()=>remove(r.id)} aria-label={asking?trEn('اضغط تاني للحذف', lang):trEn('حذف المصروف', lang)}
                  className={'rf-tap flex h-11 shrink-0 items-center justify-center rounded-full text-[12px] font-bold '+(asking?'min-w-[64px] bg-red-600 px-3 text-white':'w-11 text-slate-400')}>
                  {asking?trEn('احذف؟', lang):<Trash2 size={17}/>}
                </button>
              </div>
            </li>})}
        </ul>}
      {sum.rows.length>shown&&<button type="button" onClick={()=>setShown(n=>n+SHOW_STEP)} className="rf-tap min-h-[44px] w-full border-t border-line text-[12px] font-bold text-brand dark:border-night-line">{trEn('عرض أكتر', lang)}</button>}
    </section>

    {sum.count>0&&<div>
      <button type="button" onClick={shareSummary} disabled={shareBusy} aria-busy={shareBusy} className="rf-tap flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-brand text-[14px] font-extrabold text-white">
        {shareBusy?<Loader2 size={16} className="animate-spin" aria-hidden="true"/>:<Share2 size={16} aria-hidden="true"/>} {shareBusy?trEn('جاري تجهيز الكارت…', lang):trEn('شارك ملخص الشهر ككارت', lang)}
      </button>
      {shareErr&&<p role="alert" className="mt-1 text-center text-[12px] font-semibold text-red-600 dark:text-red-400">{shareErr}</p>}
    </div>}

    <BudgetPanel lang="ar"/>
    {rows.length>0&&<button type="button" data-pro-locked="expenses-csv" aria-disabled={!isPro} onClick={()=>{if(!isPro){openProLocked('تصدير المصروفات');return}exportCsv()}} className={'rf-tap min-h-[44px] w-full rounded-2xl bg-white text-[13px] font-bold shadow-sm dark:bg-night-2 '+(isPro?'text-brand':'text-slate-500 dark:text-slate-400')}>{trEn('تصدير المصروفات كملف CSV', lang)+(HEALTH_FEATURES?' (برو)':'')}{!isPro&&' · للبرو'}</button>}
    {rows.length>0&&<button type="button" data-pro-locked="expenses-pdf" aria-disabled={!isPro} onClick={()=>{if(!isPro){openProLocked('تقرير المصروفات الشهري');return}printReport()}} className={'rf-tap min-h-[44px] w-full rounded-2xl bg-white text-[13px] font-bold shadow-sm dark:bg-night-2 '+(isPro?'text-brand':'text-slate-500 dark:text-slate-400')}>{trEn('تقرير المصروفات الشهري PDF', lang)+(HEALTH_FEATURES?' (برو)':'')}{!isPro&&' · للبرو'}</button>}
    {isPro&&<DataBackupCard/>}
    {!isPro&&rows.length>0&&<p className="px-1 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">{HEALTH_FEATURES?trEn('تصدير CSV وتقرير PDF شهري متاحين في رفيق برو.', lang):trEn('تصدير CSV وتقرير PDF شهري متاحين للمشتركين.', lang)}</p>}
    <p className="px-1 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('المصروفات محفوظة على موبايلك بس. مفيش حاجة بتترفع على النت.', lang)}</p>
  </div>
}


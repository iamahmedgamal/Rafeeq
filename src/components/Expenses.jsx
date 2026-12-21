import { useEffect, useMemo, useRef, useState } from 'react'
import { et } from '../utils/expensesI18n.js'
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
  EXPENSES_CHANGED_EVENT, periodFor, saveExpenses, saveStartDay, summarize, updateExpense, deleteExpense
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

  // Returns whether the write landed. The screen used to print «✓ اتحفظ» whether or not it did, because the caller could
  // not see the answer: a full device showed a saved row that was gone on the next open.
  const persist=next=>{
    setRows(next)
    const saved=saveExpenses(next)
    if(!saved)setError(et('مقدرتش أحفظ على الجهاز. تأكد إن فيه مساحة فاضية.'))
    syncAllWidgets().catch(()=>{})
    return saved
  }

  const exportCsv=async()=>{
    try{
      const file=new File([expensesToCsv(rows)],'rafeeq-expenses-'+todayKey+'.csv',{type:'text/csv'})
      if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:et('مصروفاتي')});return}
      const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)
    }catch(er){if(er?.name!=='AbortError')setError(et('مقدرتش أجهز الملف.'))}
  }

  const printReport=()=>{
    const w=window.open('','_blank');if(!w){setError(et('المتصفح منع فتح الصفحة. اسمح بالنوافذ المنبثقة وجرّب تاني.'));return}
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
    if(!date||date>todayKey){setError(et('اكتب التاريخ بالشكل ده: يوم/شهر/سنة (مثال: 05/03/2026) ومش بعد النهارده.'));return}
    if(editingId){
      const r=updateExpense(rows,editingId,{amount,category,note,date})
      if(!r.ok){
        setError(r.error==='missing'?et('المصروف ده مش موجود. ممكن يكون اتمسح.'):r.error==='amount_too_large'?et('المبلغ كبير قوي. راجعه تاني.'):et('اكتب المبلغ بالأرقام (مثال: 150).'))
        if(r.error!=='missing')amountRef.current?.focus()
        return
      }
      setError('')
      cancelEdit()
      // A save that did not land keeps the error the write set, and the screen does not claim it was saved.
      if(!persist(r.rows))return
      setSaved('edit');setTimeout(()=>setSaved(''),1600)
      haptic(10)
      motion.done(submitRef.current, { haptic:false })
      motion.roll(totalRef.current)
      return
    }
    const r=makeExpense({amount,category,note,date})
    if(!r.ok){
      setError(r.error==='amount_too_large'?et('المبلغ كبير قوي. راجعه تاني.'):et('اكتب المبلغ بالأرقام (مثال: 150).'))
      amountRef.current?.focus()
      return
    }
    setError('')
    const landed=persist([r.entry,...rows])
    setAmount('');setNote('')
    if(!landed){amountRef.current?.focus();return}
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
      await shareOrDownloadPngBlob(blob,'rafeeq-expenses-'+todayKey+'.png',et('ملخص مصروفاتك من رفيق'))
    }catch{setShareErr(et('الكارت ما اتجهزش. جرّب تاني.'))}
    finally{setShareBusy(false)}
  }

  const remove=id=>{
    if(confirmId!==id){setConfirmId(id);setTimeout(()=>setConfirmId(c=>c===id?'':c),3000);return}
    setConfirmId('')
    const gone=rows.find(r=>r.id===id)
    persist(deleteExpense(rows,id))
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

  return <div className="space-y-4 break-words" dir={lang==='en'?'ltr':'rtl'}>
    <section aria-label={et('ملخص الشهر')} className="rounded-[20px] bg-nile p-4 text-white shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-semibold text-white/75">{et('صرفت الشهر ده')}</p>
        <button type="button" onClick={()=>setSettings(s=>!s)} aria-expanded={settings} aria-label={et('إعدادات بداية الشهر')} className="rf-tap flex h-11 w-11 items-center justify-center rounded-full text-white/85"><Settings2 size={19}/></button>
      </div>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 leading-tight" data-testid="spent-total">
        <span ref={totalRef} className="text-[28px] font-extrabold rf-num min-[360px]:text-[32px]" dir="ltr">{fmtMoney(sum.spent)}</span>
        <span className="text-[14px] font-bold text-white/80">{et('ج.م')}</span>
      </p>
      <p className="mt-2 text-xs leading-5 text-white/75">
        {period&&et('من {start} لحد {end}',{start:fmtDay(period.start),end:fmtDay(lastDay)})}
        {sum.today>0&&et(' · النهارده {amount} ج.م',{amount:fmtMoney(sum.today)})}
      </p>
      {settings&&<div className="mt-3 rounded-2xl bg-black/20 p-3">
        <label className="flex items-center justify-between gap-3 text-[12px] font-semibold">
          <span>{et('الشهر عندي بيبدأ يوم')}</span>
          <select value={startDay} onChange={e=>changeStartDay(e.target.value)} className="h-11 rounded-xl border border-white/20 bg-white/10 px-3 text-[14px] font-bold text-white">
            {DAYS.map(d=><option key={d} value={d} className="text-slate-900">{d}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs leading-5 text-white/70">{et('مثلاً لو مرتبك بينزل يوم 27، اختار 27. الأيام من 1 لـ 28 بس عشان تكون موجودة في كل شهر.')}</p>
      </div>}
    </section>

    <form ref={formRef} onSubmit={submit} className="rounded-[20px] border border-line bg-white p-3.5 shadow-sm dark:border-night-line dark:bg-night-2" aria-label={editingId?et('تعديل مصروف'):et('تسجيل مصروف')}>
      {editingId&&<p className="mb-2 text-[12px] font-bold text-brand dark:text-mint">{et('بتعدّل مصروف مسجّل')}</p>}
      <label className="block">
        <span className="mb-1 block text-[12px] font-semibold text-slate-600 dark:text-slate-300">{et('صرفت كام؟')}</span>
        <div className="rf-field flex items-center gap-2 rounded-2xl border border-line bg-paper px-3 dark:border-night-line dark:bg-night">
          {/* 9 Dec, Ahmed: an empty box used to show a bold «0» with a bold «ج.م» beside it, so it read as a
              recorded zero in an app where zero is a real amount. The hint is an example in a light weight, and
              the currency only appears once there is a number to put in front of it. */}
          <input ref={amountRef} value={amount} onChange={e=>{setAmount(e.target.value);setError('')}} inputMode="decimal" autoComplete="off" placeholder={et('مثال: 150')} dir="ltr" aria-label={et('المبلغ بالجنيه')} className="min-w-0 flex-1 bg-transparent py-2.5 text-right text-[20px] font-extrabold text-ink outline-none placeholder:font-normal placeholder:text-slate-300 dark:text-white dark:placeholder:text-slate-600 rf-num"/>
          {amount!==''&&<span className="shrink-0 text-[13px] font-medium text-slate-400">{et('ج.م')}</span>}
        </div>
      </label>
      <label className="mt-3 block">
        <span className="mb-1 block text-[12px] font-semibold text-slate-600 dark:text-slate-300">{et('التاريخ')}</span>
        <DateInput value={date} max={todayKey} onChange={e=>{setDate(e.target.value);setError('')}} aria-label={et('تاريخ المصروف')} className="rf-field w-full rounded-2xl border border-line bg-paper px-3 py-2.5 text-right text-[14px] font-bold text-ink outline-none dark:border-night-line dark:bg-night dark:text-white rf-num"/>
      </label>
      <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={et('النوع')}>
        {EXPENSE_CATS.map(c=><button type="button" key={c.id} role="radio" aria-checked={category===c.id} onClick={()=>setCategory(c.id)}
          className={'rf-tap flex min-h-[40px] min-w-0 items-center justify-center gap-1 rounded-full border px-2 text-[12px] font-bold '+(category===c.id?'border-brand bg-brand text-white':'border-line bg-paper text-slate-700 dark:border-night-line dark:bg-night dark:text-slate-200')}><CatIcon id={c.id} size={15}/>{et(c.label)}</button>)}
      </div>
      <input value={note} onChange={e=>setNote(e.target.value)} maxLength={80} placeholder={et('ملحوظة (اختياري)')} aria-label={et('ملحوظة')} className="rf-field mt-3 w-full rounded-2xl border border-line bg-paper px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-slate-400 dark:border-night-line dark:bg-night dark:text-white"/>
      <p role="status" aria-live="polite" className="sr-only">{saved==='edit'?et('اتحفظ التعديل'):saved?et('اتسجّل المصروف'):''}</p>
      {error&&<p role="alert" className="mt-2 text-[12px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      <button ref={submitRef} type="submit" className="rf-tap mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-brand text-[14px] font-extrabold text-white">
        {saved?<><Check size={16}/> {saved==='edit'?et('اتحفظ التعديل'):et('اتسجّل')}</>:editingId?<><Check size={16}/> {et('احفظ التعديل')}</>:<><Plus size={16}/> {et('سجّل المصروف')}</>}
      </button>
      {editingId&&<button type="button" onClick={cancelEdit} className="rf-tap mt-2 min-h-[44px] w-full rounded-2xl border border-line text-[13px] font-bold text-slate-600 dark:border-night-line dark:text-slate-300">{et('إلغاء التعديل')}</button>}
    </form>

    {sum.cats.length>0&&<section aria-label={et('حسب النوع')} className="rounded-[20px] border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2">
      <h3 className="mb-2 text-[13px] font-extrabold text-nile dark:text-white">{et('راحت فين؟')}</h3>
      <ul className="space-y-2.5">
        {sum.cats.map(c=>{const cat=catOf(c.id);return <li key={c.id}>
          <div className="flex items-baseline justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"><CatIcon id={c.id} size={14} className="shrink-0 text-brand"/><span className="truncate">{et(cat.label)}</span></span>
            <span className="shrink-0 whitespace-nowrap font-bold text-ink rf-num dark:text-white">{fmtMoney(c.total)} {et('ج.م')}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mint-wash dark:bg-night"><div className="h-full rounded-full bg-brand" style={{width:`${Math.max(4,Math.round(c.total/maxCat*100))}%`}}/></div>
        </li>})}
      </ul>
    </section>}

    <section aria-label={et('آخر المصروفات')} className="overflow-hidden rounded-[20px] border border-line bg-white dark:border-night-line dark:bg-night-2">
      <h3 className="px-3.5 pt-3 text-[13px] font-extrabold text-nile dark:text-white">{et('آخر المصروفات')}</h3>
      {visible.length===0
        ?<div className="flex flex-col items-center px-4 py-7 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint-wash text-brand dark:bg-night"><Wallet size={22}/></span>
          <p className="mt-3 text-[13px] font-bold text-ink dark:text-white">{et('لسه مفيش مصروفات في الشهر ده')}</p>
          <p className="mt-1 text-[12px] leading-6 text-slate-500 dark:text-slate-400">{et('اكتب المبلغ فوق واختار النوع، وخلّصها في ثواني.')}</p>
        </div>
        :<ul className="mt-1 divide-y divide-line dark:divide-night-line">
          {visible.map(r=>{
            const head=r.date!==lastDate;lastDate=r.date
            const cat=catOf(r.category)
            const asking=confirmId===r.id
            return <li key={r.id}>
              {head&&<p className="bg-paper px-3.5 py-1 text-xs font-bold text-slate-500 dark:bg-night dark:text-slate-400">{r.date===todayKey?et('النهارده'):fmtDay(r.date)}</p>}
              <div className="flex items-center gap-2.5 py-1 ps-3.5 pe-1.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint-wash text-brand dark:bg-night"><CatIcon id={r.category} size={17}/></span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 break-words text-[13px] font-semibold leading-5 text-ink dark:text-white">{r.note||et(cat.label)}</p>
                  {r.note&&<p className="truncate text-xs text-slate-500 dark:text-slate-400">{et(cat.label)}</p>}
                </div>
                <p className="shrink-0 whitespace-nowrap text-[13px] font-extrabold text-ink rf-num dark:text-white">{fmtMoney(r.amount)} <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{et('ج.م')}</span></p>
                <button type="button" onClick={()=>startEdit(r)} aria-label={et('عدّل المصروف')}
                  className="rf-tap flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400">
                  <Pencil size={16}/>
                </button>
                <button type="button" onClick={()=>remove(r.id)} aria-label={asking?et('اضغط تاني للحذف'):et('حذف المصروف')}
                  className={'rf-tap flex h-11 shrink-0 items-center justify-center rounded-full text-[12px] font-bold '+(asking?'min-w-[64px] bg-red-600 px-3 text-white':'w-11 text-slate-400')}>
                  {asking?et('احذف؟'):<Trash2 size={17}/>}
                </button>
              </div>
            </li>})}
        </ul>}
      {sum.rows.length>shown&&<button type="button" onClick={()=>setShown(n=>n+SHOW_STEP)} className="rf-tap min-h-[44px] w-full border-t border-line text-[12px] font-bold text-brand dark:border-night-line">{et('عرض أكتر')}</button>}
    </section>

    {sum.count>0&&<div>
      <button type="button" onClick={shareSummary} disabled={shareBusy} aria-busy={shareBusy} className="rf-tap flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-brand text-[14px] font-extrabold text-white">
        {shareBusy?<Loader2 size={16} className="animate-spin" aria-hidden="true"/>:<Share2 size={16} aria-hidden="true"/>} {shareBusy?et('جاري تجهيز الكارت…'):et('شارك ملخص الشهر ككارت')}
      </button>
      {shareErr&&<p role="alert" className="mt-1 text-center text-[12px] font-semibold text-red-600 dark:text-red-400">{shareErr}</p>}
    </div>}

    <BudgetPanel lang={lang}/>
    {rows.length>0&&<button type="button" data-pro-locked="expenses-csv" aria-disabled={!isPro} onClick={()=>{if(!isPro){openProLocked(et('تصدير المصروفات'));return}exportCsv()}} className={'rf-tap min-h-[44px] w-full rounded-2xl bg-white text-[13px] font-bold shadow-sm dark:bg-night-2 '+(isPro?'text-brand':'text-slate-500 dark:text-slate-400')}>{et('تصدير المصروفات كملف CSV')+' (Pro)'}</button>}
    {rows.length>0&&<button type="button" data-pro-locked="expenses-pdf" aria-disabled={!isPro} onClick={()=>{if(!isPro){openProLocked(et('تقرير المصروفات الشهري'));return}printReport()}} className={'rf-tap min-h-[44px] w-full rounded-2xl bg-white text-[13px] font-bold shadow-sm dark:bg-night-2 '+(isPro?'text-brand':'text-slate-500 dark:text-slate-400')}>{et('تقرير المصروفات الشهري PDF')+' (Pro)'}</button>}
    {isPro&&<DataBackupCard lang={lang}/>}
    {!isPro&&rows.length>0&&<p className="px-1 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">{et('تصدير CSV وتقرير PDF شهري متاحين للمشتركين.')}</p>}
  </div>
}
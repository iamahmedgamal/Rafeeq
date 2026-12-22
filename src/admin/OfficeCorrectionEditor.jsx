import {useState} from 'react'
import {collection,doc,getDoc,getDocsFromServer,limit,orderBy,query,runTransaction,serverTimestamp,where} from 'firebase/firestore'
import {db,auth} from '../firebase'
import {Button,Card,inputCls} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import DateInput from '../components/ui/DateInput.jsx'
import {adminDir,adminText} from './adminI18n'
import {failureText} from '../utils/failureText'
import {OFFICE_EDITABLE_FIELDS,officeCorrectionPatch,officeCorrectionProblem} from '../utils/officeCorrections'

// One office at a time, from the directory the app reads. The row is the document itself: an edit sets the fields and
// records where they came from, a delete marks the document and leaves it in place, because a hard delete would be
// re-created by the next catalog sync that still carries the row in the bundle. The sync skips both.
const FIELD_LABELS = {
  name: 'الاسم',
  address: 'العنوان',
  hours: 'المواعيد',
  phone: 'التليفون',
  note: 'ملاحظة',
}

export default function OfficeCorrectionEditor({canEdit,lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [q,setQ]=useState(''),[rows,setRows]=useState(null),[searching,setSearching]=useState(false),[searchError,setSearchError]=useState('')
  const [picked,setPicked]=useState(null),[form,setForm]=useState(null),[review,setReview]=useState(false),[busy,setBusy]=useState(false)
  const [error,setError]=useState(''),[message,setMessage]=useState('')

  const search=async()=>{
    const needle=q.trim()
    if(!needle||searching)return
    setSearching(true);setSearchError('');setMessage('');setRows(null);setPicked(null);setForm(null)
    try{
      if(/^office-\d+$/i.test(needle)){
        const snap=await getDoc(doc(db,'officesDirectory',needle))
        setRows(snap.exists()?[{id:snap.id,...snap.data()}]:[])
      }else{
        const snap=await getDocsFromServer(query(collection(db,'officesDirectory'),where('name','>=',needle),where('name','<=',needle+'\uf8ff'),orderBy('name'),limit(15)))
        setRows(snap.docs.map(d=>({id:d.id,...d.data()})))
      }
    }catch(e){setSearchError(failureText(e,lang,at('البحث ما نجحش. جرّب تاني.')));setRows([])}
    finally{setSearching(false)}
  }
  const pick=row=>{
    setPicked(row);setError('');setMessage('');setReview(false)
    const fields={}
    for(const field of OFFICE_EDITABLE_FIELDS) fields[field]=String(row[field]??'')
    setForm({fields,source:'',sourceDocumentDate:'',note:'',reason:'',deleted:false})
  }
  const draft=form&&picked?{targetId:picked.id,original:picked,...form}:null
  const problem=draft?officeCorrectionProblem(draft):{}
  const blocked=Object.keys(problem).length>0

  const save=async()=>{
    if(busy||!review||blocked||!draft)return
    setBusy(true);setError('');setMessage('')
    try{
      const actor=auth.currentUser?.email||''
      const patch=officeCorrectionPatch(draft,{by:actor,at:new Date().toISOString()})
      await runTransaction(db,async transaction=>{
        const ref=doc(db,'officesDirectory',draft.targetId)
        const snap=await transaction.get(ref)
        if(!snap.exists())throw new Error('missing')
        transaction.set(ref,{...patch,correction:{...patch.correction,at:serverTimestamp()}},{merge:true})
        transaction.set(doc(collection(db,'auditLog')),{
          action:draft.deleted?'office_directory_delete':'office_directory_edit',
          target:`officesDirectory/${draft.targetId}`,
          by:actor,
          ts:serverTimestamp(),
          fields:patch.correction.fields,
          source:patch.correction.source,
          sourceDocumentDate:patch.correction.sourceDocumentDate,
          reason:patch.correction.reason,
        })
      })
      setMessage(draft.deleted
        ? at('الصف اتشال من الدليل. المستند باقي معلَّم محذوف عشان المزامنة ما ترجّعهوش.')
        : at('التصحيح اتحفظ على المكتب، والتطبيق بيقراه من المجموعة على طول من غير بناء نسخة.'))
      setPicked(null);setForm(null);setReview(false)
      setRows(old=>(old||[]).map(row=>row.id===draft.targetId?{...row,...patch}:row))
    }catch(e){
      // The caught message is compared, never shown: a raw server string on a screen is untranslated text, so both
      // branches read from the dictionary or from failureText.
      const targetMissing = e?.message === 'missing'
      setError(targetMissing?at('المكتب مش موجود في المجموعة. زامن الدليل الأول.'):failureText(e,lang,at('الحفظ ما نجحش. المسودة موجودة.')))
    }finally{setBusy(false)}
  }

  const actionText=form?.deleted?at('احذف المكتب من الدليل'):at('احفظ التصحيح')
  return <Card title={at('تصحيح مكتب في الدليل')} subtitle={at('تعديل صف واحد أو شيله من الدليل، بمصدر وتاريخ. التعديل بيوصل للتطبيق من غير بناء نسخة، والمزامنة ما بتلمسش اللي اتعدّل من هنا.')}>
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid min-w-0 flex-1 gap-1 text-sm font-bold">{at('ابحث باسم المكتب أو بمعرّفه')}
        <input className={inputCls} type="search" value={q} disabled={!canEdit||searching} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')search()}} aria-label={at('ابحث في دليل المكاتب')}/>
      </label>
      <Button disabled={!canEdit||searching||!q.trim()} onClick={search}>{searching?at('بيبحث…'):at('ابحث')}</Button>
    </div>
    {searchError&&<p role="alert" className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-300">{searchError}</p>}
    {rows&&!rows.length&&<p role="status" className="mt-2 text-xs">{at('مفيش مكتب بالاسم أو المعرّف ده في المجموعة.')}</p>}
    {!!rows?.length&&<ul className="mt-3 space-y-2">{rows.map(row=><li key={row.id} className="rounded-xl border border-line p-2 text-xs dark:border-night-line">
      <button type="button" className="min-h-11 w-full text-start" onClick={()=>pick(row)}>
        <b className="block text-sm">{row.name||at('بدون اسم')}</b>
        <span className="block text-slate-500 dark:text-slate-400" dir="ltr">{row.id}</span>
        <span className="block">{row.address||at('بدون عنوان')}{row.phone?` · ${row.phone}`:''}</span>
        {row.deleted===true&&<span className="mt-1 inline-block rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800 dark:bg-rose-900/40 dark:text-rose-200">{at('محذوف من الدليل')}</span>}
        {row.correction&&row.deleted!==true&&<span className="mt-1 inline-block rounded-full bg-mint-wash px-2 py-0.5 font-bold dark:bg-night">{at('معدّل من الداشبورد')}</span>}
      </button>
    </li>)}</ul>}
    {form&&picked&&<div className="mt-4 space-y-2 rounded-2xl border border-line p-3 dark:border-night-line" dir={adminDir(lang)}>
      <p className="text-xs font-bold">{at('المكتب: {name} · {id}',{name:picked.name||'',id:picked.id})}</p>
      {OFFICE_EDITABLE_FIELDS.map(field=><label key={field} className="grid gap-1 text-sm">{at(FIELD_LABELS[field])}
        <input className={inputCls} value={form.fields[field]} disabled={form.deleted} onChange={e=>setForm(old=>({...old,fields:{...old.fields,[field]:e.target.value}}))}/>
      </label>)}
      <label className="grid gap-1 text-sm">{at('رابط المصدر')}<input className={inputCls} dir="ltr" value={form.source} onChange={e=>setForm(old=>({...old,source:e.target.value}))}/></label>
      {problem.source&&<p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{at(problem.source)}</p>}
      <label className="grid gap-1 text-sm">{at('تاريخ قراءة المصدر')}<DateInput value={form.sourceDocumentDate} onChange={e=>setForm(old=>({...old,sourceDocumentDate:e.target.value}))}/></label>
      {problem.sourceDocumentDate&&<p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{at(problem.sourceDocumentDate)}</p>}
      <label className="grid gap-1 text-sm">{at('ملاحظة التصحيح (اختياري)')}<input className={inputCls} value={form.note} onChange={e=>setForm(old=>({...old,note:e.target.value}))}/></label>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={form.deleted} onChange={e=>setForm(old=>({...old,deleted:e.target.checked}))}/>{at('شيل المكتب من الدليل')}</label>
      {form.deleted&&<><label className="grid gap-1 text-sm">{at('سبب الحذف')}<input className={inputCls} value={form.reason} onChange={e=>setForm(old=>({...old,reason:e.target.value}))}/></label>
        {problem.reason&&<p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{at(problem.reason)}</p>}
        <p className="text-xs">{at('الحذف مش بيتمسح من قاعدة البيانات: المستند بيفضل معلَّم محذوف، عشان المزامنة ما ترجّعهوش، وتقدر ترجّعه بتعديل.')}</p></>}
      {problem.fields&&!form.deleted&&<p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{at(problem.fields)}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!canEdit||busy||blocked} onClick={()=>setReview(true)}>{busy?at('بيتحفظ…'):actionText}</Button>
        <Button disabled={busy} onClick={()=>{setForm(null);setPicked(null)}}>{at('إلغاء')}</Button>
      </div>
      {message&&<p role="status" className="text-xs font-bold">{message}</p>}
      {error&&<p role="alert" className="text-xs font-bold text-rose-700 dark:text-rose-300">{error}</p>}
    </div>}
    <ConfirmModal lang={lang} dir={adminDir(lang)} open={review} danger={!!form?.deleted} title={at('مراجعة تعديل الدليل')} confirmText={actionText} cancelText={at('إلغاء')} confirmDisabled={busy||blocked} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy)setReview(false)}} onConfirm={save}
      message={draft?<span className="block space-y-1 break-words">
        <span className="block">{at('المكتب: {name} · {id}',{name:picked?.name||'',id:draft.targetId})}</span>
        {form.deleted?<span className="block">{at('هيتشال من الدليل. السبب: {reason}',{reason:form.reason})}</span>:OFFICE_EDITABLE_FIELDS.filter(field=>form.fields[field]!==String(picked?.[field]??'')).map(field=><span className="block" key={field}>{at('{field}: قبل {before} · بعد {after}',{field:at(FIELD_LABELS[field]),before:String(picked?.[field]??'')||at('فاضي'),after:form.fields[field]||at('فاضي')})}</span>)}
        <span className="block">{at('المصدر: {source} · تاريخ القراءة: {date}',{source:draft.source,date:draft.sourceDocumentDate})}</span>
      </span>:''}/>
  </Card>
}

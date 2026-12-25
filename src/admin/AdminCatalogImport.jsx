import {reviewFieldLabel} from './serviceReviewStatus'
import ConfirmModal from '../components/ui/ConfirmModal'
import { confirmAction } from './confirmAction'
import {catalogReviewSnapshot} from './catalogReview'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import {validCatalogPreview,validCatalogHistory} from './catalogImportState'
import { useEffect, useRef, useState } from 'react'
import { collection,getDocsFromServer,limit,orderBy,query,startAfter,where } from 'firebase/firestore'
import { db } from '../firebase'
import { CATALOG_TYPES,parseImport } from '../utils/catalogImport'
import { csvCell } from '../utils/csvCell'
import { adminApi } from './api'
import { Button,Card,inputCls,PageHeader } from './ui'
import OfficeCatalogSync from './OfficeCatalogSync'
import OfficeCorrectionEditor from './OfficeCorrectionEditor'
import { arDate, arDateTime } from '../utils/dateFormat.js'
import { failureText } from '../utils/failureText'
import {adminText,adminDir,adminErrorText} from './adminI18n'
const download=(name,content,type)=>{
  const url=URL.createObjectURL(new Blob([content],{type}))
  const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export default function AdminCatalogImport({services,settings,initialKind='schools',allowedKinds,lang='ar'}){
  const at=(s,v)=>adminText(lang,s,v)
  const catalogFieldLabel=key=>({name:at('الاسم'),source:at('المصدر'),verifiedAt:at('تاريخ الدليل المدخل'),no:at('الرقم الكامل'),route:at('المسار'),brand:at('العلامة'),parent:at('الشركة الأم'),classification:at('التصنيف'),alternatives:at('البدائل'),campaignSource:at('مصدر التصنيف'),reason:at('السبب'),gov:at('المحافظة'),address:at('العنوان'),fees:at('الرسوم'),steps:at('الخطوات'),docs:at('المستندات'),stops:at('المحطات'),stopTimes:at('أوقات المحطات'),sourceDocumentDate:at('تاريخ الوثيقة'),targetNo:at('الخط المستهدف'),phone:at('الهاتف'),type:at('النوع'),q:at('السؤال'),a:at('الإجابة'),lat:at('خط العرض'),lng:at('خط الطول'),nameEn:at('الاسم بالإنجليزي'),gtin:at('الباركود'),origin:at('بلد المنشأ'),manufacture:at('بلد التصنيع'),ownership:at('الملكية'),category:at('القسم'),campaign:at('الحملة'),aliases:at('أسماء البحث'),imageUrl:at('رابط الصورة'),listed:at('ظاهر في الدليل'),searchKeys:at('مفاتيح البحث'),browseKeys:at('مفاتيح التصفح'),company:at('الشركة'),from:at('مدينة البداية'),to:at('مدينة الوصول'),schedule:at('الموعد المذكور'),duration:at('المدة'),url:at('الرابط'),online:at('خدمة أونلاين'),link:at('رابط الخدمة'),note:at('ملاحظة'),area:at('المنطقة'),age:at('السن'),trainClass:at('درجة القطار'),line:at('الخط'),hub:at('المحطة المركزية'),dep:at('المغادرة'),arr:at('الوصول'),fare:at('الأجرة المذكورة'),price:at('السعر المذكور'),scheduleSource:at('مصدر مواعيد القطار'),scheduleVerifiedAt:at('تاريخ دليل المواعيد')})[key]||key
  const safetyFieldLabels={q:at('السؤال'),a:at('الإجابة'),age:at('الفئة العمرية'),priceVerifiedAt:at('مراجعة سعر القطار الحالية'),currentOperationConfirmed:at('التشغيل الحالي مؤكد'),dep:at('القيام الاسترشادي'),arr:at('الوصول الاسترشادي'),trainClass:at('درجة القطار'),line:at('الخط'),stops:at('المحطات'),stopTimes:at('أوقات المحطات'),route:at('المسار'),company:at('الشركة'),from:at('مدينة المغادرة'),to:at('مدينة الوصول'),schedule:at('الموعد المذكور'),duration:at('المدة'),fareVerifiedAt:at('مراجعة السعر الحالية'),scheduleVerifiedAt:at('مراجعة المواعيد الحالية'),schoolEdit:at('سجل إدخال المدرسة'),fieldSources:at('مصادر الحقول'),coordinatesVerified:at('الإحداثيات مؤكدة'),sourceUrl:at('رابط المصدر'),sourceDate:at('تاريخ قراءة المصدر'),checkedAt:at('تاريخ المراجعة'),checkedFields:at('الحقول المراجعة بعد الإدخال'),unresolvedFields:at('حقول تحتاج تحقق'),contentEdit:at('سجل الإدخال اليدوي'),documentKeys:at('هويات بنود الأوراق'),recordedAt:at('وقت الإدخال'),verification:at('حالة التحقق'),fields:at('الحقول المعدلة'),label:at('البند'),state:at('الحالة'),current:at('مؤرّخ حسب الدليل القديم'),unconfirmed:at('إدخال يدوي غير مؤكد'),docs:at('الأوراق'),fees:at('الرسوم'),'current-tariff':at('التعريفة الحالية')}
  const displayValue=value=>value===undefined?at('غير مسجل'):value===null?at('لا يوجد'):typeof value==='boolean'?(value?at('نعم'):at('لا')):Array.isArray(value)?(value.length?value.map(displayValue).join(at('؛ ')):at('قائمة فاضية')):typeof value==='object'?Object.entries(value).map(([key,item])=>(safetyFieldLabels[key]||catalogFieldLabel(key))+': '+displayValue(item)).join(at('، ')):at(safetyFieldLabels[String(value)]||reviewFieldLabel(String(value)))
  const displayFieldValue=(key,value)=>key==='classification'&&value!==undefined?({unknown:at('غير معروف'),listed:at('مدرج في قائمة المقاطعة'),reviewed:at('مُراجع، حسب الدليل المسجل')})[value]||displayValue(value):displayValue(value)
  const states={new:at('جديد'),changed:at('معدّل'),same:at('مطابق'),duplicate:at('مكرر'),invalid:at('غير صالح'),older:at('مصدر أقدم')}
  const [kind,setKind]=useState(initialKind)
  const [drafts,setDrafts]=useState([])
  const [pasted,setPasted]=useState('')
  const [history,setHistory]=useState([])
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  const lock=useRef(false),readEpoch=useRef(0),mounted=useRef(true)
  const [historyState,setHistoryState]=useState('idle'),[more,setMore]=useState(false),[cursor,setCursor]=useState(null)
  useAdminDraftProtection(drafts.length>0||!!pasted.trim()||!!review,busy)
  // Async and returning a real boolean: the dashboard's own dialog replaces window.confirm, whose buttons come from
  // the browser's language. Every caller awaits it (25 Dec 2026).
  const abandon=async()=>{if(!drafts.length&&!pasted.trim())return true;return await confirmAction({message: at('عندك معاينة أو اختيار صفوف لسه ما اتنشرش. تسيبه وتكمل؟')})}
  const types=Object.entries(CATALOG_TYPES).filter(([key])=>(!allowedKinds||allowedKinds.includes(key))&&(key!=='services'||services))
  const load=async(append=false)=>{
    const ticket=++readEpoch.current
    setHistoryState('loading')
    try{
      const snapshot=await getDocsFromServer(query(collection(db,'catalogImports'),where('kind','==',kind),orderBy('at','desc'),...(append&&cursor?[startAfter(cursor)]:[]),limit(21)))
      const page=snapshot.docs.slice(0,20),rows=page.map(row=>({...row.data(),id:row.id}))
      if(!rows.every(row=>validCatalogHistory(row,kind)))throw Error('Malformed history')
      if(!mounted.current||ticket!==readEpoch.current)return
      setHistory(old=>append?[...old,...rows.filter(row=>!old.some(item=>item.id===row.id))]:rows);setCursor(page.at(-1)||null);setMore(snapshot.docs.length>20);setHistoryState('ready')
    }catch{if(mounted.current&&ticket===readEpoch.current)setHistoryState('error')}
  }
  useEffect(()=>{mounted.current=true;setHistory([]);setCursor(null);setMore(false);load();return()=>{mounted.current=false;readEpoch.current++}},[kind]) // eslint-disable-line react-hooks/exhaustive-deps
  const preview=async file=>{
    if(!file||lock.current||!(await abandon()))return
    lock.current=true;setBusy(true);setDrafts([]);setMessage('')
    let parsed=0,previewed=0
    try{
      if(file.size>1024*1024)throw new Error(at('قسّم الملف لملفات أصغر من 1 ميجابايت.'))
      const rows=parseImport(await file.text(),file.name.toLowerCase().endsWith('.csv')?'csv':'json')
      if(!rows.length||rows.length>250)throw new Error(at('الملف يقبل من 1 لحد 250 صف.'))
      parsed=rows.length
      const groups=[]
      const seen=new Set()
      for(let offset=0;offset<rows.length;offset+=25){
        const result=await adminApi('/api/account',{action:'catalog_preview',kind,rows:rows.slice(offset,offset+25)})
        if(!validCatalogPreview(result,kind))throw new Error(result.error||at('رد المعاينة غير متوافق. مفيش صف اتنشر. راجع سجل الدفعات قبل إعادة رفع نفس الملف.'))
        const records=result.rows.map(row=>{
          const duplicate=row.id&&seen.has(row.id)
          if(row.id)seen.add(row.id)
          return {...row,index:offset+row.index,status:duplicate?'duplicate':row.status}
        })
        groups.push({id:result.batchId,expectedReview:result.review,records,selected:records.filter(row=>['new','changed'].includes(row.status)).map(row=>row.id)})
        previewed=Math.min(rows.length,offset+25)
        setDrafts([...groups])
      }
      const totalRows=groups.reduce((sum,group)=>sum+group.records.length,0)
      const totalSelected=groups.reduce((sum,group)=>sum+group.selected.length,0)
      setMessage(at('المعاينة جاهزة: {rows} صف في {batches} دفعة، و{selected} منهم مختارين للنشر. راجع الفروق والمصدر قبل الاعتماد.',{rows:totalRows,batches:groups.length,selected:totalSelected}))
      await load()
    }catch(e){setMessage(previewed&&previewed<parsed?at('{msg} المعاينة وقفت عند {previewed} من {parsed} صف: اللي بعده ما اتعرضش ومتقدرش تعتمده من هنا.',{msg:failureText(e,lang),previewed,parsed}):adminErrorText(lang,e))}
    finally{lock.current=false;setBusy(false)}
  }
  const propose=(action,row,selected)=>{
    if(lock.current||busy)return
    const expectedReview=row.expectedReview||catalogReviewSnapshot(row)
    if(!expectedReview?.entries)return
    setReviewError('');setReview(structuredClone({action,id:row.id,kind,selected,expectedReview}))
  }
  const decide=async()=>{
    if(lock.current||!review||reviewError)return
    const approved=review
    lock.current=true;setBusy(true)
    try{
      const response=await adminApi('/api/account',{action:approved.action,kind:approved.kind,batchId:approved.id,selected:approved.selected,expectedReview:approved.expectedReview})
      const confirmed=response.ok===true&&Number.isSafeInteger(response.count)&&response.count>=0
      if(!confirmed){setReviewError(at('{error}نتيجة الحفظ مش مؤكدة من الشاشة. ألغِ القرار وحدّث سجل الدفعات قبل أي محاولة جديدة، ممكن القرار اتحفظ رغم انقطاع الرد.',{error:response.error?response.error+' ':''}));return}
      setReview(null);setMessage(at('تم حفظ قرار المراجعة.'))
      setDrafts(items=>items.filter(item=>item.id!==approved.id));await load()
    }catch{setReviewError(at('نتيجة الحفظ مش مؤكدة. ألغِ القرار وحدّث الدفعات قبل إعادة المحاولة.'))}
    finally{lock.current=false;setBusy(false)}
  }
  const historyRows=history.filter(row=>row.kind===kind)
  const errorRows=drafts.flatMap(item=>item.records.filter(row=>['older','invalid','duplicate'].includes(row.status)))
  const recover=async row=>{if(historyState!=='ready'||!validCatalogHistory(row,kind)||!(await abandon()))return;setDrafts(items=>[...items.filter(item=>item.id!==row.id),{id:row.id,expectedReview:catalogReviewSnapshot(row),records:row.entries,selected:row.entries.filter(entry=>['new','changed'].includes(entry.status)).map(entry=>entry.id)}])}
  return <div className="space-y-4" dir={adminDir(lang)}>
    <ConfirmModal lang={lang} dir={adminDir(lang)} open={!!review} danger={review?.action!=='catalog_publish'} title={at('مراجعة قرار دفعة الدليل')} confirmText={at('تأكيد قرار الدفعة')} cancelText={at('إلغاء')} confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onCancel={()=>{if(!busy){setReview(null);setReviewError('')}}} onConfirm={decide} message={<span className="block max-h-[52dvh] space-y-3 overflow-y-auto break-words [overflow-wrap:anywhere]">
      <span className="block">{at('النوع: {type}. القرار: {decision}',{type:at(CATALOG_TYPES[review?.kind]?.label||''),decision:({catalog_publish:at('نشر الصفوف المختارة'),catalog_reject:at('رفض الدفعة'),catalog_rollback:at('التراجع عن الدفعة المنشورة')})[review?.action]||''})}</span><bdi className="block">{review?.id}</bdi>
      <span className="block">{review?.action==='catalog_publish'?at('النشر يغيّر بيانات ظاهرة للمستخدمين للصفوف المختارة فقط، ويغلق مراجعة باقي الدفعة.'):review?.action==='catalog_rollback'?at('التراجع يعيد الحقول السابقة أو يزيل السجل اللي اتعمل بالدفعة، بشرط عدم وجود تعديل أحدث.'):at('الرفض يغلق الدفعة بدون نشر بيانات.')}{at(' مش توثيق حي للمصدر أو الأسعار. أي تغيير في الدفعة بعد عرضها يوقف القرار. الإلغاء يحتفظ بالمسودة.')}</span>
      {review?.expectedReview.entries.filter(row=>review.action!=='catalog_publish'||review.selected.includes(row.id)).map(row=><span key={row.id} className="block space-y-2 rounded-xl border p-2"><b className="block">{row.value?.name||row.value?.no||row.value?.q||row.id}</b><bdi className="block">{row.id}</bdi><span className="block">{at('المصدر: {source}',{source:row.value?.source||row.value?.campaignSource||at('غير مسجل')})}</span><span className="block">{at('تاريخ الدليل المدخل: {date}',{date:row.value?.verifiedAt||at('غير مسجل')})}</span>{Object.keys(row.value||{}).filter(key=>!['searchKeys','browseKeys'].includes(key)).map(key=><span className="block border-t pt-1" key={key}><b>{safetyFieldLabels[key]||catalogFieldLabel(key)}</b><span className="block">{at('قبل: {value}',{value:displayFieldValue(key,review.action==='catalog_rollback'?row.value[key]:row.previous?.[key])})}</span><span className="block">{at('بعد: {value}',{value:displayFieldValue(key,review.action==='catalog_rollback'?row.previous?.[key]:row.value[key])})}</span></span>)}{['searchKeys','browseKeys'].some(key=>row.value?.[key])&&<details><summary>{at('حقول البحث التقنية المولدة')}</summary><span className="block whitespace-pre-wrap" dir="ltr">{JSON.stringify({searchKeys:row.value.searchKeys,browseKeys:row.value.browseKeys},null,2)}</span></details>}</span>)}
    </span>}/>
    <PageHeader title={at('إدارة الدليل')} subtitle={at('JSON وCSV. البيانات بتوصل لمسودة مراجعة، وبعدها تقدر تعتمد أو ترفض الصفوف.')}/>
    <OfficeCatalogSync canEdit={!!(services||settings)} lang={lang}/>
    <OfficeCorrectionEditor canEdit={!!(services||settings)} lang={lang}/>
    <Card title={at('ملف الاستيراد')}>
      <div className="flex flex-wrap gap-2">
        <select aria-label={at('نوع البيانات')} className={inputCls} value={kind} disabled={busy} onChange={async e=>{const nextKind=e.target.value;if(await abandon()){setKind(nextKind);setDrafts([]);setPasted('');setMessage('')}}}>
          {types.map(([key,value])=><option value={key} key={key}>{at(value.label)}</option>)}
        </select>
        <Button onClick={()=>download('rafeeq-'+kind+'.csv',['id','source','verifiedAt',...CATALOG_TYPES[kind].fields].join(',')+'\n','text/csv')}>{at('قالب CSV')}</Button>
        <Button onClick={()=>download('rafeeq-'+kind+'.json',JSON.stringify({schemaVersion:1,rows:[]},null,2),'application/json')}>{at('قالب JSON')}</Button>
        <label className="grid w-full min-w-0 max-w-full gap-1 text-sm font-bold">{at('معاينة ملف')}<input className="peer sr-only" type="file" accept=".json,.csv" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';preview(file)}}/><span className="inline-flex min-h-11 w-fit cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-disabled:cursor-not-allowed peer-disabled:opacity-70 peer-disabled:cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-nile transition-colors hover:bg-paper sm:min-h-9 sm:py-1.5 dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:hover:bg-night">{at('اختيار ملف JSON أو CSV')}</span></label>
        <label className="grid w-full gap-1 text-sm font-bold">{at('لصق JSON للمراجعة')}<textarea aria-label={at('JSON للمراجعة')} dir="ltr" className={inputCls} rows={5} value={pasted} disabled={busy} onChange={e=>setPasted(e.target.value)}/></label>
        <Button disabled={busy||!pasted.trim()} onClick={()=>preview(new File([pasted],'pasted.json',{type:'application/json'}))}>{at('معاينة JSON قبل النشر')}</Button>
        <p className="w-full text-xs leading-5">{at('نفس مسار الملف: اختار نوع البيانات، راجع كل صف والمصدر والفرق قبل النشر. مفيش تحديث فوري أو ختم تحقق تلقائي لمجرد الاستيراد، والوصول للتطبيق مرتبط بالنسخة الداعمة والكاش.')}</p>
        {!!errorRows.length&&<Button onClick={()=>download('rafeeq-import-errors.csv',[['row','id','status'],...errorRows.map(row=>[row.index+1,row.id||'',row.status])].map(row=>row.map(csvCell).join(',')).join('\n'),'text/csv')}>{at('تقرير الأخطاء ({count})',{count:errorRows.length})}</Button>}
      </div>
      {kind==='intercity'&&<p className="mt-3 text-xs leading-5 text-slate-500">{at('وصف الشركة والمسار والمدن والموعد المذكور والمدة والرابط فقط، بمصدر وتاريخ. مش اعتماد سعر أو توفر مقاعد أو جدول دائم. الحقول fareVerifiedAt وscheduleVerifiedAt والأجور مش مقبولة هنا.')}</p>}
      {kind==='transit'&&<p className="mt-3 text-xs leading-5 text-slate-500">{at('تصحيح مسار نقل جماعي موجود: type=bus، وno وtargetNo بنفس الاسم الكامل زي «نقل جماعي 49»، مع route وsource وverifiedAt وsourceDocumentDate. التصحيح ده للمسار بس، مش اعتماد أجرة أو تشغيل حالي. متدمجش أرقام شركات مختلفة.')}</p>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Card>
    {drafts.map((draft,index)=><Card key={draft.id||'empty'+index} title={at('دفعة مراجعة {n} — {rows} صف، {selected} مختار للنشر',{n:index+1,rows:draft.records.length,selected:draft.selected.length})}>
      <div className="space-y-2">
        {draft.records.map(row=><details key={row.index} className="rounded-xl border border-line p-2 dark:border-night-line">
          <summary className="cursor-pointer text-sm">{row.index+1}. {row.value?.name||row.value?.no||row.value?.q||row.value?.route||row.id||at('صف')} · {states[row.status]}</summary>
          {row.error&&<p role="alert" className="mt-2 text-xs leading-5 text-red-700 dark:text-red-300">{row.error}</p>}
          {['new','changed'].includes(row.status)&&<label className="mt-2 flex gap-2 text-xs accent-brand"><input disabled={busy} type="checkbox" checked={draft.selected.includes(row.id)} onChange={e=>setDrafts(items=>items.map((item,i)=>i===index?{...item,selected:e.target.checked?[...item.selected,row.id]:item.selected.filter(id=>id!==row.id)}:item))}/> {at('اعتماد الصف ده')}</label>}
          {row.bundledPrevious&&<p className="mt-2 text-xs leading-5 text-slate-500">{at('ده تصحيح لخط مدمج موجود، مش خط إضافي. «جديد» معناها مفيش تعديل بعيد محفوظ للهوية دي. الأجرة القديمة مش اعتماد سعر حالي.')}</p>}
          {row.bundledPrevious?.sourceDocumentDate&&<p className="mt-1 text-xs text-slate-500">{at('تاريخ وثيقة المسار المدمج:')}{' '}<bdi className="whitespace-nowrap">{arDate(row.bundledPrevious.sourceDocumentDate, lang)}</bdi></p>}
          {row.value&&<pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-paper p-2 text-xs dark:bg-night" dir="auto">{JSON.stringify({...row.bundledPrevious?{[at('المسار_المدمج_قبل_التصحيح')]:row.bundledPrevious.route}:{},[at('التعديل_البعيد_السابق')]:row.previous,[at('بعد')]:row.value},null,2)}</pre>}
        </details>)}
      </div>
      {draft.id&&<div className="mt-3 flex flex-wrap gap-2"><Button variant="primary" disabled={busy||!draft.selected.length} onClick={()=>propose('catalog_publish',draft,draft.selected)}>{at('نشر الصفوف المختارة')}</Button><Button disabled={busy} onClick={()=>propose('catalog_reject',draft)}>{at('رفض الدفعة')}</Button></div>}
    </Card>)}
    <Card title={at('سجل الدفعات')} actions={<Button disabled={busy||historyState==='loading'} onClick={()=>load(false)}>{at('تحديث')}</Button>}>
      <p className="text-xs">{at('سجل النوع المختار فقط، 20 دفعة في القراءة. تحميل المزيد يعرض الأقدم.')}</p>
      {historyState==='loading'&&<p role="status">{at('جاري تحميل سجل الدفعات…')}</p>}
      {historyState==='error'&&<p role="alert">{at('سجل الدفعات مش متاح أو غير متوافق. آخر قائمة مؤكدة ممكن تكون قديمة. الاسترجاع والتراجع مقفولين لحد تحديث ناجح.')}</p>}
      {historyState==='ready'&&!historyRows.length&&<p className="text-sm">{at('مفيش دفعات محمّلة للنوع «{label}» لسه. أول استيراد هيظهر هنا.',{label:at(CATALOG_TYPES[kind]?.label||'')})}</p>}
      {historyRows.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 p-2 text-sm">
        <span className="whitespace-nowrap rf-num">{arDateTime(row.at,{lang})}</span><span>{at('{stage} · {count} صف',{stage:({review:at('مستنية المراجعة'),published:at('منشورة'),rejected:at('مرفوضة'),rolled_back:at('اتعمل تراجع')})[row.stage]||'',count:row.entries.length})}</span>
        {row.stage==='review'&&<Button disabled={busy||historyState!=='ready'} onClick={()=>recover(row)}>{at('فتح المسودة')}</Button>}
        {row.stage==='published'&&<Button variant="danger" disabled={busy||historyState!=='ready'} onClick={()=>propose('catalog_rollback',row)}>{at('تراجع')}</Button>}
      </div>)}
      {more&&<Button disabled={busy||historyState!=='ready'} onClick={()=>load(true)}>{at('تحميل 20 دفعة أقدم')}</Button>}
    </Card>
  </div>
}


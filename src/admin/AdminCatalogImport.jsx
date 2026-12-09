import {reviewFieldLabel} from './serviceReviewStatus'
import ConfirmModal from '../components/ui/ConfirmModal'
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
import { dmy, arDateTime } from '../utils/dateFormat.js'
import { failureText } from '../utils/failureText'
const catalogFieldLabel=key=>({name:'الاسم',source:'المصدر',verifiedAt:'تاريخ الدليل المدخل',no:'الرقم الكامل',route:'المسار',brand:'العلامة',parent:'الشركة الأم',classification:'التصنيف',alternatives:'البدائل',campaignSource:'مصدر التصنيف',reason:'السبب',gov:'المحافظة',address:'العنوان',fees:'الرسوم',steps:'الخطوات',docs:'المستندات',stops:'المحطات',stopTimes:'أوقات المحطات',sourceDocumentDate:'تاريخ الوثيقة',targetNo:'الخط المستهدف',phone:'الهاتف',type:'النوع',q:'السؤال',a:'الإجابة',lat:'خط العرض',lng:'خط الطول',nameEn:'الاسم بالإنجليزي',gtin:'الباركود',origin:'بلد المنشأ',manufacture:'بلد التصنيع',ownership:'الملكية',category:'القسم',campaign:'الحملة',aliases:'أسماء البحث',imageUrl:'رابط الصورة',listed:'ظاهر في الدليل',searchKeys:'مفاتيح البحث',browseKeys:'مفاتيح التصفح',company:'الشركة',from:'مدينة البداية',to:'مدينة الوصول',schedule:'الموعد المذكور',duration:'المدة',url:'الرابط',online:'خدمة أونلاين',link:'رابط الخدمة',note:'ملاحظة',area:'المنطقة',age:'السن',trainClass:'درجة القطار',line:'الخط',hub:'المحطة المركزية',dep:'المغادرة',arr:'الوصول',fare:'الأجرة المذكورة',price:'السعر المذكور',scheduleSource:'مصدر مواعيد القطار',scheduleVerifiedAt:'تاريخ دليل المواعيد' })[key]||key
const safetyFieldLabels={q:'السؤال',a:'الإجابة',age:'الفئة العمرية',priceVerifiedAt:'مراجعة سعر القطار الحالية',currentOperationConfirmed:'التشغيل الحالي مؤكد',dep:'القيام الاسترشادي',arr:'الوصول الاسترشادي',trainClass:'درجة القطار',line:'الخط',stops:'المحطات',stopTimes:'أوقات المحطات',route:'المسار',company:'الشركة',from:'مدينة المغادرة',to:'مدينة الوصول',schedule:'الموعد المذكور',duration:'المدة',fareVerifiedAt:'مراجعة السعر الحالية',scheduleVerifiedAt:'مراجعة المواعيد الحالية',schoolEdit:'سجل إدخال المدرسة',fieldSources:'مصادر الحقول',coordinatesVerified:'الإحداثيات مؤكدة',sourceUrl:'رابط المصدر',sourceDate:'تاريخ قراءة المصدر',checkedAt:'تاريخ المراجعة',checkedFields:'الحقول المراجعة بعد الإدخال',unresolvedFields:'حقول تحتاج تحقق',contentEdit:'سجل الإدخال اليدوي',documentKeys:'هويات بنود الأوراق',recordedAt:'وقت الإدخال',verification:'حالة التحقق',fields:'الحقول المعدلة',label:'البند',state:'الحالة',current:'مؤرّخ حسب الدليل القديم',unconfirmed:'غير مؤكد',docs:'الأوراق',fees:'الرسوم','current-tariff':'التعريفة الحالية'}
const displayValue=value=>value===undefined?'غير مسجل':value===null?'لا يوجد':typeof value==='boolean'?(value?'نعم':'لا'):Array.isArray(value)?(value.length?value.map(displayValue).join('؛ '):'قائمة فاضية'):typeof value==='object'?Object.entries(value).map(([key,item])=>(safetyFieldLabels[key]||catalogFieldLabel(key))+': '+displayValue(item)).join('، '):(safetyFieldLabels[String(value)]||reviewFieldLabel(String(value)))
const displayFieldValue=(key,value)=>key==='classification'&&value!==undefined?({unknown:'غير معروف',listed:'مدرج في قائمة المقاطعة',reviewed:'مُراجع، حسب الدليل المسجل'})[value]||displayValue(value):displayValue(value)
const states={new:'جديد',changed:'معدّل',same:'مطابق',duplicate:'مكرر',invalid:'غير صالح',older:'مصدر أقدم'}
const download=(name,content,type)=>{
  const url=URL.createObjectURL(new Blob([content],{type}))
  const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export default function AdminCatalogImport({services,settings,initialKind='schools',allowedKinds}){
  const [kind,setKind]=useState(initialKind)
  const [drafts,setDrafts]=useState([])
  const [pasted,setPasted]=useState('')
  const [history,setHistory]=useState([])
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  const lock=useRef(false),readEpoch=useRef(0),mounted=useRef(true)
  const [historyState,setHistoryState]=useState('idle'),[more,setMore]=useState(false),[cursor,setCursor]=useState(null)
  useAdminDraftProtection(drafts.length>0||!!pasted.trim()||!!review,busy)
  const abandon=()=>!drafts.length&&!pasted.trim()||window.confirm('عندك معاينة أو اختيار صفوف لسه ما اتنشرش. تسيبه وتكمل؟')
  const types=Object.entries(CATALOG_TYPES).filter(([key])=>(!allowedKinds||allowedKinds.includes(key))&&(key!=='services'||services)&&(key!=='guides'||settings))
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
    if(!file||lock.current||!abandon())return
    lock.current=true;setBusy(true);setDrafts([]);setMessage('')
    let parsed=0,previewed=0
    try{
      if(file.size>1024*1024)throw new Error('قسّم الملف لملفات أصغر من 1 ميجابايت.')
      const rows=parseImport(await file.text(),file.name.toLowerCase().endsWith('.csv')?'csv':'json')
      if(!rows.length||rows.length>250)throw new Error('الملف يقبل من 1 لحد 250 صف.')
      parsed=rows.length
      const groups=[]
      const seen=new Set()
      for(let offset=0;offset<rows.length;offset+=25){
        const result=await adminApi('/api/account',{action:'catalog_preview',kind,rows:rows.slice(offset,offset+25)})
        if(!validCatalogPreview(result,kind))throw new Error(result.error||'رد المعاينة غير متوافق. مفيش صف اتنشر. راجع سجل الدفعات قبل إعادة رفع نفس الملف.')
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
      setMessage(`المعاينة جاهزة: ${totalRows} صف في ${groups.length} دفعة، و${totalSelected} منهم مختارين للنشر. راجع الفروق والمصدر قبل الاعتماد.`)
      await load()
    }catch(e){setMessage(previewed&&previewed<parsed?`${failureText(e, 'ar')} المعاينة وقفت عند ${previewed} من ${parsed} صف: اللي بعده ما اتعرضش ومتقدرش تعتمده من هنا.`:e.message)}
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
      if(!confirmed){setReviewError((response.error?response.error+' ':'')+'نتيجة الحفظ مش مؤكدة من الشاشة. ألغِ القرار وحدّث سجل الدفعات قبل أي محاولة جديدة، ممكن القرار اتحفظ رغم انقطاع الرد.');return}
      setReview(null);setMessage('تم حفظ قرار المراجعة.')
      setDrafts(items=>items.filter(item=>item.id!==approved.id));await load()
    }catch{setReviewError('نتيجة الحفظ مش مؤكدة. ألغِ القرار وحدّث الدفعات قبل إعادة المحاولة.')}
    finally{lock.current=false;setBusy(false)}
  }
  const historyRows=history.filter(row=>row.kind===kind)
  const errorRows=drafts.flatMap(item=>item.records.filter(row=>['older','invalid','duplicate'].includes(row.status)))
  const recover=row=>{if(historyState!=='ready'||!validCatalogHistory(row,kind)||!abandon())return;setDrafts(items=>[...items.filter(item=>item.id!==row.id),{id:row.id,expectedReview:catalogReviewSnapshot(row),records:row.entries,selected:row.entries.filter(entry=>['new','changed'].includes(entry.status)).map(entry=>entry.id)}])}
  return <div className="space-y-4">
    <ConfirmModal open={!!review} danger={review?.action!=='catalog_publish'} title="مراجعة قرار دفعة الدليل" confirmText="تأكيد قرار الدفعة" confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onCancel={()=>{if(!busy){setReview(null);setReviewError('')}}} onConfirm={decide} message={<span className="block max-h-[52dvh] space-y-3 overflow-y-auto break-words [overflow-wrap:anywhere]">
      <span className="block">النوع: {CATALOG_TYPES[review?.kind]?.label}. القرار: {({catalog_publish:'نشر الصفوف المختارة',catalog_reject:'رفض الدفعة',catalog_rollback:'التراجع عن الدفعة المنشورة'})[review?.action]}</span><bdi className="block">{review?.id}</bdi>
      <span className="block">{review?.action==='catalog_publish'?'النشر يغيّر بيانات ظاهرة للمستخدمين للصفوف المختارة فقط، ويغلق مراجعة باقي الدفعة.':review?.action==='catalog_rollback'?'التراجع يعيد الحقول السابقة أو يزيل السجل اللي اتعمل بالدفعة، بشرط عدم وجود تعديل أحدث.':'الرفض يغلق الدفعة بدون نشر بيانات.'} مش توثيق حي للمصدر أو الأسعار. أي تغيير في الدفعة بعد عرضها يوقف القرار. الإلغاء يحتفظ بالمسودة.</span>
      {review?.expectedReview.entries.filter(row=>review.action!=='catalog_publish'||review.selected.includes(row.id)).map(row=><span key={row.id} className="block space-y-2 rounded-xl border p-2"><b className="block">{row.value?.name||row.value?.no||row.value?.q||row.id}</b><bdi className="block">{row.id}</bdi><span className="block">المصدر: {row.value?.source||row.value?.campaignSource||'غير مسجل'}</span><span className="block">تاريخ الدليل المدخل: {row.value?.verifiedAt||'غير مسجل'}</span>{Object.keys(row.value||{}).filter(key=>!['searchKeys','browseKeys'].includes(key)).map(key=><span className="block border-t pt-1" key={key}><b>{safetyFieldLabels[key]||catalogFieldLabel(key)}</b><span className="block">قبل: {displayFieldValue(key,review.action==='catalog_rollback'?row.value[key]:row.previous?.[key])}</span><span className="block">بعد: {displayFieldValue(key,review.action==='catalog_rollback'?row.previous?.[key]:row.value[key])}</span></span>)}{['searchKeys','browseKeys'].some(key=>row.value?.[key])&&<details><summary>حقول البحث التقنية المولدة</summary><span className="block whitespace-pre-wrap" dir="ltr">{JSON.stringify({searchKeys:row.value.searchKeys,browseKeys:row.value.browseKeys},null,2)}</span></details>}</span>)}
    </span>}/>
    <PageHeader title="استيراد ومراجعة الدليل" subtitle="JSON وCSV. البيانات بتوصل لمسودة مراجعة، وبعدها تقدر تعتمد أو ترفض الصفوف."/>
    <OfficeCatalogSync canEdit={!!(services||settings)}/>
    <Card title="ملف الاستيراد">
      <div className="flex flex-wrap gap-2">
        <select aria-label="نوع البيانات" className={inputCls} value={kind} disabled={busy} onChange={e=>{if(abandon()){setKind(e.target.value);setDrafts([]);setPasted('');setMessage('')}}}>
          {types.map(([key,value])=><option value={key} key={key}>{value.label}</option>)}
        </select>
        <Button onClick={()=>download('rafeeq-'+kind+'.csv',['id','source','verifiedAt',...CATALOG_TYPES[kind].fields].join(',')+'\n','text/csv')}>قالب CSV</Button>
        <Button onClick={()=>download('rafeeq-'+kind+'.json',JSON.stringify({schemaVersion:1,rows:[]},null,2),'application/json')}>قالب JSON</Button>
        <label className="grid w-full min-w-0 max-w-full gap-1 text-sm font-bold">معاينة ملف<span className="inline-flex min-h-11 w-fit cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-nile transition-colors hover:bg-paper sm:min-h-9 sm:py-1.5 dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:hover:bg-night">اختيار ملف JSON أو CSV</span><input className="hidden" type="file" accept=".json,.csv" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';preview(file)}}/></label>
        <label className="grid w-full gap-1 text-sm font-bold">لصق JSON للمراجعة<textarea aria-label="JSON للمراجعة" dir="ltr" className={inputCls} rows={5} value={pasted} disabled={busy} onChange={e=>setPasted(e.target.value)}/></label>
        <Button disabled={busy||!pasted.trim()} onClick={()=>preview(new File([pasted],'pasted.json',{type:'application/json'}))}>معاينة JSON قبل النشر</Button>
        <p className="w-full text-xs leading-5">نفس مسار الملف: اختار نوع البيانات، راجع كل صف والمصدر والفرق قبل النشر. مفيش تحديث فوري أو ختم تحقق تلقائي لمجرد الاستيراد، والوصول للتطبيق مرتبط بالنسخة الداعمة والكاش.</p>
        {!!errorRows.length&&<Button onClick={()=>download('rafeeq-import-errors.csv',[['row','id','status'],...errorRows.map(row=>[row.index+1,row.id||'',row.status])].map(row=>row.map(csvCell).join(',')).join('\n'),'text/csv')}>{`تقرير الأخطاء (${errorRows.length})`}</Button>}
      </div>
      {kind==='intercity'&&<p className="mt-3 text-xs leading-5 text-slate-500">وصف الشركة والمسار والمدن والموعد المذكور والمدة والرابط فقط، بمصدر وتاريخ. مش اعتماد سعر أو توفر مقاعد أو جدول دائم. الحقول fareVerifiedAt وscheduleVerifiedAt والأجور مش مقبولة هنا.</p>}
      {kind==='transit'&&<p className="mt-3 text-xs leading-5 text-slate-500">تصحيح مسار نقل جماعي موجود: type=bus، وno وtargetNo بنفس الاسم الكامل زي «نقل جماعي 49»، مع route وsource وverifiedAt وsourceDocumentDate. التصحيح ده للمسار بس، مش اعتماد أجرة أو تشغيل حالي. متدمجش أرقام شركات مختلفة.</p>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Card>
    {drafts.map((draft,index)=><Card key={draft.id||'empty'+index} title={'دفعة مراجعة '+(index+1)+` — ${draft.records.length} صف، ${draft.selected.length} مختار للنشر`}>
      <div className="space-y-2">
        {draft.records.map(row=><details key={row.index} className="rounded-xl border border-line p-2 dark:border-night-line">
          <summary className="cursor-pointer text-sm">{row.index+1}. {row.value?.name||row.value?.no||row.value?.q||row.value?.route||row.id||'صف'} · {states[row.status]}</summary>
          {row.error&&<p role="alert" className="mt-2 text-xs leading-5 text-red-700 dark:text-red-300">{row.error}</p>}
          {['new','changed'].includes(row.status)&&<label className="mt-2 flex gap-2 text-xs accent-brand"><input disabled={busy} type="checkbox" checked={draft.selected.includes(row.id)} onChange={e=>setDrafts(items=>items.map((item,i)=>i===index?{...item,selected:e.target.checked?[...item.selected,row.id]:item.selected.filter(id=>id!==row.id)}:item))}/> اعتماد الصف ده</label>}
          {row.bundledPrevious&&<p className="mt-2 text-xs leading-5 text-slate-500">ده تصحيح لخط مدمج موجود، مش خط إضافي. «جديد» معناها مفيش تعديل بعيد محفوظ للهوية دي. الأجرة القديمة مش اعتماد سعر حالي.</p>}
          {row.bundledPrevious?.sourceDocumentDate&&<p className="mt-1 text-xs text-slate-500">تاريخ وثيقة المسار المدمج: <bdi dir="ltr" className="whitespace-nowrap">{dmy(row.bundledPrevious.sourceDocumentDate)}</bdi></p>}
          {row.value&&<pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-paper p-2 text-xs dark:bg-night" dir="auto">{JSON.stringify({...row.bundledPrevious?{المسار_المدمج_قبل_التصحيح:row.bundledPrevious.route}:{},التعديل_البعيد_السابق:row.previous,بعد:row.value},null,2)}</pre>}
        </details>)}
      </div>
      {draft.id&&<div className="mt-3 flex flex-wrap gap-2"><Button variant="primary" disabled={busy||!draft.selected.length} onClick={()=>propose('catalog_publish',draft,draft.selected)}>نشر الصفوف المختارة</Button><Button disabled={busy} onClick={()=>propose('catalog_reject',draft)}>رفض الدفعة</Button></div>}
    </Card>)}
    <Card title="سجل الدفعات" actions={<Button disabled={busy||historyState==='loading'} onClick={()=>load(false)}>تحديث</Button>}>
      <p className="text-xs">سجل النوع المختار فقط، 20 دفعة في القراءة. تحميل المزيد يعرض الأقدم.</p>
      {historyState==='loading'&&<p role="status">جاري تحميل سجل الدفعات…</p>}
      {historyState==='error'&&<p role="alert">سجل الدفعات مش متاح أو غير متوافق. آخر قائمة مؤكدة ممكن تكون قديمة. الاسترجاع والتراجع مقفولين لحد تحديث ناجح.</p>}
      {historyState==='ready'&&!historyRows.length&&<p className="text-sm">مفيش دفعات محمّلة للنوع «{CATALOG_TYPES[kind]?.label}» لسه. أول استيراد هيظهر هنا.</p>}
      {historyRows.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 p-2 text-sm">
        <span className="whitespace-nowrap rf-num">{arDateTime(row.at)}</span><span>{({review:'مستنية المراجعة',published:'منشورة',rejected:'مرفوضة',rolled_back:'اتعمل تراجع'})[row.stage]} · {row.entries.length} صف</span>
        {row.stage==='review'&&<Button disabled={busy||historyState!=='ready'} onClick={()=>recover(row)}>فتح المسودة</Button>}
        {row.stage==='published'&&<Button variant="danger" disabled={busy||historyState!=='ready'} onClick={()=>propose('catalog_rollback',row)}>تراجع</Button>}
      </div>)}
      {more&&<Button disabled={busy||historyState!=='ready'} onClick={()=>load(true)}>تحميل 20 دفعة أقدم</Button>}
    </Card>
  </div>
}


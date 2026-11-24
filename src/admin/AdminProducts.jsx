import {useAdminDraftProtection} from './useAdminDraftProtection'
import ProductHistory from './ProductHistory'
import { useEffect, useRef, useState } from 'react'
import { collection, doc, documentId, getCountFromServer, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { db } from '../firebase'
import { currentProductClassification, normalizeProduct, productCriteria, PRODUCT_CATEGORIES, PRODUCT_REVIEW_DIMENSIONS } from '../utils/products'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { productReviewBatch, PRODUCT_REVIEW_LEADS } from '../utils/productReviewBatch'

const fields = {name:'اسم عربي',nameEn:'اسم إنجليزي',gtin:'الباركود',brand:'العلامة التجارية',parent:'الشركة الأم',origin:'بلد المنشأ',manufacture:'بلد التصنيع',ownership:'بلد الملكية',source:'مصدر بيانات المنتج HTTPS',verifiedAt:'تاريخ التحقق',campaign:'الحملة أو قائمة الحملات المراجعة',campaignSource:'مصدر الحملة HTTPS',reason:'السبب أو نطاق المراجعة'}
const clean = () => ({classification:'unknown',alternatives:[]})

export default function AdminProducts({ canSetCriteria=false }) {
  const [draft,setDraft] = useState(clean)
  const [draftBase,setDraftBase]=useState(clean)
  const [result,setResult] = useState({})
  const [suggestion,setSuggestion] = useState(null)
  const [sourceId,setSourceId] = useState('')
  const [preview,setPreview] = useState(false)
  const [reviewed,setReviewed] = useState(false)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [batchText,setBatchText]=useState('')
  const [batchPreview,setBatchPreview]=useState(null)
  const [criteria,setCriteria]=useState(undefined)
  const [candidateCriteria,setCandidateCriteria]=useState(['campaign'])
  const [pendingCursor,setPendingCursor]=useState(null),[pendingMore,setPendingMore]=useState(false),[pendingBusy,setPendingBusy]=useState(false)
  const pendingLock=useRef(false),pendingEpoch=useRef(0)
  const [cursor,setCursor]=useState(null)
  const [indexCursor,setIndexCursor]=useState('')
  const [indexDone,setIndexDone]=useState(false)
  const dirty=JSON.stringify(draft)!==JSON.stringify(draftBase)||!!batchText.trim()||JSON.stringify(candidateCriteria)!==JSON.stringify(criteria?.required||['campaign'])
  useAdminDraftProtection(dirty,busy)
  const abandon=()=>!busy&&(!dirty||window.confirm('فيه مسودة منتج أو دفعة غير محفوظة. تتجاهلها؟'))
  const pageProducts=async(after=null)=>{
    const page=await getDocsFromServer(query(collection(db,'products'),orderBy(documentId()),...(after?[startAfter(after)]:[]),limit(51)))
    setCursor(page.size>50?page.docs[49]:null)
    return page.docs.slice(0,50).map(row=>({...row.data(),id:row.id}))
  }
  const loadCriteria=async()=>{
    try{
      const snap=await getDocFromServer(doc(db,'settings','productCriteria'))
      const current=snap.exists()?productCriteria(snap.data()):null
      if(snap.exists()&&!current)throw new Error('invalid')
      setCriteria(current);setCandidateCriteria(current?.required||['campaign'])
    }catch{setCriteria(undefined);setMessage('معايير التصنيف ما اتحمّلتش.')}
  }
  const runIndex=async()=>{
    setBusy(true)
    try{
      const result=await adminApi('/api/account',{action:'product_reindex',cursor:indexCursor})
      if(!result.ok){setMessage(result.error);return}
      setIndexCursor(result.next||'');setIndexDone(!result.next)
      setMessage(`سجلات اتحدّثت في الدفعة دي: ${result.updated}.`+(result.next?' كمّل الدفعة التالية.':' خلصت الفهرسة.'))
    }finally{setBusy(false)}
  }
  const publishCriteria=async()=>{
    if(criteria===undefined||!window.confirm('تغيير المعايير هيخلّي التصنيفات الحالية محتاجة مراجعة. تنشر النسخة؟'))return
    setBusy(true)
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'productCriteria',baseVersion:criteria?.version||'',value:{required:candidateCriteria}})
      if(result.ok)await loadCriteria()
      setMessage(result.ok?'المعايير الجديدة اتنشرت.':result.error)
    }finally{setBusy(false)}
  }
  const pageSuggestions=async(append=false)=>{
    if(pendingLock.current)return
    pendingLock.current=true;setPendingBusy(true);setMessage('')
    const epoch=pendingEpoch.current
    try{const snapshot=await getDocsFromServer(query(collection(db,'radarQueue'),where('productCandidate','==',true),where('status','==','pending'),orderBy(documentId()),...(append&&pendingCursor?[startAfter(pendingCursor)]:[]),limit(51))),page=snapshot.docs.slice(0,50),value=page.map(row=>({...row.data(),id:row.id}))
      if(epoch!==pendingEpoch.current)return
      setPendingCursor(page.at(-1)||null);setPendingMore(snapshot.docs.length>50)
      setResult(current=>({...current,pending:{state:value.length?'ready':'empty',value:append?[...new Map([...(current.pending?.value||[]),...value].map(row=>[row.id,row])).values()]:value}}))
    }catch{if(epoch===pendingEpoch.current){setMessage('دفعة اقتراحات Radar ما اتحمّلتش. السجلات السابقة والمؤشر محفوظين، جرّب تاني.');setResult(current=>({...current,pending:current.pending||{state:'error',value:[]}}))}}
    finally{pendingLock.current=false;setPendingBusy(false)}
  }
  useEffect(()=>()=>{pendingEpoch.current++},[])
  const refresh = async () => {
    setPendingBusy(true)
    const pendingQuery=query(collection(db,'radarQueue'),where('productCandidate','==',true),where('status','==','pending'))
    const count=ref=>readAdminSource(async()=>(await getCountFromServer(ref)).data().count)
    const [products,publishedCount,pendingCount] = await Promise.all([
      readAdminSource(()=>pageProducts()),
      count(query(collection(db,'products'),where('listed','==',true))),
      count(pendingQuery)
    ])
    setResult(current=>({...current,products,publishedCount,pendingCount}));await pageSuggestions(false)
  }
  useEffect(()=>{refresh();loadCriteria()},[])
  const change = patch => {
    setDraft(value=>({...value,...patch}))
    setPreview(false)
    setReviewed(false)
  }
  const pick = (record = clean(), candidate = null) => {
    setDraft(record);setDraftBase(record);setSuggestion(candidate);setSourceId(candidate?.id || '');setPreview(false);setReviewed(false);setMessage('')
  }
  const openSuggestion = async row => {
    if(!abandon())return
    setBusy(true);setMessage('')
    try {
      const id = row.productId || row.gtin
      const snap = id ? await getDocFromServer(doc(db,'products',id)) : null
      if (snap?.exists()) pick({...snap.data(),id:snap.id},row)
      else if (row.productId) setMessage('المنتج المرتبط بالاقتراح مش موجود.')
      else pick({...clean(),name:row.title,source:row.sourceUrl||'',gtin:row.gtin||'',imageUrl:row.imageUrl||''},row)
    } catch { setMessage('المنتج المرتبط بالاقتراح ما اتحمّلش.') }
    finally { setBusy(false) }
  }
  const send = async action => {
    if (busy) return
    setBusy(true);setMessage('')
    try {
      const response = await adminApi('/api/account',{action,value:{...normalizeProduct(draft),evidence:draft.evidence},criteriaVersion:criteria?.version||'',id:draft.id,revision:draft.revision,suggestionId:action==='product_unpublish'?'':sourceId,reviewed})
      if (response.ok) { pick(); await refresh() }
      setMessage(response.ok?'تم تسجيل قرار المراجعة.':response.error)
    } finally { setBusy(false) }
  }
  const normalized = normalizeProduct(draft)
  const inspectBatch=()=>{
    try{
      const rows=productReviewBatch(JSON.parse(batchText))
      if(rows){setBatchPreview(rows);setMessage('');return}
    }catch{}
    setBatchPreview(null);setMessage('راجع صيغة JSON وعناوين المصادر. الحد 12 سجل.')
  }
  const stageBatch=async()=>{
    if(!batchPreview||busy)return
    setBusy(true)
    try{
      const response=await adminApi('/api/account',{action:'product_stage_batch',value:batchPreview})
      if(response.ok){setBatchText('');setBatchPreview(null);await refresh()}
      setMessage(response.ok?`اتحفظ ${response.staged} سجل في Radar للمراجعة.`:response.error)
    }finally{setBusy(false)}
  }
  const products = result.products?.value || []
  const suggestions = (result.pending?.value || []).filter(row=>row.status==='pending')
  return <div className="space-y-4">
    <PageHeader title="دليل المنتجات والبدائل" subtitle="انشر السجلات بعد مراجعة المصدر والترخيص. الإيقاف العام للنشر في التحكم المباشر." actions={<Button disabled={busy||pendingBusy} onClick={()=>{if(abandon()){pick();setBatchText('');setBatchPreview(null);refresh();loadCriteria()}}}>تحديث</Button>}/>
    <p role="status" className="text-sm">منشور: {result.publishedCount?.value??sourceMessage(result.publishedCount?.state||'loading')} · قيد المراجعة: {result.pendingCount?.value??sourceMessage(result.pendingCount?.state||'loading')}</p>
    {result.publishedCount?.value===0&&<p className="rounded-xl border border-line p-3 text-sm dark:border-night-line">الدليل مفيهوش سجلات منشورة. افتح سجل جديد أو راجع اقتراح من Radar، سجّل المصدر وتاريخ المراجعة، وانشر السجل من هنا.</p>}
    <Card title="استيراد دفعة للمراجعة">
      <div className="space-y-2">
        <label className="grid gap-1 text-sm">سجلات JSON<textarea dir="ltr" rows={4} maxLength={16000} className={inputCls} value={batchText} onChange={event=>{setBatchText(event.target.value);setBatchPreview(null)}}/></label>
        <div className="flex flex-wrap gap-2"><Button onClick={()=>{if(!batchText.trim()||window.confirm('تستبدل مسودة الدفعة بالمراجع المرشحة؟')){setBatchText(JSON.stringify(PRODUCT_REVIEW_LEADS,null,2));setBatchPreview(null)}}}>حمّل مراجع البحث المرشحة</Button><Button onClick={inspectBatch}>معاينة الدفعة</Button><Button disabled={busy||!batchPreview} onClick={stageBatch}>حفظ في Radar</Button></div>
        {batchPreview&&<ul className="space-y-1">{batchPreview.map(row=><li key={row.key} className="break-words text-sm">{row.name} · <a href={row.source} target="_blank" rel="noreferrer" className="underline">المصدر المرشح</a></li>)}</ul>}
      </div>
    </Card>
    {canSetCriteria&&<Card title="معايير التصنيف">
      <p className="text-sm">كل معيار محدد محتاج مصدر وتاريخ وسبب. إدراج منتج في حملة محتاج دليل من الحملة نفسها؛ بلد أو جنسية الشركة وحدها مش سبب للإدراج.</p>
      <div className="my-3 flex flex-wrap gap-3">{Object.entries(PRODUCT_REVIEW_DIMENSIONS).map(([key,label])=><label key={key} className="flex items-center gap-1 text-sm">
        <input type="checkbox" checked={candidateCriteria.includes(key)} disabled={key==='campaign'||busy} onChange={event=>setCandidateCriteria(value=>event.target.checked?[...value,key]:value.filter(item=>item!==key))}/>{label}
      </label>)}</div>
      <Button disabled={busy||criteria===undefined} onClick={publishCriteria}>نشر المعايير وإعادة السجلات للمراجعة</Button>
    </Card>}
    <Card title="اقتراحات Radar"><p className="text-xs">ترتيب ثابت بالهوية، 50 في الدفعة، مش الأحدث. محمّل {suggestions.length} اقتراح. الدفعات قراءة متغيرة مش لقطة ثابتة، تحديث القائمة بيرجع لأول دفعة. العدد فوق من الخادم مستقل عن الدفعات المحمّلة.</p>
      <p role="status" className="text-sm">{result.pending ? sourceMessage(result.pending.state) || (!suggestions.length?'مفيش اقتراحات مستنية المراجعة ضمن النتائج.':''):'جاري التحميل…'}</p>
      <ul className="space-y-2">{suggestions.map(row=><li key={row.id} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 break-words font-bold">{row.title}</span>
        {row.sourceUrl&&<a className="text-brand underline dark:text-mint" href={row.sourceUrl} target="_blank" rel="noreferrer">مصدر الاقتراح</a>}
        <Button disabled={busy} onClick={()=>openSuggestion(row)}>مراجعة الاقتراح</Button>
      </li>)}</ul>
      {pendingBusy&&<p role="status">جاري تحميل دفعة الاقتراحات…</p>}{pendingMore&&<Button disabled={busy||pendingBusy} onClick={()=>pageSuggestions(true)}>تحميل 50 اقتراح منتج آخر</Button>}
    </Card>
    <Card title="السجلات">
      <p role="status" className="text-sm">{result.products ? sourceMessage(result.products.state):'جاري التحميل…'}</p>
      <div className="flex flex-wrap gap-2"><Button onClick={()=>{if(abandon())pick()}} disabled={busy}>إضافة منتج</Button>{products.map(row=><Button key={row.id} onClick={()=>{if(abandon())pick(row)}} disabled={busy}><span dir="auto">{row.name||row.nameEn}{!row.listed?' · غير منشور':currentProductClassification(row,criteria)==='unknown'?' · محتاج مراجعة':''}</span></Button>)}</div>      <div className="mt-3 flex flex-wrap gap-2">
        {cursor&&<Button disabled={busy} onClick={async()=>{setBusy(true);try{const value=await pageProducts(cursor);setResult(current=>({...current,products:{state:'ready',value}}))}catch{setMessage('الصفحة التالية ما اتحمّلتش.')}finally{setBusy(false)}}}>الصفحة التالية</Button>}
        <Button disabled={busy||indexDone} onClick={runIndex}>{indexDone?'الفهرسة اكتملت':indexCursor?'كمّل فهرسة السجلات':'فهرس السجلات القديمة'}</Button>
      </div>
    </Card>
    {draft.id&&<ProductHistory key={draft.id} productId={draft.id} disabled={busy}/> }
    <Card title={suggestion?'مراجعة اقتراح '+suggestion.title:draft.id?'تعديل المنتج':'سجل جديد'}>
      <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<input className={inputCls} type={key==='verifiedAt'?'date':key.endsWith('Source')||key==='source'?'url':'text'} value={draft[key]||''} onChange={event=>change({[key]:event.target.value})} disabled={busy} dir={['source','campaignSource','gtin','verifiedAt'].includes(key)?'ltr':undefined}/></label>)}
                <label className="grid gap-1 text-sm">رابط صورة المنتج / اللوجو (HTTPS اختياري)<input className={inputCls} type="url" dir="ltr" value={draft.imageUrl||''} onChange={event=>change({imageUrl:event.target.value})} disabled={busy}/></label>
        <label className="grid gap-1 text-sm">أو ارفع صورة المنتج / اللوجو من جهازك<input className="w-full min-w-0 max-w-full text-xs" type="file" accept="image/*" disabled={busy} onChange={event=>{const f=event.target.files?.[0];event.target.value='';if(!f)return;const img=new Image();const u=URL.createObjectURL(f);img.onload=()=>{URL.revokeObjectURL(u);const m=256,sc=Math.min(1,m/Math.max(img.width||1,img.height||1)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));c.getContext('2d').drawImage(img,0,0,c.width,c.height);const d=c.toDataURL('image/webp',0.82);change({imageUrl:d.length<=150000?d:c.toDataURL('image/jpeg',0.72)})};img.src=u}}/></label>
        {draft.imageUrl&&<div className="flex items-center gap-2"><img src={draft.imageUrl} alt="" className="h-12 w-12 rounded-xl border border-line bg-white object-contain p-1"/><Button onClick={()=>change({imageUrl:''})}>حذف الصورة</Button></div>}
        <label className="grid gap-1 text-sm">الفئة<select className={inputCls} value={draft.category||''} onChange={event=>change({category:event.target.value})}><option value="">بدون فئة</option>{Object.entries(PRODUCT_CATEGORIES).map(([id,[name]])=><option value={id} key={id}>{name}</option>)}</select></label>
        <label className="grid gap-1 text-sm">أسماء بديلة للبحث (افصل بفاصلة)<input className={inputCls} maxLength={360} value={(draft.aliases||[]).join('،')} onChange={event=>change({aliases:event.target.value.split(/[,،]/)})}/></label>
        <label className="grid gap-1 text-sm">التصنيف<select className={inputCls} value={draft.classification} onChange={event=>change({classification:event.target.value})}><option value="unknown">معندناش معلومات كفاية لتحديد موقفه</option><option value="reviewed">غير مدرج ضمن الحملات المراجعة</option><option value="listed">مدرج ضمن حملة موثقة</option></select></label>
      </div>
      {draft.classification!=='unknown'&&criteria?.required.filter(key=>key!=='campaign').map(key=><fieldset key={key} className="mt-3 grid gap-1 rounded-lg border border-line p-2 sm:grid-cols-3 dark:border-night-line">
        <legend>{PRODUCT_REVIEW_DIMENSIONS[key]}</legend>
        {Object.entries({reason:'نتيجة المراجعة وسببها',source:'رابط المصدر',date:'تاريخ التحقق'}).map(([field,label])=><label key={field}>{label}
          <input className={inputCls} type={field==='date'?'date':field==='source'?'url':'text'} value={draft.evidence?.[key]?.[field]||''}
            onChange={event=>change({evidence:{...draft.evidence,[key]:{...draft.evidence?.[key],[field]:event.target.value}}})}/>
        </label>)}
      </fieldset>)}
      <div className="mt-4 space-y-2">
        {draft.alternatives.map((item,index)=><div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          {['name','source','reason'].map(key=><input key={key} aria-label={key==='name'?'اسم البديل':key==='reason'?'سبب الترشيح':'مصدر البديل'} placeholder={key==='name'?'اسم البديل':key==='reason'?'سبب الترشيح':'رابط المصدر'} className={inputCls} value={item[key]||''} onChange={event=>change({alternatives:draft.alternatives.map((entry,i)=>i===index?{...entry,[key]:event.target.value}:entry)})}/>)}
          <Button onClick={()=>change({alternatives:draft.alternatives.filter((_,i)=>i!==index)})}>حذف البديل</Button>
        </div>)}
        {draft.alternatives.length<5&&<Button onClick={()=>change({alternatives:[...draft.alternatives,{name:'',source:''}]})}>أضف بديل</Button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={()=>{setPreview(true);setReviewed(false)}}>معاينة</Button>
        {draft.listed&&<Button disabled={busy} onClick={()=>{if(window.confirm('إخفاء المنتج مع الاحتفاظ بتاريخه؟\nالاسم: '+(draft.name||draft.nameEn||'بدون اسم')+'\nالهوية: '+draft.id+'\nالتصنيف المسجل: '+draft.classification+'\nإلغاء بدون أي تغيير.'))send('product_unpublish')}}>إيقاف عرض المنتج</Button>}
        {suggestion&&<Button disabled={busy} onClick={()=>{if(window.confirm('ترفض الاقتراح ده؟'))send('product_reject')}}>رفض الاقتراح</Button>}
      </div>
      {preview&&(normalized?<div className="mt-3 space-y-2 rounded-xl bg-paper p-3 dark:bg-night">
        <p className="break-words font-bold">{normalized.name||normalized.nameEn}</p>
        <p className="break-words text-sm"><bdi>{normalized.verifiedAt}</bdi> · <a className="underline" href={normalized.source} target="_blank" rel="noreferrer">مصدر بيانات المنتج</a></p>
        {normalized.campaign&&<p className="break-words text-sm"><a className="underline" href={normalized.campaignSource} target="_blank" rel="noreferrer">{normalized.campaign}</a> · {normalized.reason}</p>}
        <p className="text-xs leading-6">دي الحقول المطبّعة اللي هتتحفظ بعد التأكيد. التصنيف والمصادر والبدائل ضمن المراجعة، مش الاسم بس.</p>
        <pre aria-label="تفاصيل المنتج قبل النشر" dir="ltr" className="max-h-96 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-line p-2 text-left text-xs dark:border-night-line">{JSON.stringify({...normalized,evidence:draft.evidence||{}},null,2)}</pre>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/> راجعت التصنيف والمصادر وحقوق الاستخدام والبدائل قبل النشر.</label>
        <Button variant="primary" disabled={busy||!reviewed||criteria===undefined} onClick={()=>send('product_publish')}>اعتماد ونشر</Button>
      </div>:<p className="mt-2 text-sm" role="alert">راجع الاسم والمصدر والتاريخ والباركود. التصنيف المؤكد محتاج حملة ومصدر وسبب.</p>)}
      {message&&<p className="mt-2 text-sm" role="status">{message}</p>}
    </Card>
  </div>
}

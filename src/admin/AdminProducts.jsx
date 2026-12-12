import {requireMetricCount} from './metricCounts'
import CatalogExactLookup from './CatalogExactLookup'
import {productLookupRecord,productLookupLabel} from './productLookup.js'
import ProductReview from './ProductReview'
import { prepareProductImage } from '../utils/productImageUpload'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import ProductHistory from './ProductHistory'
import BarcodeMissesPanel from './BarcodeMissesPanel'
import { useEffect, useRef, useState } from 'react'
import { collection, doc, documentId, getCountFromServer, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { db } from '../firebase'
import { currentProductClassification, normalizeProduct, productEvidence, productCriteria, PRODUCT_CATEGORIES, PRODUCT_REVIEW_DIMENSIONS } from '../utils/products'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { productReviewBatch, PRODUCT_REVIEW_LEADS } from '../utils/productReviewBatch'
import { dmy } from '../utils/dateFormat.js'
import { orderByPriority, orderLine, ATTENTION_ORDER } from './listOrder'

const fields = {name:'اسم عربي',nameEn:'اسم إنجليزي',gtin:'الباركود',brand:'العلامة التجارية',parent:'الشركة الأم',origin:'بلد المنشأ',manufacture:'بلد التصنيع',ownership:'بلد الملكية',source:'مصدر بيانات المنتج HTTPS',verifiedAt:'تاريخ التحقق',campaign:'الحملة أو قائمة الحملات المراجعة',campaignSource:'مصدر الحملة HTTPS',reason:'السبب أو نطاق المراجعة'}
// A count in a sentence is a claim about a read: it prints only when the read landed.
const readLanded=state=>state==='ready'||state==='empty'
const CLASSIFICATION_LABELS={unknown:'معندناش معلومات كفاية',reviewed:'غير مدرج ضمن الحملات المراجعة',listed:'مدرج ضمن حملة موثقة'}
const clean = () => ({classification:'unknown',alternatives:[]})

export default function AdminProducts({ canSetCriteria=false, canClearWatchers = false, focus = null }) {
  const imageRequest=useRef(null),imageEpoch=useRef(0)
  const [imageBusy,setImageBusy]=useState(false),[imageMessage,setImageMessage]=useState('')
  const cancelImage=()=>{imageEpoch.current++;imageRequest.current?.abort();imageRequest.current=null;setImageBusy(false);setImageMessage('')}
  useEffect(()=>()=>{imageEpoch.current++;imageRequest.current?.abort()},[])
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
  const [cursor,setCursor]=useState(null),[pageNumber,setPageNumber]=useState(1),[listBusy,setListBusy]=useState(false)
  const listLock=useRef(false),listEpoch=useRef(0)
  useEffect(()=>()=>{listEpoch.current++},[])
  const [indexCursor,setIndexCursor]=useState('')
  const [indexDone,setIndexDone]=useState(false)
  const dirty=JSON.stringify(draft)!==JSON.stringify(draftBase)||!!batchText.trim()||JSON.stringify(candidateCriteria)!==JSON.stringify(criteria?.required||['campaign'])
  useAdminDraftProtection(dirty,busy)
  const abandon=()=>!busy&&(!dirty||window.confirm('فيه مسودة منتج أو دفعة غير محفوظة. تتجاهلها؟'))
  const pageProducts=async(after=null)=>{
    const page=await getDocsFromServer(query(collection(db,'products'),orderBy(documentId()),...(after?[startAfter(after)]:[]),limit(51)))
    return {next:page.size>50?page.docs[49]:null,rows:page.docs.slice(0,50).map(row=>({...row.data(),id:row.id}))}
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
      setMessage(result.ok?(result.version?`المعايير الجديدة اتنشرت. معرّف النسخة: ${result.version}.`:'المعايير الجديدة اتنشرت.'):result.error)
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
    }catch{if(epoch===pendingEpoch.current){setMessage('دفعة اقتراحات الرادار ما اتحمّلتش. السجلات السابقة والمؤشر محفوظين، جرّب تاني.');setResult(current=>({...current,pending:current.pending||{state:'error',value:[]}}))}}
    finally{pendingLock.current=false;setPendingBusy(false)}
  }
  useEffect(()=>()=>{pendingEpoch.current++},[])
  const refresh = async () => {
    if(listLock.current)return
    listLock.current=true;const epoch=listEpoch.current;setListBusy(true);setPendingBusy(true)
    const pendingQuery=query(collection(db,'radarQueue'),where('productCandidate','==',true),where('status','==','pending'))
    const count=ref=>readAdminSource(async()=>requireMetricCount((await getCountFromServer(ref)).data().count))
    const [products,publishedCount,pendingCount] = await Promise.all([
      readAdminSource(()=>pageProducts()),
      count(query(collection(db,'products'),where('listed','==',true))),
      count(pendingQuery)
    ])
    if(epoch!==listEpoch.current)return
    if(products.state==='ready'){setCursor(products.value.next);setPageNumber(1);products.value=products.value.rows;products.state=products.value.length?'ready':'empty'}else setCursor(null);setResult(current=>({...current,products,publishedCount,pendingCount}));await pageSuggestions(false);listLock.current=false;setListBusy(false)
  }
  useEffect(()=>{refresh();loadCriteria()},[])
  const change = patch => {
    if('imageUrl' in patch)cancelImage()
    setDraft(value=>({...value,...patch}))
    setPreview(false)
    setReviewed(false)
  }
  const pick = (record = clean(), candidate = null) => {
    cancelImage()
    setDraft(record);setDraftBase(record);setSuggestion(candidate);setSourceId(candidate?.id || '');setPreview(false);setReviewed(false);setMessage('')
  }
  const uploadImage=async event=>{
    const file=event.target.files?.[0];event.target.value=''
    if(!file)return
    cancelImage();const epoch=imageEpoch.current,controller=new AbortController()
    imageRequest.current=controller;setImageBusy(true);setImageMessage('')
    setPreview(false);setReviewed(false)
    try{
      const imageUrl=await prepareProductImage(file,{signal:controller.signal})
      if(epoch!==imageEpoch.current)return
      setDraft(value=>({...value,imageUrl}));setImageMessage('الصورة جاهزة للمعاينة. لسه ما اتنشرتش.')
    }catch(error){
      if(epoch!==imageEpoch.current)return
      setImageMessage(error.message==='file'?'اختار صورة JPG أو PNG أو WebP أو GIF، أكبر من صفر وبحد أقصى 10 ميجابايت. الصورة السابقة محفوظة.':error.message==='dimensions'?'أبعاد الصورة كبيرة جدًا. الحد 8192 لكل ضلع و32 مليون بكسل. الصورة السابقة محفوظة.':'الصورة ما اتحمّلتش. اتأكد من الملف وجرّب تاني. الصورة السابقة محفوظة.')
    }finally{if(epoch===imageEpoch.current){imageRequest.current=null;setImageBusy(false)}}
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
    if (busy||imageBusy) return
    setBusy(true);setMessage('')
    try {
      const response = await adminApi('/api/account',{action,value:{...normalizeProduct(draft),evidence:draft.evidence},criteriaVersion:criteria?.version||'',id:draft.id,revision:draft.revision,suggestionId:action==='product_unpublish'?'':sourceId,reviewed})
      if (response.ok) { pick(); await refresh() }
      setMessage(response.ok?'تم تسجيل قرار المراجعة.':response.error)
    } finally { setBusy(false) }
  }
  const normalized = normalizeProduct(draft)
  const reviewEvidence=normalized&&criteria&&normalized.classification!=='unknown'?productEvidence({...draft.evidence,campaign:{reason:normalized.reason,source:normalized.campaignSource,date:normalized.verifiedAt}},criteria.required):{}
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
      setMessage(response.ok?`اتحفظ ${response.staged} سجل في الرادار للمراجعة.`:response.error)
    }finally{setBusy(false)}
  }
  const products = result.products?.value || []
  // سجلات المنتجات مفيش عليها حقل status، فالمستني هنا هو اللي مش قادرين نفتحه للمراجعة أصلاً.
  const orderedProducts = orderByPriority(products, {
    statusOf: row => (productLookupRecord({ id: row.id, data: row }) ? 'ready' : 'needs_attention'),
    ranks: { needs_attention: 0, ready: 1 }
  })
  const suggestions = (result.pending?.value || []).filter(row=>row.status==='pending')
  return <div className="space-y-4">
    <PageHeader title="دليل المنتجات والبدائل" subtitle="انشر السجلات بعد مراجعة المصدر والترخيص. الإيقاف العام للنشر في التحكم المباشر." actions={<Button disabled={busy||pendingBusy||listBusy} onClick={()=>{if(abandon()){pick();setBatchText('');setBatchPreview(null);refresh();loadCriteria()}}}>تحديث</Button>}/>
    <p role="status" className="text-sm">منشور من اللوحة (تعديلات فوق الدليل المدمج): {result.publishedCount?.value??sourceMessage(result.publishedCount?.state||'loading')} · قيد المراجعة: {result.pendingCount?.value??sourceMessage(result.pendingCount?.state||'loading')}</p>
    {result.publishedCount?.value===0&&<p className="rounded-xl border border-line p-3 text-sm dark:border-night-line">مفيش تعديلات منشورة من اللوحة لسه. ده مش معناه إن الدليل فاضي: الدليل المدمج في التطبيق شغال زي ما هو. لو عايز تضيف أو تصحح سجل، افتح سجل جديد أو راجع اقتراح من الرادار، سجّل المصدر وتاريخ المراجعة، وانشر من هنا.</p>}
    <Card title="استيراد دفعة للمراجعة">
      <div className="space-y-2">
        <label className="grid gap-1 text-sm">سجلات JSON<textarea dir="ltr" rows={4} maxLength={16000} className={inputCls} value={batchText} onChange={event=>{setBatchText(event.target.value);setBatchPreview(null)}}/></label>
        <div className="flex flex-wrap gap-2"><Button onClick={()=>{if(!batchText.trim()||window.confirm('تستبدل مسودة الدفعة بالمراجع المرشحة؟')){setBatchText(JSON.stringify(PRODUCT_REVIEW_LEADS,null,2));setBatchPreview(null)}}}>حمّل مراجع البحث المرشحة</Button><Button onClick={inspectBatch}>معاينة الدفعة</Button><Button disabled={busy||!batchPreview} onClick={stageBatch}>حفظ في الرادار</Button></div>
        {batchPreview&&<ul className="space-y-1">{batchPreview.map(row=><li key={row.key} className="break-words text-sm">{row.name} · <a href={row.source} target="_blank" rel="noreferrer" className="underline">المصدر المرشح</a></li>)}</ul>}
      </div>
    </Card>
    {canSetCriteria&&<Card title="معايير التصنيف">
      <p className="text-sm">كل معيار محدد محتاج مصدر وتاريخ وسبب. إدراج منتج في حملة محتاج دليل من الحملة نفسها؛ بلد أو جنسية الشركة وحدها مش سبب للإدراج.</p>
      <div className="my-3 flex flex-wrap gap-3">{Object.entries(PRODUCT_REVIEW_DIMENSIONS).map(([key,label])=><label key={key} className="flex items-center gap-1 text-sm">
        <input type="checkbox" className="accent-brand" checked={candidateCriteria.includes(key)} disabled={key==='campaign'||busy} onChange={event=>setCandidateCriteria(value=>event.target.checked?[...value,key]:value.filter(item=>item!==key))}/>{label}
      </label>)}</div>
      <Button disabled={busy||criteria===undefined} onClick={publishCriteria}>نشر المعايير وإعادة السجلات للمراجعة</Button>
    </Card>}
    <Card title="اقتراحات الرادار"><p className="text-xs" title="ترتيب ثابت بالهوية، 50 في الدفعة، مش الأحدث. الدفعات قراءة متغيرة مش لقطة ثابتة، وتحديث القائمة بيرجع لأول دفعة. العدد فوق من الخادم مستقل عن الدفعات المحمّلة.">{readLanded(result.pending?.state)?`محمّل ${suggestions.length} اقتراح.`:'عدد الاقتراحات المحمّلة مش معروف لأن القراءة ما اكتملتش.'}</p>
      <p role="status" className="text-sm">{result.pending ? sourceMessage(result.pending.state) || (!suggestions.length?'مفيش اقتراحات مستنية المراجعة ضمن النتائج.':''):'لسه ما اتقرأتش: اقتراحات الرادار.'}</p>
      <ul className="space-y-2">{suggestions.map(row=><li key={row.id} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 break-words font-bold">{row.title}</span>
        {row.sourceUrl&&<a className="text-brand underline dark:text-mint" href={row.sourceUrl} target="_blank" rel="noreferrer">مصدر الاقتراح</a>}
        <Button disabled={busy} onClick={()=>openSuggestion(row)}>مراجعة الاقتراح</Button>
      </li>)}</ul>
      {pendingBusy&&<p role="status">جاري تحميل دفعة الاقتراحات…</p>}{pendingMore&&<Button disabled={busy||pendingBusy} onClick={()=>pageSuggestions(true)}>تحميل 50 اقتراح منتج آخر</Button>}
    </Card>
    <Card title="السجلات">
      <p className="text-xs leading-6">50 سجل بالهوية في الصفحة، مش ترتيب الأحدث. الصفحة الحالية {pageNumber}، {readLanded(result.products?.state)?`محمّل فيها ${products.length} سجل فقط.`:'وعدد السجلات المحمّلة فيها مش معروف لأن القراءة ما اكتملتش.'} العدد المنشور فوق مستقل عن الصفحة. التحديث بيرجع لأول صفحة، ومش معناه إنك شفت كل الدليل.</p>
      <CatalogExactLookup key={JSON.stringify(draft)} collectionName="products" disabled={busy||listBusy||imageBusy||preview} renderResult={row=>{const value=productLookupRecord(row);return <><p className="break-words text-sm font-bold">{productLookupLabel(row.data)}</p>{value?<Button disabled={busy||listBusy} onClick={()=>{if(abandon())pick(value)}}>فتح المنتج للمراجعة</Button>:<p className="text-xs text-amber-800 dark:text-amber-200">السجل بصيغة غير مدعومة للمحرر. لم يتم تغييره أو إضافة قيم بديلة.</p>}</>}}/>

      <p role="status" className="text-sm">{result.products ? sourceMessage(result.products.state):'لسه ما اتقرأتش: المنتجات.'}</p>
      <div className="flex flex-wrap gap-2"><Button onClick={()=>{if(abandon())pick()}} disabled={busy}>إضافة منتج</Button>{orderedProducts.map(row=><Button key={row.id} onClick={()=>{if(abandon())pick(productLookupRecord({id:row.id,data:row}))}} disabled={busy||!productLookupRecord({id:row.id,data:row})}><span dir="auto">{productLookupLabel(row)}{!productLookupRecord({id:row.id,data:row})?' · صيغة غير مدعومة':!row.listed?' · غير منشور':currentProductClassification(row,criteria)==='unknown'?' · محتاج مراجعة':''}</span></Button>)}</div>      <div className="mt-3 flex flex-wrap gap-2">
        {cursor&&<Button disabled={busy||listBusy} onClick={async()=>{if(listLock.current)return;listLock.current=true;const epoch=listEpoch.current;setListBusy(true);try{const page=await pageProducts(cursor);if(epoch!==listEpoch.current)return;setCursor(page.next);setPageNumber(n=>n+1);setResult(current=>({...current,products:{state:page.rows.length?'ready':'empty',value:page.rows}}));setMessage('')}catch{setMessage('الصفحة التالية ما اتحمّلتش. الصفحة الحالية ومؤشرها محفوظين، جرّب تاني.')}finally{listLock.current=false;setListBusy(false)}}}>الصفحة التالية (50 سجل)</Button>}
        <Button disabled={busy||indexDone} onClick={runIndex}>{indexDone?'الفهرسة اكتملت':indexCursor?'كمّل فهرسة السجلات':'فهرس السجلات القديمة'}</Button>
      </div>
      {readLanded(result.products?.state)&&orderedProducts.length>0&&<div className="mt-2 space-y-1"><p className="text-xs text-slate-500 dark:text-slate-400">{orderLine({ label: ATTENTION_ORDER, page: pageNumber, count: orderedProducts.length, more: !!cursor })}</p><p className="text-xs text-slate-500 dark:text-slate-400">اللي مش قادرين نفتحه للمراجعة بيظهر الأول.</p></div>}
    </Card>
    {draft.id&&<ProductHistory key={draft.id} productId={draft.id} disabled={busy}/> }
    <Card title={suggestion?'مراجعة اقتراح '+suggestion.title:draft.id?'تعديل المنتج':'سجل جديد'}>
      <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<input className={inputCls} type={key==='verifiedAt'?'date':key.endsWith('Source')||key==='source'?'url':'text'} value={draft[key]||''} onChange={event=>change({[key]:event.target.value})} disabled={busy} dir={['source','campaignSource','gtin','verifiedAt'].includes(key)?'ltr':undefined}/></label>)}
                <label className="grid gap-1 text-sm">رابط صورة المنتج / اللوجو (HTTPS اختياري)<input className={inputCls} type="url" dir="ltr" value={draft.imageUrl||''} onChange={event=>change({imageUrl:event.target.value})} disabled={busy}/></label>
        <label className="grid gap-1 text-sm">أو ارفع صورة المنتج / اللوجو من جهازك<input className="w-full min-w-0 max-w-full text-xs" type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={uploadImage}/></label>
        {imageMessage&&<p role="status" className="text-sm break-words">{imageMessage}</p>}
        {imageBusy&&<p role="status" className="text-sm">جاري تجهيز الصورة… <Button onClick={cancelImage}>إلغاء تجهيز الصورة</Button></p>}
        {draft.imageUrl&&<div className="flex items-center gap-2"><img src={draft.imageUrl} alt="معاينة صورة المنتج" className="h-12 w-12 rounded-xl border border-line bg-white object-contain p-1"/><Button onClick={()=>change({imageUrl:''})}>حذف الصورة</Button></div>}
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
        <Button disabled={busy||imageBusy} onClick={()=>{setPreview(true);setReviewed(false)}}>معاينة</Button>
        {draft.listed&&<Button disabled={busy} onClick={()=>{if(window.confirm('إخفاء المنتج مع الاحتفاظ بتاريخه؟\n الاسم: '+(draft.name||draft.nameEn||'بدون اسم')+'\n الهوية: '+draft.id+'\n التصنيف المسجل: '+(CLASSIFICATION_LABELS[draft.classification]||'غير معروف')+'\n إلغاء بدون أي تغيير.'))send('product_unpublish')}}>إيقاف عرض المنتج</Button>}
        {suggestion&&<Button disabled={busy} onClick={()=>{if(window.confirm('ترفض الاقتراح ده؟'))send('product_reject')}}>رفض الاقتراح</Button>}
      </div>
      {preview&&(normalized?<div className="mt-3 space-y-2 rounded-xl bg-paper p-3 dark:bg-night">
        <p className="break-words font-bold">{normalized.name||normalized.nameEn}</p>
        <p className="break-words text-sm"><bdi>{dmy(normalized.verifiedAt)}</bdi> · <a className="underline" href={normalized.source} target="_blank" rel="noreferrer">مصدر بيانات المنتج</a></p>
        {normalized.campaign&&<p className="break-words text-sm"><a className="underline" href={normalized.campaignSource} target="_blank" rel="noreferrer">{normalized.campaign}</a> · {normalized.reason}</p>}
        <ProductReview product={normalized} evidence={reviewEvidence||{}}/>
        <label className="flex items-start gap-2 text-sm accent-brand"><input type="checkbox" checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/> راجعت التصنيف والمصادر وحقوق الاستخدام والبدائل قبل النشر.</label>
        <Button variant="primary" disabled={busy||imageBusy||!reviewed||criteria===undefined} onClick={()=>send('product_publish')}>اعتماد ونشر</Button>
      </div>:<p className="mt-2 text-sm" role="alert">راجع الاسم والمصدر والتاريخ والباركود. التصنيف المؤكد محتاج حملة ومصدر وسبب.</p>)}
      {message&&<p className="mt-2 text-sm" role="status">{message}</p>}
    </Card>
    <BarcodeMissesPanel canClearWatchers={canClearWatchers} focus={focus}/>
  </div>
}

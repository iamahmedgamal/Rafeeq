import { batchCollisions } from './operationsBrief.js'
import {requireMetricCount} from './metricCounts'
import { confirmAction } from './confirmAction'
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
import { currentProductClassification, normalizeProduct, productBlockers, productEvidence, productCriteria, PRODUCT_CATEGORIES, PRODUCT_REVIEW_DIMENSIONS } from '../utils/products'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { productReviewBatch, PRODUCT_REVIEW_LEADS } from '../utils/productReviewBatch'
import { arDate } from '../utils/dateFormat.js'
import { orderByPriority, orderLine, ATTENTION_ORDER } from './listOrder'
import { adminText, adminDir } from './adminI18n'

const fields = {name:'اسم عربي',nameEn:'اسم إنجليزي',gtin:'الباركود',brand:'العلامة التجارية',parent:'الشركة الأم',origin:'بلد المنشأ',manufacture:'بلد التصنيع',ownership:'بلد الملكية',source:'مصدر بيانات المنتج HTTPS',verifiedAt:'تاريخ التحقق',campaign:'الحملة أو قائمة الحملات المراجعة',campaignSource:'مصدر الحملة HTTPS',reason:'السبب أو نطاق المراجعة'}
// A count in a sentence is a claim about a read: it prints only when the read landed.
const readLanded=state=>state==='ready'||state==='empty'
const CLASSIFICATION_LABELS={unknown:'معندناش معلومات كفاية',reviewed:'غير مدرج ضمن الحملات المراجعة',listed:'مدرج ضمن حملة موثقة'}
const clean = () => ({classification:'unknown',alternatives:[]})

export default function AdminProducts({ canSetCriteria=false, canClearWatchers = false, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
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
  const [criteria,setCriteria]=useState(undefined),[criteriaState,setCriteriaState]=useState('loading')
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
  // Async and returning a real boolean (25 Dec 2026): the dashboard's dialog replaces window.confirm, whose buttons
  // come from the browser's language. busy still answers no without asking.
  const abandon=async()=>{if(busy)return false;if(!dirty)return true;return await confirmAction({message: at('فيه مسودة منتج أو دفعة غير محفوظة. تتجاهلها؟')})}
  const pageProducts=async(after=null)=>{
    const page=await getDocsFromServer(query(collection(db,'products'),orderBy(documentId()),...(after?[startAfter(after)]:[]),limit(51)))
    return {next:page.size>50?page.docs[49]:null,rows:page.docs.slice(0,50).map(row=>({...row.data(),id:row.id}))}
  }
  const loadCriteria=async()=>{
    setCriteriaState('loading')
    try{
      const snap=await getDocFromServer(doc(db,'settings','productCriteria'))
      const current=snap.exists()?productCriteria(snap.data()):null
      if(snap.exists()&&!current)throw new Error('invalid')
      setCriteria(current);setCandidateCriteria(current?.required||['campaign']);setCriteriaState('ready')
    }catch{setCriteria(undefined);setCriteriaState('error');setMessage(at('معايير التصنيف ما اتحمّلتش.'))}
  }
  const runIndex=async()=>{
    setBusy(true)
    try{
      const result=await adminApi('/api/account',{action:'product_reindex',cursor:indexCursor})
      if(!result.ok){setMessage(result.error);return}
      setIndexCursor(result.next||'');setIndexDone(!result.next)
      setMessage(at('سجلات اتحدّثت في الدفعة دي: {updated}.',{updated:result.updated})+at(result.next?' كمّل الدفعة التالية.':' خلصت الفهرسة.'))
    }finally{setBusy(false)}
  }
  const publishCriteria=async()=>{
    if(criteria===undefined||!window.confirm(at('تغيير المعايير هيخلّي التصنيفات الحالية محتاجة مراجعة. تنشر النسخة؟')))return
    setBusy(true)
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'productCriteria',baseVersion:criteria?.version||'',value:{required:candidateCriteria}})
      if(result.ok)await loadCriteria()
      setMessage(result.ok?(result.version?at('المعايير الجديدة اتنشرت. معرّف النسخة: {version}.',{version:result.version}):at('المعايير الجديدة اتنشرت.')):result.error)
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
    }catch{if(epoch===pendingEpoch.current){setMessage(at('دفعة اقتراحات الرادار ما اتحمّلتش. السجلات السابقة والمؤشر محفوظين، جرّب تاني.'));setResult(current=>({...current,pending:current.pending||{state:'error',value:[]}}))}}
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
      setDraft(value=>({...value,imageUrl}));setImageMessage(at('الصورة جاهزة للمعاينة. لسه ما اتنشرتش.'))
    }catch(error){
      if(epoch!==imageEpoch.current)return
      setImageMessage(error.message==='file'?at('اختار صورة JPG أو PNG أو WebP أو GIF، أكبر من صفر وبحد أقصى 10 ميجابايت. الصورة السابقة محفوظة.'):error.message==='dimensions'?at('أبعاد الصورة كبيرة جدًا. الحد 8192 لكل ضلع و 32 مليون بكسل. الصورة السابقة محفوظة.'):at('الصورة ما اتحمّلتش. اتأكد من الملف وجرّب تاني. الصورة السابقة محفوظة.'))
    }finally{if(epoch===imageEpoch.current){imageRequest.current=null;setImageBusy(false)}}
  }
  const openSuggestion = async row => {
    if(!(await abandon()))return
    setBusy(true);setMessage('')
    try {
      const id = row.productId || row.gtin
      const snap = id ? await getDocFromServer(doc(db,'products',id)) : null
      if (snap?.exists()) pick({...snap.data(),id:snap.id},row)
      else if (row.productId) setMessage(at('المنتج المرتبط بالاقتراح مش موجود.'))
      else pick({...clean(),name:row.title,source:row.sourceUrl||'',gtin:row.gtin||'',imageUrl:row.imageUrl||''},row)
    } catch { setMessage(at('المنتج المرتبط بالاقتراح ما اتحمّلش.')) }
    finally { setBusy(false) }
  }
  const send = async action => {
    if (busy||imageBusy) return
    setBusy(true);setMessage('')
    try {
      const response = await adminApi('/api/account',{action,value:{...normalizeProduct(draft),evidence:draft.evidence},criteriaVersion:criteria?.version||'',id:draft.id,revision:draft.revision,suggestionId:action==='product_unpublish'?'':sourceId,reviewed})
      if (response.ok) { pick(); await refresh() }
      setMessage(response.ok?at('تم تسجيل قرار المراجعة.'):response.error)
    } finally { setBusy(false) }
  }
  const normalized = normalizeProduct(draft)
  const reviewEvidence=normalized&&criteria&&normalized.classification!=='unknown'?productEvidence({...draft.evidence,campaign:{reason:normalized.reason,source:normalized.campaignSource,date:normalized.verifiedAt}},criteria.required):{}
  const inspectBatch=()=>{
    try{
      const input=JSON.parse(batchText)
      const duplicates=batchCollisions(input)
      if(duplicates.length){
        setBatchPreview(null)
        setMessage(at('نفس الباركود متكرر في الصفوف {rows}. راجعهم قبل الحفظ.',{rows:duplicates.map(indices=>indices.join(', ')).join(' / ')}))
        return
      }
      const rows=productReviewBatch(input)
      if(rows){setBatchPreview(rows);setMessage('');return}
    }catch{}
    setBatchPreview(null);setMessage(at('راجع صيغة JSON وعناوين المصادر. الحد 60 سجل.'))
  }
  const stageBatch=async()=>{
    if(!batchPreview||busy)return
    setBusy(true)
    try{
      const response=await adminApi('/api/account',{action:'product_stage_batch',value:batchPreview})
      if(response.ok){setBatchText('');setBatchPreview(null);await refresh()}
      setMessage(response.ok?at('اتحفظ {staged} سجل في الرادار للمراجعة.',{staged:response.staged}):response.error)
    }finally{setBusy(false)}
  }
  const products = result.products?.value || []
  // سجلات المنتجات مفيش عليها حقل status، فالمستني هنا هو اللي مش قادرين نفتحه للمراجعة أصلاً.
  const orderedProducts = orderByPriority(products, {
    statusOf: row => (productLookupRecord({ id: row.id, data: row }) ? 'ready' : 'needs_attention'),
    ranks: { needs_attention: 0, ready: 1 }
  })
  const suggestions = (result.pending?.value || []).filter(row=>row.status==='pending')
  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('دليل المنتجات')} subtitle={at('انشر السجلات بعد مراجعة المصدر والترخيص. الإيقاف العام للنشر في التحكم المباشر.')} actions={<Button disabled={busy||pendingBusy||listBusy} onClick={async()=>{if(await abandon()){pick();setBatchText('');setBatchPreview(null);refresh();loadCriteria()}}}>{at('تحديث')}</Button>}/>
    <p role="status" className="text-sm">{at('منشور من اللوحة (تعديلات فوق الدليل المدمج): {published} · قيد المراجعة: {pending}',{published:result.publishedCount?.value??at(sourceMessage(result.publishedCount?.state||'loading')),pending:result.pendingCount?.value??at(sourceMessage(result.pendingCount?.state||'loading'))})}</p>
    {result.publishedCount?.value===0&&<p className="rounded-xl border border-line p-3 text-sm dark:border-night-line">{at('مفيش تعديلات منشورة من اللوحة لسه. ده مش معناه إن الدليل فاضي: الدليل المدمج في التطبيق شغال زي ما هو. لو عايز تضيف أو تصحح سجل، افتح سجل جديد أو راجع اقتراح من الرادار، سجّل المصدر وتاريخ المراجعة، وانشر من هنا.')}</p>}
    <Card title={at('استيراد دفعة للمراجعة')}>
      <div className="space-y-2">
        <label className="grid gap-1 text-sm">{at('سجلات JSON')}<textarea dir="ltr" rows={4} maxLength={16000} className={inputCls} value={batchText} onChange={event=>{setBatchText(event.target.value);setBatchPreview(null)}}/></label>
        <div className="flex flex-wrap gap-2"><Button onClick={()=>{if(!batchText.trim()||window.confirm(at('تستبدل مسودة الدفعة بالمراجع المرشحة؟'))){setBatchText(JSON.stringify(PRODUCT_REVIEW_LEADS,null,2));setBatchPreview(null)}}}>{at('حمّل مراجع البحث المرشحة')}</Button><Button onClick={inspectBatch}>{at('معاينة الدفعة')}</Button><Button disabled={busy||!batchPreview} onClick={stageBatch}>{at('حفظ في الرادار')}</Button></div>
        {batchPreview&&<ul className="space-y-1">{batchPreview.map(row=><li key={row.key} className="break-words text-sm">{row.name} · <a href={row.source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">{at('المصدر المرشح')}</a></li>)}</ul>}
      </div>
    </Card>
    {canSetCriteria&&<Card title={at('معايير التصنيف')}>
      <p className="text-sm">{at('كل معيار محدد محتاج مصدر وتاريخ وسبب. إدراج منتج في حملة محتاج دليل من الحملة نفسها؛ بلد أو جنسية الشركة وحدها مش سبب للإدراج.')}</p>
      {criteriaState!=='ready'&&<p role={criteriaState==='error'?'alert':'status'} className="mt-2 text-sm font-semibold">{criteriaState==='error'?at('معايير التصنيف ما اتحمّلتش.'):at('معايير التصنيف')+': '+at('لسه ما اتقرأتش')}</p>}
      <div className="my-3 flex flex-wrap gap-3">{Object.entries(PRODUCT_REVIEW_DIMENSIONS).map(([key,label])=><label key={key} className="flex min-h-11 items-center gap-1 text-sm">
        <input type="checkbox" className="accent-brand" checked={candidateCriteria.includes(key)} disabled={key==='campaign'||busy} aria-describedby={key==='campaign'?'product-criteria-campaign-reason':undefined} onChange={event=>setCandidateCriteria(value=>event.target.checked?[...value,key]:value.filter(item=>item!==key))}/>{at(label)}
      </label>)}</div>
      <p id="product-criteria-campaign-reason" className="text-xs leading-6">{at('«الحملات المعلنة» إلزامي: التصنيف ما بيتحسبش من غير دليل من الحملة نفسها، فالمعيار ده ثابت ومش بيتشال.')}</p>
      <Button disabled={busy||criteria===undefined} onClick={publishCriteria}>{at('نشر المعايير وإعادة السجلات للمراجعة')}</Button>
    </Card>}
    <Card title={at('اقتراحات الرادار')}><p className="text-xs" title={at('ترتيب ثابت بالهوية، 50 في الدفعة، مش الأحدث. الدفعات قراءة متغيرة مش لقطة ثابتة، وتحديث القائمة بيرجع لأول دفعة. العدد فوق من الخادم مستقل عن الدفعات المحمّلة.')}>{readLanded(result.pending?.state)?at('محمّل {count} اقتراح.',{count:suggestions.length}):at('عدد الاقتراحات المحمّلة مش معروف لأن القراءة ما اكتملتش.')}</p>
      <p role="status" className="text-sm">{result.pending ? at(sourceMessage(result.pending.state)) || (!suggestions.length?at('مفيش اقتراحات مستنية المراجعة ضمن النتائج.'):''):at('لسه ما اتقرأتش: اقتراحات الرادار.')}</p>
      <ul className="space-y-2">{suggestions.map(row=><li key={row.id} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 break-words font-bold">{row.title}</span>
        {row.notes&&<p className="basis-full whitespace-pre-wrap break-words text-xs text-slate-600 dark:text-slate-300" dir="auto">{row.notes}</p>}
        {row.sourceUrl&&<a className="inline-flex min-h-11 items-center text-brand underline dark:text-mint" href={row.sourceUrl} target="_blank" rel="noreferrer">{at('مصدر الاقتراح')}</a>}
        <Button disabled={busy} onClick={()=>openSuggestion(row)}>{at('مراجعة الاقتراح')}</Button>
      </li>)}</ul>
      {pendingBusy&&<p role="status">{at('جاري تحميل دفعة الاقتراحات…')}</p>}{pendingMore&&<Button disabled={busy||pendingBusy} onClick={()=>pageSuggestions(true)}>{at('تحميل 50 اقتراح منتج آخر')}</Button>}
    </Card>
    <Card title={at('السجلات')}>
      <p className="text-xs leading-6">{at('50 سجل بالهوية في الصفحة، مش ترتيب الأحدث. الصفحة الحالية {page}، {loaded} العدد المنشور فوق مستقل عن الصفحة. التحديث بيرجع لأول صفحة، ومش معناه إنك شفت كل الدليل.',{page:pageNumber,loaded:readLanded(result.products?.state)?at('محمّل فيها {count} سجل فقط.',{count:products.length}):at('وعدد السجلات المحمّلة فيها مش معروف لأن القراءة ما اكتملتش.')})}</p>
      <CatalogExactLookup lang={lang} key={JSON.stringify(draft)} collectionName="products" disabled={busy||listBusy||imageBusy||preview} renderResult={row=>{const value=productLookupRecord(row);return <><p className="break-words text-sm font-bold">{at(productLookupLabel(row.data))}</p>{value?<Button disabled={busy||listBusy} onClick={async()=>{if(await abandon())pick(value)}}>{at('فتح المنتج للمراجعة')}</Button>:<p className="text-xs text-amber-800 dark:text-amber-200">{at('السجل بصيغة غير مدعومة للمحرر. لم يتم تغييره أو إضافة قيم بديلة.')}</p>}</>}}/>

      <p role="status" className="text-sm">{result.products ? at(sourceMessage(result.products.state)):at('لسه ما اتقرأتش: المنتجات.')}</p>
      <div className="flex flex-wrap gap-2"><Button onClick={async()=>{if(await abandon())pick()}} disabled={busy}>{at('إضافة منتج')}</Button>{orderedProducts.map(row=><Button key={row.id} onClick={async()=>{if(await abandon())pick(productLookupRecord({id:row.id,data:row}))}} disabled={busy||!productLookupRecord({id:row.id,data:row})}><span dir="auto">{at(productLookupLabel(row))}{!productLookupRecord({id:row.id,data:row})?at(' · صيغة غير مدعومة'):!row.listed?at(' · غير منشور'):currentProductClassification(row,criteria)==='unknown'?at(' · محتاج مراجعة'):''}</span></Button>)}</div>      <div className="mt-3 flex flex-wrap gap-2">
        {cursor&&<Button disabled={busy||listBusy} onClick={async()=>{if(listLock.current)return;listLock.current=true;const epoch=listEpoch.current;setListBusy(true);try{const page=await pageProducts(cursor);if(epoch!==listEpoch.current)return;setCursor(page.next);setPageNumber(n=>n+1);setResult(current=>({...current,products:{state:page.rows.length?'ready':'empty',value:page.rows}}));setMessage('')}catch{setMessage(at('الصفحة التالية ما اتحمّلتش. الصفحة الحالية ومؤشرها محفوظين، جرّب تاني.'))}finally{listLock.current=false;setListBusy(false)}}}>{at('الصفحة التالية (50 سجل)')}</Button>}
        <Button disabled={busy||indexDone} onClick={runIndex}>{indexDone?at('الفهرسة اكتملت'):indexCursor?at('كمّل فهرسة السجلات'):at('فهرس السجلات القديمة')}</Button>
      </div>
      {readLanded(result.products?.state)&&orderedProducts.length>0&&<div className="mt-2 space-y-1"><p className="text-xs text-slate-500 dark:text-slate-400">{orderLine({ label: ATTENTION_ORDER, page: pageNumber, count: orderedProducts.length, more: !!cursor, lang })}</p><p className="text-xs text-slate-500 dark:text-slate-400">{at('اللي مش قادرين نفتحه للمراجعة بيظهر الأول.')}</p></div>}
    </Card>
    {draft.id&&<ProductHistory lang={lang} key={draft.id} productId={draft.id} disabled={busy}/> }
    <Card title={suggestion?at('مراجعة اقتراح {title}',{title:suggestion.title}):draft.id?at('تعديل المنتج'):at('سجل جديد')}>
      <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{at(label)}<input className={inputCls} type={key==='verifiedAt'?'date':key.endsWith('Source')||key==='source'?'url':'text'} value={draft[key]||''} onChange={event=>change({[key]:event.target.value})} disabled={busy} dir={['source','campaignSource','gtin','verifiedAt','nameEn'].includes(key)?'ltr':undefined}/></label>)}
                <label className="grid gap-1 text-sm">{at('رابط صورة المنتج / اللوجو (HTTPS اختياري)')}<input className={inputCls} type="url" dir="ltr" value={draft.imageUrl||''} onChange={event=>change({imageUrl:event.target.value})} disabled={busy}/></label>
        <label className="grid gap-1 text-sm">{at('أو ارفع صورة المنتج / اللوجو من جهازك')}<input className="min-h-11 w-full min-w-0 max-w-full text-xs" type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={uploadImage}/></label>
        {imageMessage&&<p role="status" className="text-sm break-words">{imageMessage}</p>}
        {imageBusy&&<p role="status" className="text-sm">{at('جاري تجهيز الصورة…')} <Button onClick={cancelImage}>{at('إلغاء تجهيز الصورة')}</Button></p>}
        {draft.imageUrl&&<div className="flex items-center gap-2"><img src={draft.imageUrl} alt={at('معاينة صورة المنتج')} className="h-12 w-12 rounded-xl border border-line bg-white object-contain p-1"/><Button disabled={busy} onClick={()=>{if(window.confirm(at('حذف الصورة')+'\n'+draft.imageUrl))change({imageUrl:''})}}>{at('حذف الصورة')}</Button></div>}
        <label className="grid gap-1 text-sm">{at('الفئة')}<select className={inputCls} disabled={busy} value={draft.category||''} onChange={event=>change({category:event.target.value})}><option value="">{at('بدون فئة')}</option>{Object.entries(PRODUCT_CATEGORIES).map(([id,[name]])=><option value={id} key={id}>{at(name)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{at('أسماء بديلة للبحث (افصل بفاصلة)')}<input className={inputCls} disabled={busy} maxLength={360} value={(draft.aliases||[]).join(at('،'))} onChange={event=>change({aliases:event.target.value.split(/[,،]/)})}/></label>
        <label className="grid gap-1 text-sm">{at('التصنيف')}<select className={inputCls} disabled={busy} value={draft.classification} onChange={event=>change({classification:event.target.value})}><option value="unknown">{at('معندناش معلومات كفاية لتحديد موقفه')}</option><option value="reviewed">{at('غير مدرج ضمن الحملات المراجعة')}</option><option value="listed">{at('مدرج ضمن حملة موثقة')}</option></select></label>
      </div>
      {draft.classification!=='unknown'&&criteria?.required.filter(key=>key!=='campaign').map(key=><fieldset key={key} className="mt-3 grid gap-1 rounded-lg border border-line p-2 sm:grid-cols-3 dark:border-night-line">
        <legend>{at(PRODUCT_REVIEW_DIMENSIONS[key])}</legend>
        {Object.entries({reason:'نتيجة المراجعة وسببها',source:'رابط المصدر',date:'تاريخ التحقق'}).map(([field,label])=><label key={field}>{at(label)}
          <input className={inputCls} disabled={busy} dir={field==='source'||field==='date'?'ltr':undefined} type={field==='date'?'date':field==='source'?'url':'text'} value={draft.evidence?.[key]?.[field]||''}
            onChange={event=>change({evidence:{...draft.evidence,[key]:{...draft.evidence?.[key],[field]:event.target.value}}})}/>
        </label>)}
      </fieldset>)}
      <div className="mt-4 space-y-2">
        {draft.alternatives.map((item,index)=><div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          {['name','source','reason'].map(key=><input key={key} disabled={busy} dir={key==='source'?'ltr':undefined} aria-label={key==='name'?at('اسم البديل'):key==='reason'?at('سبب الترشيح'):at('مصدر البديل')} placeholder={key==='name'?at('اسم البديل'):key==='reason'?at('سبب الترشيح'):at('رابط المصدر')} className={inputCls} value={item[key]||''} onChange={event=>change({alternatives:draft.alternatives.map((entry,i)=>i===index?{...entry,[key]:event.target.value}:entry)})}/>)}
          <Button disabled={busy} onClick={()=>{const item=draft.alternatives[index];if(![item.name,item.source,item.reason].some(v=>String(v||'').trim())||window.confirm(at('حذف البديل')+(item.name?'\n'+item.name:'')))change({alternatives:draft.alternatives.filter((_,i)=>i!==index)})}}>{at('حذف البديل')}</Button>
        </div>)}
        {draft.alternatives.length<5&&<Button disabled={busy} onClick={()=>change({alternatives:[...draft.alternatives,{name:'',source:''}]})}>{at('أضف بديل')}</Button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={busy||imageBusy} onClick={()=>{setPreview(true);setReviewed(false)}}>{at('معاينة')}</Button>
        {draft.listed&&<Button disabled={busy} onClick={()=>{if(window.confirm(at('إخفاء المنتج مع الاحتفاظ بتاريخه؟\n الاسم: {name}\n الهوية: {id}\n التصنيف المسجل: {classification}\n إلغاء بدون أي تغيير.',{name:draft.name||draft.nameEn||at('بدون اسم'),id:draft.id,classification:CLASSIFICATION_LABELS[draft.classification]?at(CLASSIFICATION_LABELS[draft.classification]):at('غير معروف')})))send('product_unpublish')}}>{at('إيقاف عرض المنتج')}</Button>}
        {suggestion&&<Button disabled={busy} onClick={()=>{if(window.confirm(at('مراجعة اقتراح {title}',{title:suggestion.title})+'\n'+at('ترفض الاقتراح ده؟')))send('product_reject')}}>{at('رفض الاقتراح')}</Button>}
      </div>
      {preview&&(normalized?<div className="mt-3 space-y-2 rounded-xl bg-paper p-3 dark:bg-night">
        <p className="break-words font-bold">{normalized.name||normalized.nameEn}</p>
        <p className="break-words text-sm"><bdi>{arDate(normalized.verifiedAt, lang)}</bdi> · <a className="inline-flex min-h-11 items-center underline" href={normalized.source} target="_blank" rel="noreferrer">{at('مصدر بيانات المنتج')}</a></p>
        {normalized.campaign&&<p className="break-words text-sm"><a className="inline-flex min-h-11 items-center underline" href={normalized.campaignSource} target="_blank" rel="noreferrer">{normalized.campaign}</a> · {normalized.reason}</p>}
        <ProductReview product={normalized} evidence={reviewEvidence||{}} lang={lang}/>
        <label className="flex min-h-11 items-center gap-2 text-sm accent-brand"><input type="checkbox" checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/> {at('راجعت التصنيف والمصادر وحقوق الاستخدام والبدائل قبل النشر.')}</label>
        {criteriaState!=='ready'&&<p role={criteriaState==='error'?'alert':'status'} className="text-sm font-semibold">{criteriaState==='error'?at('معايير التصنيف ما اتحمّلتش.'):at('معايير التصنيف')+': '+at('لسه ما اتقرأتش')}</p>}
        <Button variant="primary" disabled={busy||imageBusy||!reviewed||criteria===undefined} onClick={()=>send('product_publish')}>{at('اعتماد ونشر')}</Button>
      </div>:<div className="mt-2 text-sm" role="alert">
          {/* The preview refused the record. It says which fields it refused it for, by the names the form uses, so
              nobody has to hunt through 25 inputs for the one that is empty (19 Dec, fresh-admin walkthrough). */}
          {(()=>{const missing=productBlockers(draft);return missing.length
            ? <p>{at('مش هينفع يتنشر لسه. ناقص: {list}.', { list: missing.join(' · ') })}</p>
            : <p>{at('راجع الاسم والمصدر والتاريخ والباركود. التصنيف المؤكد محتاج حملة ومصدر وسبب.')}</p>})()}
        </div>)}
      {message&&<p className="mt-2 text-sm" role="status">{message}</p>}
    </Card>
    <BarcodeMissesPanel canClearWatchers={canClearWatchers} lang={lang}/>
  </div>
}

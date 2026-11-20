import { useEffect, useState } from 'react'
import { collection, getDocsFromServer, limit, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { normalizeProduct } from '../utils/products'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'
import { readAdminSource, sourceMessage } from './sourceStatus'

const fields = {name:'اسم عربي',nameEn:'اسم إنجليزي',gtin:'الباركود',brand:'العلامة التجارية',parent:'الشركة الأم',origin:'بلد المنشأ',manufacture:'بلد التصنيع',ownership:'بلد الملكية',source:'مصدر بيانات المنتج HTTPS',verifiedAt:'تاريخ التحقق',campaign:'الحملة أو قائمة الحملات المراجعة',campaignSource:'مصدر الحملة HTTPS',reason:'السبب أو نطاق المراجعة'}
const clean = () => ({classification:'unknown',alternatives:[]})

export default function AdminProducts() {
  const [draft,setDraft] = useState(clean)
  const [result,setResult] = useState({})
  const [suggestion,setSuggestion] = useState(null)
  const [sourceId,setSourceId] = useState('')
  const [preview,setPreview] = useState(false)
  const [reviewed,setReviewed] = useState(false)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const refresh = async () => {
    setResult({})
    const load = (ref,cap) => async () => (await getDocsFromServer(query(ref,limit(cap)))).docs.map(row=>({...row.data(),id:row.id}))
    const [products,pending] = await Promise.all([
      readAdminSource(load(collection(db,'products'),100)),
      readAdminSource(load(query(collection(db,'radarQueue'),where('productCandidate','==',true)),100))
    ])
    setResult({products,pending})
  }
  useEffect(()=>{refresh()},[])
  const change = patch => {
    setDraft(value=>({...value,...patch}))
    setPreview(false)
    setReviewed(false)
  }
  const pick = (record = clean(), candidate = null) => {
    setDraft(record);setSuggestion(candidate);setSourceId(candidate?.id || '');setPreview(false);setReviewed(false);setMessage('')
  }
  const send = async action => {
    if (busy) return
    setBusy(true);setMessage('')
    try {
      const response = await adminApi('/api/account',{action,value:normalizeProduct(draft),id:draft.id,revision:draft.revision,suggestionId:action==='product_unpublish'?'':sourceId,reviewed})
      if (response.ok) { pick(); await refresh() }
      setMessage(response.ok?'تم تسجيل قرار المراجعة.':response.error)
    } finally { setBusy(false) }
  }
  const normalized = normalizeProduct(draft)
  const products = result.products?.value || []
  const suggestions = (result.pending?.value || []).filter(row=>row.status==='pending')
  return <div className="space-y-4">
    <PageHeader title="دليل المنتجات والبدائل" subtitle="انشر السجلات بعد مراجعة المصدر والترخيص. الإيقاف العام للنشر في التحكم المباشر." actions={<Button onClick={refresh}>تحديث</Button>}/>
    <Card title="اقتراحات Radar">
      <p role="status" className="text-sm">{result.pending ? sourceMessage(result.pending.state) || (!suggestions.length?'مفيش اقتراحات مستنية المراجعة ضمن النتائج.':''):'جاري التحميل…'}</p>
      <ul className="space-y-2">{suggestions.map(row=><li key={row.id} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="min-w-0 break-words font-bold">{row.title}</span>
        <a className="text-brand underline dark:text-mint" href={row.sourceUrl} target="_blank" rel="noreferrer">مصدر الاقتراح</a>
        <Button disabled={busy} onClick={()=>{const current=products.find(product=>product.id===row.productId||product.id===row.gtin);pick(current||{...clean(),name:row.title,source:row.sourceUrl,gtin:row.gtin},row)}}>مراجعة الاقتراح</Button>
      </li>)}</ul>
    </Card>
    <Card title="السجلات">
      <p role="status" className="text-sm">{result.products ? sourceMessage(result.products.state):'جاري التحميل…'}</p>
      <div className="flex flex-wrap gap-2"><Button onClick={()=>pick()} disabled={busy}>إضافة منتج</Button>{products.map(row=><Button key={row.id} onClick={()=>pick(row)} disabled={busy}><span dir="auto">{row.name||row.nameEn}{!row.listed?' · غير منشور':''}</span></Button>)}</div>
    </Card>
    <Card title={suggestion?'مراجعة اقتراح '+suggestion.title:draft.id?'تعديل المنتج':'سجل جديد'}>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<input className={inputCls} type={key==='verifiedAt'?'date':key.endsWith('Source')||key==='source'?'url':'text'} value={draft[key]||''} onChange={event=>change({[key]:event.target.value})} disabled={busy} dir={['source','campaignSource','gtin','verifiedAt'].includes(key)?'ltr':undefined}/></label>)}
        <label className="grid gap-1 text-sm">التصنيف<select className={inputCls} value={draft.classification} onChange={event=>change({classification:event.target.value})}><option value="unknown">غير مؤكد أو قيد المراجعة</option><option value="reviewed">غير مدرج ضمن الحملات المراجعة</option><option value="listed">مدرج ضمن حملة موثقة</option></select></label>
      </div>
      <div className="mt-4 space-y-2">
        {draft.alternatives.map((item,index)=><div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          {['name','source'].map(key=><input key={key} aria-label={key==='name'?'اسم البديل':'مصدر البديل'} placeholder={key==='name'?'اسم البديل':'رابط المصدر'} className={inputCls} value={item[key]} onChange={event=>change({alternatives:draft.alternatives.map((entry,i)=>i===index?{...entry,[key]:event.target.value}:entry)})}/>)}
          <Button onClick={()=>change({alternatives:draft.alternatives.filter((_,i)=>i!==index)})}>حذف البديل</Button>
        </div>)}
        {draft.alternatives.length<5&&<Button onClick={()=>change({alternatives:[...draft.alternatives,{name:'',source:''}]})}>أضف بديل</Button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={()=>{setPreview(true);setReviewed(false)}}>معاينة</Button>
        {draft.listed&&<Button disabled={busy} onClick={()=>{if(window.confirm('إخفاء المنتج مع الاحتفاظ بتاريخه؟'))send('product_unpublish')}}>إيقاف عرض المنتج</Button>}
        {suggestion&&<Button disabled={busy} onClick={()=>{if(window.confirm('ترفض الاقتراح ده؟'))send('product_reject')}}>رفض الاقتراح</Button>}
      </div>
      {preview&&(normalized?<div className="mt-3 space-y-2 rounded-xl bg-paper p-3 dark:bg-night">
        <p className="break-words font-bold">{normalized.name||normalized.nameEn}</p>
        <p className="break-words text-sm"><bdi>{normalized.verifiedAt}</bdi> · <a className="underline" href={normalized.source} target="_blank" rel="noreferrer">مصدر بيانات المنتج</a></p>
        {normalized.campaign&&<p className="break-words text-sm"><a className="underline" href={normalized.campaignSource} target="_blank" rel="noreferrer">{normalized.campaign}</a> · {normalized.reason}</p>}
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/> راجعت التصنيف والمصادر وحقوق الاستخدام والبدائل قبل النشر.</label>
        <Button variant="primary" disabled={busy||!reviewed} onClick={()=>send('product_publish')}>اعتماد ونشر</Button>
      </div>:<p className="mt-2 text-sm" role="alert">راجع الاسم والمصدر والتاريخ والباركود. التصنيف المؤكد محتاج حملة ومصدر وسبب.</p>)}
      {message&&<p className="mt-2 text-sm" role="status">{message}</p>}
    </Card>
  </div>
}

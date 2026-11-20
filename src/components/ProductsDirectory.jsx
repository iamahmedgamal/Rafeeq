import { useEffect, useRef, useState } from 'react'
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { Camera, ExternalLink, Search } from 'lucide-react'
import { auth, db } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { codeFromScan, currentProductClassification, PRODUCT_REVIEW_DIMENSIONS, PRODUCT_SEARCH_MAX, productCriteria, productSearchText } from '../utils/products'

import { usePublishedConfig } from '../utils/publishedConfig'

const input = 'min-w-0 w-full rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night'
const action = 'rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white disabled:opacity-50'
const label = {
  listed: ['مدرج ضمن الحملة المذكورة', 'Listed by the named campaign', 'bg-rose-100 text-rose-900'],
  reviewed: ['غير مدرج ضمن الحملات اللي اتراجعت', 'Not listed by the reviewed campaigns', 'bg-emerald-100 text-emerald-900'],
  unknown: ['غير مؤكد أو قيد المراجعة', 'Unconfirmed or under review', 'bg-amber-100 text-amber-900']
}
const link = 'inline-flex items-center gap-1 break-words font-bold text-brand underline dark:text-mint'

export default function ProductsDirectory({ lang = 'ar', title }) {
  const en = lang === 'en'
  const criteria=usePublishedConfig('productCriteria',productCriteria)
  const tr = (ar, english) => en ? english : ar
  const [search, setSearch] = useState('')
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(null)
  const [reload, setReload] = useState(0)
  const [match, setMatch] = useState(undefined)
  const [state, setState] = useState('loading')
  const [scanMessage, setScanMessage] = useState('')
  const [history, setHistory] = useState(null)
  const [showSuggest, setShowSuggest] = useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef(null)
  const size = 25
  const exact = codeFromScan(search)
  const term = productSearchText(search)
  const termRef = useRef('')
  termRef.current = exact || term
  const fetchPage = async (after = null) => {
    const filters = [where('listed', '==', true)]
    if (term) filters.push(where('searchKeys','array-contains',term))
    const cursor = after ? [startAfter(after)] : []
    return getDocsFromServer(query(collection(db,'products'), ...filters, orderBy(documentId()), ...cursor, limit(size+1)))
  }
  const applyPage = (result, append) => {
    const docs=result.docs.slice(0,size)
    const rows=docs.map(row=>({...row.data(),id:row.id}))
    setRecords(previous=>append?[...previous,...rows]:rows)
    setPage(result.docs.length>size ? docs.at(-1) : null)
    setState('ready')
  }
  useEffect(() => {
    let current = true
    setRecords([]);setPage(null)
    setState(exact||term.length===1?'ready':'loading')
    if (exact||term.length===1) return
    const timer = setTimeout(() => {
      fetchPage().then(result=>{if(current)applyPage(result,false)})
        .catch(error=>{if(current)setState(error.code==='failed-precondition'?'index':error.code==='permission-denied'?'denied':'error')})
    }, term?250:0)
    return () => { current = false;clearTimeout(timer) }
  }, [term, exact, reload])
  const more=async()=>{
    if(!page||state==='loadingMore')return
    setState('loadingMore')
    try{
      const result=await fetchPage(page)
      if(termRef.current===term)applyPage(result,true)
    }catch{if(termRef.current===term)setState('errorMore')}
  }
  useEffect(() => {
    let current = true
    setMatch(undefined)
    if (exact) getDocFromServer(doc(db, 'products', exact)).then(result => {
      if (current) setMatch(result.exists() && result.data().listed === true ? { ...result.data(), id:result.id } : null)
    }).catch(error => { if (current) setMatch(error.code === 'permission-denied' ? null : false) })
    return () => { current = false }
  }, [exact,reload])
  const visible = exact ? (match ? [match] : []) : records
  const scan = async event => {
    const image = event.target.files?.[0]
    event.target.value = ''
    if (!image) return
    let bitmap
    try {
      if (image.size > 12 * 1024 * 1024) throw new Error('large image')
      const formats = (await globalThis.BarcodeDetector.getSupportedFormats()).filter(format => ['ean_8','ean_13','upc_a','upc_e','qr_code'].includes(format))
      if (!formats.length) throw new Error('unsupported')
      bitmap = await createImageBitmap(image)
      const rows = await new globalThis.BarcodeDetector({ formats }).detect(bitmap)
      const code = rows.map(row => codeFromScan(row.rawValue)).find(Boolean)
      if (!code) throw new Error('missing')
      setSearch(code); setScanMessage('')
    } catch { setScanMessage(tr('الباركود ما اتقراش. جرّب صورة أوضح أو اكتب الرقم.', 'Could not read the barcode. Try a clearer photo or enter the digits.')) }
    finally { bitmap?.close() }
  }
  const loadHistory = async id => {
    setHistory({ id, state:'loading', rows:[] })
    try {
      const result = await getDocsFromServer(query(collection(db, 'products', id, 'history'), where('listed','==',true), limit(40)))
      setHistory(current => current?.id === id ? { id, state:'ready', rows:result.docs.map(row => row.data()).sort((a,b)=>b.at.localeCompare(a.at)) } : current)
    } catch { setHistory(current => current?.id === id ? { id, state:'error', rows:[] } : current) }
  }
  const suggest = async event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const user = auth.currentUser
    if (!user?.emailVerified) { setStatus(tr('سجّل الدخول بحساب ببريد مؤكد عشان تبعت الاقتراح.', 'Sign in with a verified email to submit.')); return }
    setBusy(true); setStatus('')
    try {
      const response = await fetch(apiUrl('/api/account'), {
        method:'POST', headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
        body:JSON.stringify({action:'product_suggest',value:Object.fromEntries(data)})
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setShowSuggest(false); setStatus(tr('الاقتراح وصل لرادار للمراجعة.', 'Suggestion sent to Radar for review.'))
    } catch (error) { setStatus(error.message || tr('الاقتراح ما اتبعتش.', 'Could not send the suggestion.')) }
    finally { setBusy(false) }
  }

  return <div className="mx-auto max-w-2xl space-y-4 p-1">
    <h1 className="text-2xl font-extrabold text-nile dark:text-white">{title || tr('دليل المنتجات والبدائل', 'Products & alternatives')}</h1>
    <p className="text-sm leading-6">{tr('الدليل بيعرض سجلات اتراجعت ومصادرها. غياب المنتج أو عدم إدراجه في حملة معيّنة مش شهادة بعدم وجود أي ارتباط.', 'The directory shows reviewed records and sources. Missing records or absence from a reviewed campaign does not certify that there are no other links.')}</p>
    <div className="flex items-center gap-2"><Search size={18} aria-hidden="true"/><input className={input} type="search" value={search} maxLength={PRODUCT_SEARCH_MAX} onChange={event=>setSearch(event.target.value)} aria-label={tr('اسم المنتج أو الباركود', 'Product name or barcode')} placeholder={tr('اسم المنتج أو الباركود','Product name or barcode')}/></div>
    {typeof globalThis.BarcodeDetector === 'function'&&<><input hidden ref={file} type="file" accept="image/*" capture="environment" onChange={scan}/><button className="inline-flex items-center gap-2 text-sm font-bold text-brand dark:text-mint" type="button" onClick={()=>file.current?.click()}><Camera size={18}/>{tr('اقرأ باركود من صورة', 'Scan a barcode from a photo')}</button></>}
    {scanMessage&&<p role="status" className="text-sm">{scanMessage}</p>}
    <p className="text-sm" role="status">{(exact ? match === undefined : state === 'loading') ? tr('جاري البحث…', 'Searching…') : (exact ? match === false : state === 'error') ? tr('الدليل ما اتحمّلش. اتأكد من الاتصال وجرّب تاني.', 'Could not load the directory. Check your connection and try again.') : term.length===1&&!exact ? tr('اكتب حرفين على الأقل.', 'Enter at least two characters.') : state === 'index' || state === 'denied' ? '' : !visible.length ? (exact||term ? tr('مفيش سجل مطابق منشور.', 'No matching published record.') : tr('لسه مفيش منتجات منشورة.', 'No products have been published yet.')) : ''}</p>
    {!exact&&state==='index'&&<p role="alert">{tr('فهرس البحث لسه مش جاهز. جرّب إدخال الباركود كامل.', 'The search index is not ready. Try the full barcode.')}</p>}
    {!exact&&state==='denied'&&<p role="alert">{tr('النشر العام للدليل مش متاح حاليًا.', 'Public access to the directory is currently unavailable.')}</p>}
    {(exact?match===false:state==='error'||state==='index'||state==='denied')&&<button type="button" className={link} onClick={()=>setReload(value=>value+1)}>{tr('جرّب تاني','Retry')}</button>}
    {visible.map(row => {
      const classification=currentProductClassification(row,criteria)
      const [ar, english, tone] = label[classification]
      const facts=[[tr('العلامة التجارية','Brand'),row.brand],[tr('الشركة الأم','Parent company'),row.parent],[tr('المنشأ','Origin'),row.origin],[tr('التصنيع','Manufacture'),row.manufacture],[tr('الملكية','Ownership'),row.ownership]].filter(([,value])=>value)
      return <article key={row.id} className="min-w-0 space-y-3 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night">
        <h2 dir="auto" className="text-lg font-bold">{(en?row.nameEn:row.name)||row.name||row.nameEn}</h2>
        <p><span className={'inline-block rounded-full px-2 py-1 text-xs font-bold '+tone}>{en?english:ar}</span></p>
        <dl className="grid grid-cols-2 gap-2 text-sm">{facts.map(([name,value])=><div key={name}><dt className="font-semibold">{name}</dt><dd className="break-words">{value}</dd></div>)}</dl>
        <p className="text-xs">{tr('آخر مراجعة','Last reviewed')} <bdi>{row.verifiedAt}</bdi></p>
        <a className={link} href={row.source} target="_blank" rel="noreferrer"><ExternalLink size={13}/>{tr('مصدر بيانات المنتج','Product source')}</a>
        {classification==='unknown'&&<p className="text-xs">{tr('التصنيف محتاج مراجعة حسب المعايير الحالية.','Classification needs review under the current criteria.')}</p>}
        {classification!=='unknown'&&row.campaign&&<div className="text-sm"><p>{row.campaign} · {row.reason}</p><a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr('مصدر الحملة','Campaign source')}</a></div>}
        {classification!=='unknown'&&Object.entries(row.evidence||{}).filter(([key])=>key!=='campaign').map(([key,item])=>
          <p className="text-sm break-words" key={key}>{PRODUCT_REVIEW_DIMENSIONS[key]} · {item.reason} · <bdi>{item.date}</bdi> · <a className={link} target="_blank" rel="noreferrer" href={item.source}>{tr('المصدر','Source')}</a></p>)}
        {!!row.alternatives?.length&&<div><h3 className="text-sm font-bold">{tr('بدائل لها مصادر','Alternatives with sources')}</h3><ul className="mt-1 space-y-1 text-sm">{row.alternatives.map(item=><li key={item.name+item.source}><a className={link} href={item.source} target="_blank" rel="noreferrer">{item.name}</a></li>)}</ul></div>}
        <button type="button" className={link} onClick={()=>loadHistory(row.id)}>{tr('عرض سجل التصنيف','Show classification history')}</button>
        {history?.id===row.id&&<div className="space-y-1 text-sm" role="status">{history.state==='loading'?tr('جاري التحميل…','Loading…'):history.state==='error'?tr('السجل ما اتحمّلش.','Could not load history.'):history.rows.map(item=><p key={item.at}><bdi>{item.at.slice(0,10)}</bdi> · {(label[item.classification]||label.unknown)[en?1:0]} {item.campaign&&<a className={link} href={item.campaignSource} target="_blank" rel="noreferrer">{item.campaign}</a>}</p>)}</div>}
      </article>
    })}
    {!exact&&page&&<button type="button" className={action} disabled={state==='loadingMore'} onClick={more}>
      {state==='loadingMore'?tr('جاري التحميل…','Loading…'):state==='errorMore'?tr('جرّب تحميل المزيد تاني','Retry loading more'):tr('نتائج أكتر','More results')}
    </button>}
    <button type="button" className={action} onClick={()=>setShowSuggest(value=>!value)}>{tr('اقترح منتج أو تصحيح', 'Suggest a product or correction')}</button>
    {showSuggest&&<form onSubmit={suggest} className="grid gap-2 rounded-xl border border-line p-3 dark:border-night-line">
      <input type="hidden" name="productId" value={visible.length===1?visible[0].id:''}/>
      <label>{tr('اسم المنتج','Product name')}<input className={input} name="name" maxLength={100} required defaultValue={visible.length===1?visible[0].name:''}/></label>
      <label>{tr('المصدر','Source')}<input className={input} name="source" type="url" maxLength={500} required dir="ltr"/></label>
      <label>{tr('الباركود لو متاح','Barcode if available')}<input className={input} name="gtin" inputMode="numeric" maxLength={14} defaultValue={exact} dir="ltr"/></label>
      <button className={action} type="submit" disabled={busy}>{tr('ابعته لرادار','Send to Radar')}</button>
    </form>}
    {status&&<p role="status" className="text-sm">{status}</p>}
  </div>
}

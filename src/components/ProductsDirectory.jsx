import { useEffect, useMemo, useRef, useState } from 'react'
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { Camera, CupSoda, ExternalLink, Package, PackageSearch, Search, SprayCan, Sparkles, UtensilsCrossed, Wheat } from 'lucide-react'
import { auth, db } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { mergeProductPages } from '../utils/productPages'
import { codeFromScan, currentProductClassification, gs1CountryHint, isValidProductImage, PRODUCT_CATEGORIES, PRODUCT_REVIEW_DIMENSIONS, PRODUCT_SEARCH_MAX, productBrowseKey, productBrowseKeys, productCriteria, productSearchKeys, productSearchText } from '../utils/products'
import { EGYPT_PRODUCTS_SEED } from '../data/productsSeed'
import { brandAliasesFor, canonicalBrandKey } from '../data/brandAliases'
import { productSearchText as normalizeBrandText } from '../utils/products'
const brandGroupKey = canonicalBrandKey

import { BrandSourceDetails, BRAND_STATUS_TONES } from './BrandReference'
import BrandMark from './BrandMark'
import { BRAND_POLICY_RELATIONSHIPS } from '../data/brandPolicyRelationships'
import { BOYCOTT_BRAND_REFERENCE } from '../data/boycottBrandReference'
import { brandCardPresentation, findBrandReference, brandReferenceMatches } from '../utils/brandPresentation'
import { usePublishedConfig } from '../utils/publishedConfig'
import { isValidHttpsUrl } from '../utils/dataValidation'

const input = 'min-w-0 w-full rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night'
const action = 'rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white disabled:opacity-50'
const label = {
  listed: ['مقاطعة', 'Boycott', 'bg-rose-100 text-rose-900'],
  reviewed: ['مراجعة قديمة (مش حكم)', 'Earlier review (not a verdict)', 'bg-slate-100 text-slate-700'],
  unknown: ['معندناش معلومات كفاية لتحديد موقفه', 'Not enough information to determine its boycott status', 'bg-amber-100 text-amber-900']
}
const link = 'inline-flex items-center gap-1 break-words font-bold text-brand underline dark:text-mint'


const seedProductsList = EGYPT_PRODUCTS_SEED.map(row => ({
  ...row,
  searchKeys: productSearchKeys(row),
  browseKeys: productBrowseKeys(row)
}))
// Neutral catalogue rows (classification 'unknown', no campaign label) taken from Open Food Facts
// (ODbL). Loaded as a separate chunk the first time the directory opens.
const offReady = import('../data/productsOpenFoodFacts.json').then(m => {
  const seen = new Set(seedProductsList.flatMap(r => [r.id, r.gtin]))
  for (const row of m.default) {
    if (seen.has(row.id)) continue
    seedProductsList.push({ ...row, searchKeys: productSearchKeys(row), browseKeys: productBrowseKeys(row) })
  }
}).catch(() => {})
function filterSeedProducts(term, browseKey, exact) {
  if (exact) return seedProductsList.filter(r => r.gtin === exact || r.id === exact)
  return seedProductsList.filter(r => {
    if (term && !r.searchKeys.includes(term)) return false
    if (browseKey && browseKey !== '[]' && !r.browseKeys.includes(browseKey)) return false
    return true
  })
}


function mergeWithSeed(remoteRows, term, browseKey, exact) {
  const seed = filterSeedProducts(term, browseKey, exact)
  if (!remoteRows.length) return seed
  // Plain browsing keeps the 25-row page: the bundled seed is only merged into searches.
  if (!term && !exact) return remoteRows
  const seen = new Set(remoteRows.flatMap(r => [r.id, r.gtin].filter(Boolean)))
  return [...remoteRows, ...seed.filter(r => !seen.has(r.id) && !(r.gtin && seen.has(r.gtin))).slice(0, 25)]
}
function compressProductThumb(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const max = 256
      const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1))
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(img.width * scale))
      c.height = Math.max(1, Math.round(img.height * scale))
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      const data = c.toDataURL('image/webp', 0.82)
      resolve(data.length <= 150000 ? data : c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('invalid image')) }
    img.src = url
  })
}


const CATEGORY_ICONS = { drinks: CupSoda, food: Wheat, restaurants: UtensilsCrossed, personal: Sparkles, cleaning: SprayCan, home: Package, other: Package }

export default function ProductsDirectory({ lang = 'ar', title }) {
  const en = lang === 'en'
  const criteria=usePublishedConfig('productCriteria',productCriteria)
  const tr = (ar, english) => en ? english : ar
  const [search, setSearch] = useState('')
  const [filters,setFilters] = useState({})
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(null)
  const [browseFallback,setBrowseFallback]=useState(false)
  const [serverPage,setServerPage]=useState(false)
  const [seedLimit,setSeedLimit]=useState(25)
  const [catalogLimit,setCatalogLimit]=useState(25)
  const [seedReady,setSeedReady]=useState(false)
  const [reload, setReload] = useState(0)
  const [match, setMatch] = useState(undefined)
  const [state, setState] = useState('loading')
  const [scanMessage, setScanMessage] = useState('')
  const [camera, setCamera] = useState(false)
  const video = useRef(null)
  const [history, setHistory] = useState(null)
  const [showSuggest, setShowSuggest] = useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [sharing,setSharing]=useState('')
  const [suggestImg,setSuggestImg]=useState('')
  const file = useRef(null)
  const size = 25
  const exact = codeFromScan(search)
  const term = productSearchText(search)
  const browsing=!term&&!exact
  const browseKey=browsing?productBrowseKey({...filters,classification:filters.classification?`${criteria?.version||'_'}:${filters.classification}`:''}):'[]'
  const requestKey=exact||term||browseKey
  const termRef = useRef('')
  termRef.current = requestKey
  const fetchPage = async (after = null, useDefaultOrder=false) => {
    const filters = [where('listed', '==', true)]
    if (term) filters.push(where('searchKeys','array-contains',term))
    if (browseKey!=='[]') filters.push(where('browseKeys','array-contains',browseKey))
    const sorting=browsing&&!useDefaultOrder?[orderBy('verifiedAt','desc'),orderBy(documentId(),'desc')]:[orderBy(documentId())]
    const cursor = after ? [startAfter(after)] : []
    return getDocsFromServer(query(collection(db,'products'), ...filters, ...sorting, ...cursor, limit(size+1)))
  }
  const readPublicPage=async (cursor='',barcode='')=>{
    const params=new URLSearchParams(barcode?{barcode}:{term,facet:browseKey,...(cursor?{cursor}:{})})
    const response=await fetch(apiUrl('/api/account?action=products_public&'+params),{signal:AbortSignal.timeout(9000)})
    const payload=await response.json()
    if(!response.ok){
      const code={'section_inactive':'section-inactive','index_required':'failed-precondition'}[payload.error]
      throw Object.assign(new Error('Public products unavailable'),{code})
    }
    return payload
  }
  const applySeedFallback = () => {
    const seed = filterSeedProducts(term, browseKey, exact)
    setRecords(seed)
    setSeedLimit(25)
    setPage(null)
    setBrowseFallback(true)
    setState('ready')
  }
  const applyPublicPage=(result,append)=>{
    setServerPage(true)
    setBrowseFallback(true)
    const finalRows = append ? result.rows : mergeWithSeed(result.rows, term, browseKey, exact)
    setRecords(previous=>append?mergeProductPages(previous,finalRows):finalRows)
    setPage(result.next)
    setState('ready')
  }
  const applyPage = (result, append) => {
    const docs=result.docs.slice(0,size)
    const rows=docs.map(row=>({...row.data(),id:row.id}))
    const finalRows = append ? rows : mergeWithSeed(rows, term, browseKey, exact)
    setRecords(previous=>append?mergeProductPages(previous,finalRows):finalRows)
    setPage(result.docs.length>size ? docs.at(-1) : null)
    setState('ready')
  }
  useEffect(() => {
    let current = true
    setRecords([]);setPage(null);setBrowseFallback(false);setServerPage(false);setCatalogLimit(25)
    setState(exact||term.length===1?'ready':'loading')
    if (exact||term.length===1) return
    const timer = setTimeout(() => {
      const run=async()=>{
        try{
          await offReady
          if(current)setSeedReady(true)
          const result=await fetchPage()
          if(!current)return
          if(browsing&&browseKey==='[]'&&result.empty){
            const byId=await fetchPage(null,true)
            if(current){setBrowseFallback(true);applyPage(byId,false)}
          }else applyPage(result,false)
        }catch(error){
          if(!current)return
          if(browsing&&browseKey==='[]'&&error.code==='failed-precondition'){
            try{
              const result=await fetchPage(null,true)
              if(current){setBrowseFallback(true);applyPage(result,false)}
              return
            }catch(retryError){error=retryError}
          }
          if(error.code==='permission-denied'||error.code==='failed-precondition'){
            try{
              const result=await readPublicPage()
              if(current)applyPublicPage(result,false)
              return
            }catch(retryError){error=retryError}
          }
          if(current){
            if(error.code==='section-inactive'){setRecords([]);setState('inactive');return}
            const seed=filterSeedProducts(term,browseKey,exact)
            if(seed.length){applySeedFallback()}
            else setState(error.code==='failed-precondition'?'index':error.code==='permission-denied'?'denied':'error')
          }
        }
      }
      run()
    }, term?250:0)
    return () => { current = false;clearTimeout(timer) }
  }, [term, exact, browseKey, reload])
  const more=async()=>{
    if(!page||state==='loadingMore')return
    setState('loadingMore')
    try{
      const result=serverPage?await readPublicPage(page):await fetchPage(page,browseFallback)
      if(termRef.current===requestKey)(serverPage?applyPublicPage:applyPage)(result,true)
    }catch(error){if(termRef.current===requestKey){if(error.code==='section-inactive'){setRecords([]);setState('inactive')}else setState('errorMore')}}
  }
  useEffect(() => {
    let current = true
    setMatch(undefined)
    if (exact) offReady.then(() => getDocFromServer(doc(db, 'products', exact)).then(result => {
      if (current) setMatch(result.exists() && result.data().listed === true ? { ...result.data(), id:result.id } : (filterSeedProducts('', '[]', exact)[0] || null))
    }).catch(async error => {
      try{
        if(error.code!=='permission-denied')throw error
        const result=await readPublicPage('',exact)
        if(current)setMatch(result.rows[0]||filterSeedProducts('', '[]', exact)[0]||null)
      }catch(error){if(current){if(error.code==='section-inactive')setState('inactive');setMatch(error.code==='section-inactive'?false:filterSeedProducts('', '[]', exact)[0]||false)}}
    }))
    return () => { current = false }
  }, [exact,reload])
  const [showUnconfirmed,setShowUnconfirmed]=useState(false)
  const defaultBrowse=browsing&&!filters.classification&&!filters.alternatives&&!filters.category&&!filters.origin&&!filters.company&&!filters.campaign
  // Browse the bundled sourced catalogue even if the cloud has only a small published page.
  // Never imply that these local records were approved/published in Firestore.
  const bundledMatches=useMemo(()=>seedReady&&browsing?filterSeedProducts('',browseKey,''):[],[seedReady,browsing,browseKey])
  const mergedRows=useMemo(()=>{
    if(!browsing||state==='inactive')return records
    const seen=new Set(records.flatMap(row=>[row.id,row.gtin].filter(Boolean)))
    return [...records,...bundledMatches.filter(row=>!seen.has(row.id)&&!(row.gtin&&seen.has(row.gtin))).slice(0,catalogLimit).map(row=>({...row,__bundled:true}))]
  },[records,browsing,browseFallback,state,bundledMatches,catalogLimit])
  const confirmedRows=useMemo(()=>mergedRows.filter(row=>currentProductClassification(row,criteria)!=='unknown'),[mergedRows,criteria])
  const hiddenCount=defaultBrowse&&!showUnconfirmed&&confirmedRows.length>0?mergedRows.length-confirmedRows.length:0
  const allVisible = exact ? (match ? [match] : []) : hiddenCount?confirmedRows:mergedRows
  // Offline/seed fallback pages locally: 25 at a time, like the server path.
  const localPaged = !exact && browseFallback && !serverPage && !page
  const visible = localPaged ? allVisible.slice(0, seedLimit) : allVisible
  const hasLocalMore = localPaged && allVisible.length > visible.length
  const pending = exact ? match === undefined : state === 'loading'
  const failed = exact ? match === false : ['error','index','denied','inactive'].includes(state)
  const shortSearch = !exact && term.length === 1
  const independentRefs = !exact && !Object.values(filters).some(Boolean) ? [...BOYCOTT_BRAND_REFERENCE.map(row=>findBrandReference(row.brand)),...BRAND_POLICY_RELATIONSHIPS.filter(row=>!BOYCOTT_BRAND_REFERENCE.some(ref=>canonicalBrandKey(ref.brand)===canonicalBrandKey(row.brand))).map(row=>findBrandReference(row.brand))].filter(row=>brandReferenceMatches(row,search)) : []
  const empty = !pending && !failed && !shortSearch && !visible.length && !independentRefs.length
  const narrowed = Boolean(exact || term || browseKey !== '[]')
  const errorText = state === 'inactive' && !exact ? tr('الدليل متوقف مؤقتًا من لوحة التحكم.', 'The directory is temporarily disabled by the administrator.') : state === 'index' && !exact
    ? tr('فهرس البحث لسه مش جاهز. جرّب إدخال الباركود كامل.', 'The search index is not ready. Try the full barcode.')
    : state === 'denied' && !exact
      ? tr('الدليل العام مش متاح حاليًا.', 'The public directory is currently unavailable.')
      : tr('الدليل ما اتحمّلش. اتأكد من الاتصال وجرّب تاني.', 'Could not load the directory. Check your connection and try again.')
  useEffect(()=>{
    if(!camera)return
    let active=true
    let scanner
    const finish=(message,code='')=>{
      if(!active)return
      if(code)setSearch(code)
      setScanMessage(message)
      setCamera(false)
    }
    const timer=setTimeout(()=>finish('ملقيناش باركود. جرّب صورة أو اكتب الرقم.'),45000)
    ;(async()=>{
      const cap=window.Capacitor
      if(cap?.isNativePlatform?.()&&cap?.Plugins?.RafeeqSystem?.ensureCameraPermission){
        const perm=await cap.Plugins.RafeeqSystem.ensureCameraPermission().catch(()=>({granted:false}))
        if(!active)return
        if(!perm?.granted){finish('اسمح بإذن الكاميرا من إعدادات التطبيق أو اختار صورة باركود.');return}
      }
      const {scanProductVideo}=await import('../utils/productScanner')
      if(!active)return
      const controls=await scanProductVideo(video.current,code=>finish(code?'':'الرمز ده مفيهوش رقم منتج معروف.',code),message=>{if(active)setScanMessage(message)})
      if(active)scanner=controls
      else controls.stop()
    })().catch(()=>finish('الكاميرا ما اتفتحتش. اختار صورة أو اكتب الباركود.'))
    return ()=>{active=false;clearTimeout(timer);scanner?.stop()}
  },[camera])
  const scan = async event => {
    const image=event.target.files?.[0]
    event.target.value=''
    if(!image)return
    setScanMessage('جاري قراءة الصورة…')
    try {
      if(image.size>12*1024*1024)throw new Error('large image')
      const {scanProductImage}=await import('../utils/productScanner')
      const code=await scanProductImage(image)
      if(!code)throw new Error('missing code')
      setSearch(code)
      setScanMessage('')
    }catch{setScanMessage('الباركود ما اتقراش. جرّب صورة أوضح أو اكتب الرقم.')}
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
        body:JSON.stringify({action:'product_suggest',value:{...Object.fromEntries(data),...(suggestImg?{imageUrl:suggestImg}:{})}})
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setShowSuggest(false); setSuggestImg(''); setStatus(tr('الاقتراح وصل لرادار للمراجعة.', 'Suggestion sent to Radar for review.'))
    } catch (error) { setStatus(error.message || tr('الاقتراح ما اتبعتش.', 'Could not send the suggestion.')) }
    finally { setBusy(false) }
  }

  const shareProduct=async(row,classification)=>{
    if(sharing)return
    setSharing(row.id);setStatus('')
    try{
      const {generateStudioCardPng,shareOrDownloadPngBlob}=await import('../utils/familyCard')
      const name=(en?row.nameEn:row.name)||row.name||row.nameEn
      const policy=findBrandReference(row.brand)
      const inherited=policy?.tier==='rafeeq-verified-family-policy'
      const policyNote=inherited?tr('مقاطعة حسب سياسة رفيق. استهداف: ','Rafeeq policy boycott. Campaign target: ')+policy.campaignTarget+' · '+policy.source+' · '+tr('الملكية: ','Ownership: ')+policy.relationship.source:''
      const facts=[label[classification][en?1:0],policyNote,!inherited&&row.campaign&&classification!=='unknown'?row.campaign+' · '+row.reason:'',
        row.alternatives?.length?tr('بدائل لها مصادر: ','Sourced alternatives: ')+row.alternatives.map(item=>item.name).join(' · '):''].filter(Boolean)
      const image=await generateStudioCardPng({title:name,kind:'product',source:row.source,
        body:facts.join('\n').slice(0,650),attribution:tr('آخر مراجعة: ','Reviewed: ')+row.verifiedAt+' · '+new URL(row.source).hostname},'portrait')
      if(!image)throw new Error('empty card')
      await shareOrDownloadPngBlob(image,'rafeeq-product.png',name,{preview:true})
    }catch{setStatus(tr('بطاقة المنتج ما اتجهّزتش.','The product card could not be generated.'))}
    finally{setSharing('')}
  }

  if(state==='inactive')return <section role="status" className="rounded-2xl border border-line bg-white p-5 text-sm dark:border-night-line dark:bg-night">{tr('دليل المنتجات متوقف مؤقتًا من لوحة التحكم.','The products directory is temporarily disabled by the administrator.')}</section>

  return <div className="w-full min-w-0 space-y-3">
    <header className="space-y-1.5 rounded-3xl border border-line bg-white p-3 sm:p-5 dark:border-night-line dark:bg-night-2">
      <h1 className="text-lg font-extrabold leading-snug text-nile dark:text-white">{title || tr('دليل المنتجات والبدائل', 'Products & alternatives')}</h1>
      <p className="max-w-prose text-xs leading-5 text-slate-600 dark:text-slate-300">{tr('«معندناش معلومات كفاية» معناها مفيش حكم عندنا، مش إن المنتج مش مقاطعة.','"Not enough information" means we have no judgement, not that a product is not boycotted.')}</p>
      <details className="max-w-prose text-xs leading-5 text-slate-500 dark:text-slate-400"><summary className="cursor-pointer font-bold">{tr('عن البيانات والمصادر والرخصة','About the data, sources and licence')}</summary><p className="mt-1">{tr('الدليل بيعرض المنتجات اللي ليها مصادر، وتاريخ مراجعتها، والبدائل المتاحة في كل سجل. عدم ظهور منتج كمقاطعة مش معناه إنه مش مقاطعة. ','Browse sourced products, review dates and documented alternatives. Not being listed as boycotted does not mean a product is not boycotted. ')}{tr('منتجات «معندناش معلومات كفاية لتحديد موقفها» (الاسم والباركود والعلامة) فيها معلومات من ','Items marked as not having enough information to determine their boycott status (name, barcode, brand) contain information from ')}<a className={link} href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>{tr(' (ومعاه مشروعيه الشقيقين: ',' (and its sister projects: ')}<bdi className="whitespace-nowrap">Open Beauty Facts</bdi>{tr(' و ',' and ')}<bdi className="whitespace-nowrap">Open Products Facts</bdi>{tr(')',')')}{tr('، المتاحة تحت رخصة ',', made available under the ')}<a className={link} href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>{tr('. المقتطف المستخدم هنا متاح بنفس الرخصة (مشاركة بالمثل) من ','. The extract used here is offered under the same licence (share-alike) at ')}<a className={link} href="/open-data/OPEN_FOOD_FACTS_NOTICE.md" target="_blank" rel="noreferrer">{tr('صفحة الإشعار','the notice page')}</a>{tr('.','.')}</p><p className="mt-2">{tr('الإضافات اختيرت عبر مرشح مصر في المصدر، ومش تحقق مستقل من بلد التصنيع أو توافر المنتج حاليًا. التغطية جزئية، والتصنيف غير المؤكد مش حكم بالمقاطعة أو عدمها.', 'Additions were selected with the source Egypt filter, not independent verification of manufacturing origin or current availability. Coverage is partial; unknown status is not a boycott or no-boycott verdict.')}</p></details>
    </header>
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 dark:border-night-line dark:bg-night-2"><Search className="shrink-0 text-brand dark:text-mint" size={18} aria-hidden="true"/><input className="min-h-12 min-w-0 flex-1 bg-transparent text-sm" type="search" value={search} maxLength={PRODUCT_SEARCH_MAX} onChange={event=>setSearch(event.target.value)} aria-label={tr('اسم المنتج أو الشركة أو الباركود', 'Product, company or barcode')} placeholder={tr('اسم المنتج أو الشركة أو الباركود','Product, company or barcode')}/></div>
    <div className="flex flex-wrap gap-2">
      <button className={action} type="button" onClick={()=>{setScanMessage('');setCamera(value=>!value)}} aria-expanded={camera}><Camera className="me-1 inline" size={16} aria-hidden="true"/>{camera?'اقفل الكاميرا':'امسح باركود المنتج'}</button>
      <input hidden ref={file} type="file" accept="image/*" onChange={scan}/>
      <button className="rounded-xl border border-line px-3 py-2 text-sm font-bold text-brand dark:border-night-line dark:text-mint" type="button" onClick={()=>{setCamera(false);file.current?.click()}}>اختار صورة باركود</button>
    </div>
    {camera&&<div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
      <video ref={video} muted playsInline className="aspect-video w-full rounded-xl bg-night object-contain"/>
      <p className="text-sm">وجّه الكاميرا للباركود وخلي الرقم واضح جوه الصورة.</p>
    </div>}
    {scanMessage&&<p role="status" className="text-sm">{scanMessage}</p>}
    {browsing&&<div className="space-y-3 rounded-2xl border border-line p-4 dark:border-night-line">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!filters.classification&&!filters.alternatives} className="rf-tap rounded-xl border border-line px-3 py-1.5 text-sm font-bold aria-pressed:bg-nile aria-pressed:text-white dark:border-night-line" onClick={()=>setFilters({})}>{tr('الكل','All')}</button>
        <button type="button" aria-pressed={filters.classification==='listed'} className="rf-tap rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-bold text-rose-900 aria-pressed:bg-rose-600 aria-pressed:text-white dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200" onClick={()=>setFilters({classification:'listed'})}>{tr('مقاطعة','Boycott')}</button>
        <button type="button" aria-pressed={filters.alternatives==='yes'} className="rf-tap rounded-xl border border-line px-3 py-1.5 text-sm font-bold aria-pressed:bg-brand aria-pressed:text-white dark:border-night-line" onClick={()=>setFilters({alternatives:'yes'})}>{tr('منتجات لها بدائل','With alternatives')}</button>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label={tr('التصنيفات','Categories')}>
        {[['',tr('الكل','All')],...Object.entries(PRODUCT_CATEGORIES).map(([key,name])=>[key,name[en?1:0]])].map(([key,name])=>
          <button key={key} type="button" aria-pressed={(filters.category||'')===key} className="rf-tap shrink-0 whitespace-nowrap rounded-full border border-line px-3 py-1 text-xs font-bold aria-pressed:bg-brand aria-pressed:text-white dark:border-night-line" onClick={()=>setFilters(current=>({...current,category:key}))}>{name}</button>)}
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-bold">{tr('فلترة السجلات','Filter records')}</summary>
        <form key={Object.keys(filters).length===0?'empty':'filtered'} className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={event=>{
          event.preventDefault()
          const entries=Object.fromEntries(new FormData(event.currentTarget))
          setFilters(current=>({...entries,category:current.category,alternatives:current.alternatives}))
        }}>
          {[['origin',tr('بلد المنشأ','Country of origin')],['company',tr('العلامة أو الشركة','Brand or company')],['campaign',tr('اسم الحملة','Campaign name')]].map(([key,name])=><label key={key} className="grid gap-1 text-sm">{name}<input name={key} maxLength={90} defaultValue={filters[key]||''} className={input}/></label>)}
          <label className="grid gap-1 text-sm">{tr('نتيجة المراجعة','Review result')}<select name="classification" defaultValue={filters.classification||''} className={input}>
            <option value="">{tr('الكل','All')}</option><option value="listed">{tr('مدرج ضمن حملة','Listed by a campaign')}</option>
          </select></label>
          <div className="flex flex-wrap gap-2"><button className={action}>{tr('طبّق الفلاتر','Apply filters')}</button><button type="button" className={link} onClick={()=>setFilters({})}>{tr('امسح الفلاتر','Clear filters')}</button></div>
        </form>
      </details>
    </div>}
    {pending&&<p className="text-sm" role="status">{tr('جاري تحميل السجلات…', 'Loading listings…')}</p>}
    {shortSearch&&<p className="text-sm" role="status">{tr('اكتب حرفين على الأقل.', 'Enter at least two characters.')}</p>}
    {failed&&<div className="space-y-2 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
      <p role="alert" className="text-sm">{errorText}</p>
      <button type="button" className={link} onClick={()=>setReload(value=>value+1)}>{tr('جرّب تاني','Retry')}</button>
    </div>}
    {exact&&!pending&&!failed&&<p role="status" className="rounded-2xl bg-paper p-3 text-sm leading-6 dark:bg-night-2">{match?(()=>{const c=currentProductClassification(match,criteria);return c==='unknown'?tr('لقينا المنتج بالباركود '+exact+'، بس معندناش معلومات كفاية لتحديد موقفه من المقاطعة. ده مش حكم عليه.','Found barcode '+exact+', but we do not have enough information to determine its boycott status. This is not a judgement.'):tr('لقينا المنتج بالباركود '+exact+'. التصنيف وتاريخ المراجعة والمصدر في الكارت.','Found barcode '+exact+'. Classification, review date and source are on the card.')})():tr('الباركود '+exact+' مش في بياناتنا، فمعندناش معلومات كفاية لتحديد موقفه من المقاطعة. ده مش حكم عليه.','Barcode '+exact+' is not in our data, so we do not have enough information to determine its boycott status. This is not a judgement.')}</p>}
    {empty&&<section className="space-y-2 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" role="status">
      <PackageSearch size={24} className="text-brand dark:text-mint" aria-hidden="true"/>
      <h2 className="text-sm font-bold text-nile dark:text-white">{exact?tr('مفيش منتج بالباركود ده','No product with this barcode'):narrowed?tr('مفيش نتائج مطابقة','No matching products'):tr('لسه مفيش منتجات منشورة','No products published yet')}</h2>
      <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{exact?tr('تقدر تبلّغنا عنه عشان نراجعه بمصدر.','You can report it so we can review it with a source.'):narrowed?tr('جرّب اسم تاني أو امسح الفلاتر.','Try another name or clear the filters.'):tr('تقدر تبعت اسم منتج ورابط مصدره لرادار، ويتضاف للدليل بعد المراجعة والنشر.','Send a product name and its source to Radar for review and publication.')}</p>
      {narrowed&&<button type="button" className={link} onClick={()=>{setFilters({});setSearch('')}}>{tr('امسح البحث والفلاتر','Clear search and filters')}</button>}
      {exact&&gs1CountryHint(exact)&&<p className="text-xs text-slate-500 dark:text-slate-400">{tr('بلد تسجيل الباركود (معلومة مساعدة وليست دليل ملكية): ','Barcode prefix (registration only, not ownership): ')}{gs1CountryHint(exact)[en?'en':'ar']}</p>}
      {exact&&<button type="button" className={link} onClick={()=>setShowSuggest(true)}>{tr('الباركود ده مش عندنا. ابلّغ عنه عشان نراجعه','Not in our directory. Report this barcode')}</button>}
    </section>}
    <button type="button" className={action} onClick={()=>setShowSuggest(value=>!value)}>{tr('اقترح منتج أو تصحيح', 'Suggest a product or correction')}</button>
    {showSuggest&&<form onSubmit={suggest} className="grid min-w-0 grid-cols-1 gap-2 rounded-xl border border-line p-3 dark:border-night-line">
      <input type="hidden" name="productId" value={visible.length===1?visible[0].id:''}/>
      <label className="min-w-0">{tr('اسم المنتج','Product name')}<input className={input} name="name" maxLength={100} required defaultValue={visible.length===1?visible[0].name:''}/></label>
      <label className="min-w-0">{exact?tr('المصدر (اختياري مع الباركود)','Source (optional with barcode)'):tr('المصدر','Source')}<input className={input} name="source" type="url" maxLength={500} required={!exact} dir="ltr"/></label>
      <label className="min-w-0">{tr('الباركود لو متاح','Barcode if available')}<input className={input} name="gtin" inputMode="numeric" maxLength={14} defaultValue={exact} dir="ltr"/></label>
      <label className="grid min-w-0 gap-1 text-sm">{tr('صورة المنتج أو لوجو الشركة (اختياري)','Product photo or brand logo (optional)')}
        <input type="file" accept="image/*" className="min-w-0 w-full max-w-full text-xs" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{setSuggestImg(await compressProductThumb(f))}catch{setStatus(tr('الصورة غير صالحة.','Invalid image.'))}}}/>
        {suggestImg&&<img src={suggestImg} alt="" className="h-14 w-14 rounded-xl border border-line object-contain bg-white p-1"/>}
      </label>
      <button className={action} type="submit" disabled={busy}>{tr('ابعته لرادار','Send to Radar')}</button>
    </form>}
    {status&&<p role="status" className="text-sm">{status}</p>}
    <div className="grid gap-3 lg:grid-cols-2">
    {(()=>{const renderRow=row => {
      const policyReference=findBrandReference(row.brand)
      const inherited=policyReference?.tier==='rafeeq-verified-family-policy'
      const rawClass=inherited?'listed':currentProductClassification(row,criteria)
      const classification=rawClass==='reviewed'?'unknown':rawClass
      const hasSource=isValidHttpsUrl(row.source)
      const [ar, english, tone] = label[classification]
      const facts=[[tr('العلامة التجارية','Brand'),row.brand],[tr('الشركة الأم (من السجل)','Parent company (from record)'),row.parent],[tr('المنشأ (من السجل)','Origin (from record)'),row.origin],[tr('التصنيع (من السجل، مش متحقق)','Manufacture (from record, unverified)'),row.manufacture],[tr('الملكية (من السجل)','Ownership (from record, unverified)'),row.ownership]].filter(([,value])=>value)
      return <article key={row.id} className="min-w-0 space-y-3 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night">
        <div className="flex items-center gap-3">
          {isValidProductImage(row.imageUrl)
            ?<img src={row.imageUrl} alt={row.brand||row.name||''} loading="lazy" className="h-11 w-11 shrink-0 rounded-xl border border-line bg-white object-contain p-1 dark:border-night-line" onError={e=>{e.currentTarget.style.display='none'}}/>
            :(()=>{const Icon=CATEGORY_ICONS[row.category]||Package;return <span aria-hidden="true" className={'grid h-11 w-11 shrink-0 place-items-center rounded-xl '+(classification==='listed'?'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200':classification==='unknown'?'bg-slate-100 text-slate-600 dark:bg-night-2 dark:text-slate-300':'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200')}><Icon size={22}/></span>})()}
          <div className="min-w-0 flex-1">
            <h2 dir="auto" className="text-lg font-bold leading-snug">{(en?row.nameEn:row.name)||row.name||row.nameEn}</h2>
            {!row.brand&&<p className="text-xs font-semibold text-amber-800 dark:text-amber-200">{tr('سجل منتج: هوية العلامة غير متحققة','Product record: brand identity unverified')}</p>}
            {PRODUCT_CATEGORIES[row.category]&&<p className="text-xs font-medium text-slate-500">{PRODUCT_CATEGORIES[row.category][en?1:0]}</p>}
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {row.__bundled&&<span className="rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-700">{tr('بيانات مضمّنة · غير منشورة من الداشبورد','Bundled data · not dashboard-published')}</span>}
          <span className={'inline-block rounded-full px-2.5 py-0.5 font-bold '+tone}>{en?english:ar}</span>
          {row.brand&&<span className="font-semibold text-slate-600 dark:text-slate-300">{row.brand}</span>}
        </div>
        {classification!=='unknown'&&!!row.alternatives?.length&&<div className="rounded-xl bg-emerald-50/70 p-2.5 text-xs dark:bg-emerald-950/20"><p className="font-bold text-emerald-900 dark:text-emerald-200">{tr('بدائل مذكورة في سجل المراجعة (مش تقييم حالي):','Alternatives named in the review record (not a current assessment):')}</p><ul className="mt-1 space-y-1">{row.alternatives.map(item=><li key={item.name+item.source}><a className={link} href={item.source} target="_blank" rel="noreferrer">{item.name}</a>{item.reason&&<span className="text-slate-600 dark:text-slate-300"> — {item.reason}</span>}</li>)}</ul></div>}
        <details className="text-xs">
          <summary className="cursor-pointer font-bold text-brand dark:text-mint">{tr('التفاصيل والمصادر','Details & sources')}</summary>
          <div className="mt-2 space-y-2">
            {!!facts.length&&<dl className="grid grid-cols-2 gap-2 rounded-xl bg-paper p-2.5 text-xs dark:bg-night">{facts.map(([name,value])=><div key={name}><dt className="font-semibold">{name}</dt><dd className="break-words">{value}</dd></div>)}</dl>}
            <p>{row.verifiedAt?<>{tr('آخر مراجعة','Last reviewed')} <bdi>{row.verifiedAt}</bdi></>:tr('تاريخ المراجعة غير مسجّل','Review date unavailable')}</p>
            {hasSource&&<a className={link} href={row.source} target="_blank" rel="noreferrer"><ExternalLink size={13}/>{tr('مصدر بيانات المنتج','Product source')}</a>}
            {rawClass==='reviewed'&&row.campaign&&<div><p className="font-semibold">{tr('سجل مراجعة قديم (مش حكم):','Earlier review note (not a verdict):')}</p><p>{row.campaign} · {row.reason} · <bdi>{row.verifiedAt}</bdi></p><a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr('المصدر','Source')}</a></div>}
            {!row.brand&&<p>{tr('هوية العلامة التجارية مش متحققة في السجل ده. تشابه اسم المنتج وحده مش دليل إنه تابع لشركة بنفس الاسم.','This record has no verified brand identity. A matching product name alone does not prove ownership.')}</p>}
            {classification==='unknown'&&<p>{tr('التصنيف محتاج مراجعة حسب المعايير الحالية.','Classification needs review under the current criteria.')}</p>}
            {inherited&&<BrandSourceDetails row={policyReference} tr={tr}/>}
            {classification==='listed'&&!inherited&&<p className="font-semibold">{tr('الذكر ده على مستوى العلامة أو الشركة في المصدر، مش حكم على المنتج ده بالذات.','The source names the brand or company, not this specific product.')}</p>}
            {classification!=='unknown'&&row.campaign&&<div><p>{row.campaign} · {row.reason}</p><a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr('مصدر الحملة','Campaign source')}</a></div>}
            {classification!=='unknown'&&Object.entries(row.evidence||{}).filter(([key])=>key!=='campaign').map(([key,item])=>
              <p className="break-words" key={key}>{PRODUCT_REVIEW_DIMENSIONS[key]} · {item.reason} · <bdi>{item.date}</bdi> · <a className={link} target="_blank" rel="noreferrer" href={item.source}>{tr('المصدر','Source')}</a></p>)}
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" className={link} onClick={()=>loadHistory(row.id)}>{tr('عرض سجل التصنيف','Show classification history')}</button>
              {hasSource&&row.verifiedAt&&<button type="button" disabled={Boolean(sharing)} className={link} onClick={()=>shareProduct(row,classification)}>{sharing===row.id?tr('جاري تجهيز البطاقة…','Generating card…'):tr('شارك بطاقة المنتج','Share product card')}</button>}
            </div>
          </div>
        </details>
        {history?.id===row.id&&<div className="space-y-1 text-sm" role="status">{history.state==='loading'?tr('جاري التحميل…','Loading…'):history.state==='error'?tr('السجل ما اتحمّلش.','Could not load history.'):history.rows.map(item=><p key={item.at}><bdi>{item.at.slice(0,10)}</bdi> · {(label[item.classification]||label.unknown)[en?1:0]} {item.campaign&&<a className={link} href={item.campaignSource} target="_blank" rel="noreferrer">{item.campaign}</a>}</p>)}</div>}
      </article>
    }
    const groups=new Map()
    const loose=[]
    for(const row of visible){
      const name=String(row.brand||'').trim()
      if(!name){loose.push(row);continue}
      const key=brandGroupKey(name)
      if(!groups.has(key))groups.set(key,{brand:name,rows:[]})
      groups.get(key).rows.push(row)
    }
    for(const reference of independentRefs){const key=brandGroupKey(reference.brand);if(!groups.has(key))groups.set(key,{brand:reference.brand,rows:[]})}
    return <>
      {[...groups.values()].slice(0,term||exact?undefined:Math.max(seedLimit,catalogLimit,records.length)).map(group=>{
        const reference=findBrandReference(group.brand), status=brandCardPresentation(reference)
        const alias=brandAliasesFor(group.brand).find(item=>/[\u0600-\u06ff]/.test(item)&&normalizeBrandText(item)!==normalizeBrandText(group.brand))
        return <details data-testid="unified-brand-result" key={brandGroupKey(group.brand)} open={Boolean(exact)} className={"min-w-0 rounded-2xl border p-3 lg:col-span-2 "+(status.tone==='boycott'?'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/30':'border-line bg-white dark:border-night-line dark:bg-night-2')}>
          <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <span className="flex min-w-0 items-center gap-3"><BrandMark brand={group.brand}/>
            <span className="min-w-0 flex-1"><span dir="auto" className="block break-words text-sm font-extrabold text-nile [overflow-wrap:anywhere] sm:text-base dark:text-white">{group.brand}</span>{alias&&!en&&<span className="text-xs text-slate-500">{alias}</span>}</span></span>
            <span className={'rounded-lg px-2.5 py-1 text-xs font-bold '+BRAND_STATUS_TONES[status.tone]}>{tr(status.ar,status.en)}</span>
          </summary>
          <div className="mt-3 space-y-3 border-t border-line pt-3 dark:border-night-line"><BrandSourceDetails row={reference} tr={tr}/>{group.rows.length>0&&<details open={Boolean(exact)}><summary className="cursor-pointer text-sm font-bold">{tr('المنتجات المتاحة للشركة','Available product records')}</summary><div className="mt-3 grid gap-3 lg:grid-cols-2">{group.rows.map(renderRow)}</div></details>}</div>
        </details>
      })}
      {browsing?(loose.length>0&&<p className="text-xs leading-5 text-slate-500 lg:col-span-2">{tr(loose.length+' سجل بدون علامة تجارية معروفة بيظهر بالبحث بالاسم أو الباركود بس.',loose.length+' records without a known brand appear only in name or barcode search.')}</p>):loose.map(renderRow)}
    </>
  })()}
    </div>
    {browsing&&state==='ready'&&bundledMatches.length>0&&<p className="text-xs text-slate-600 dark:text-slate-300" role="status">{tr('يتوفر كتالوج محلي بمصادر لعدد '+bundledMatches.length+' منتج للاستكشاف. السجلات المحلية ليست اعتمادًا من الداشبورد، وغياب حكم المقاطعة لا يعني عدم المقاطعة.','There are '+bundledMatches.length+' sourced bundled catalogue items to browse. Bundled records are not dashboard approvals, and unknown does not mean not boycotted.')}</p>}
    {hiddenCount>0&&<button type="button" className={link} onClick={()=>setShowUnconfirmed(true)}>{tr('اعرض '+hiddenCount+' منتج معندناش معلومات عن موقفه (من Open Food Facts)','Show '+hiddenCount+' items with no boycott status information (from Open Food Facts)')}</button>}
    {browsing&&state==='ready'&&bundledMatches.length>catalogLimit&&<button type="button" className={action} onClick={()=>{setCatalogLimit(n=>n+25);setShowUnconfirmed(true)}}>{tr('استكشف منتجات محلية أكتر','Browse more bundled products')}</button>}
    {(hasLocalMore||(!term&&!exact&&independentRefs.length>seedLimit))&&<button type="button" className={action} onClick={()=>setSeedLimit(n=>n+25)}>{tr('نتائج أكتر','More results')}</button>}
    {!exact&&page&&<button type="button" className={action} disabled={state==='loadingMore'} onClick={more}>
      {state==='loadingMore'?tr('جاري التحميل…','Loading…'):state==='errorMore'?tr('جرّب تحميل المزيد تاني','Retry loading more'):tr('نتائج أكتر','More results')}
    </button>}

  </div>
}

import PublicProductHistory from './PublicProductHistory'
import { PRODUCT_REVIEW_INTENTS, ALTERNATIVE_TO_MAX, productReviewIntentProblem } from '../utils/productReviewIntent.js'
import { productsSearchAssistantText as psa } from '../utils/productsSearchAssistantI18n'
import { arCount, PRODUCT_RECORD_FORMS } from '../utils/arPlural'
import ProductSheet from './ProductSheet'
import { prepareProductImage } from '../utils/productImageUpload'
import { useEffect, useMemo, useRef, useState } from 'react'
import { askConfirm } from '../utils/askConfirm'
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { Camera, ChevronDown, CupSoda, ExternalLink, Info, Package, PackageSearch, Search, SprayCan, Heart, UtensilsCrossed, Wheat } from 'lucide-react'
import { auth, db } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { alternativesFor, codeFromScan, currentProductClassification, displayBarcode, gs1CountryHint, isValidProductImage, PRODUCT_CATEGORIES, PRODUCT_REVIEW_DIMENSIONS, PRODUCT_SEARCH_MAX, productBrowseKey, productBrowseKeys, productCriteria, productSearchKeys, productSearchText } from '../utils/products'
import { EGYPT_PRODUCTS_SEED } from '../data/productsSeed'
import { mergeProductSources } from '../utils/productMerge'
import { missReportState, reportBarcodeMiss, silentAutoReportState, validMissCode } from '../utils/barcodeMiss'
import { watchBarcode, readWatched } from '../utils/barcodeWatch'
import { nextScanHold } from '../utils/scanHold'
import { brandAliasesFor, canonicalBrandKey } from '../data/brandAliases'
import { blockedBrandToken } from '../utils/brandNameGuard'
import { productSearchText as normalizeBrandText } from '../utils/products'
const brandGroupKey = canonicalBrandKey
// A source can list one brand as "Almarai, المراعي". Use the part we have a reviewed reference for, so one brand is one entry.
const resolveListedBrand = name => { if (!/[,،]/.test(name)) return name; const hit = name.split(/[,،]/).map(x => x.trim()).filter(Boolean).find(x => !blockedBrandToken(x) && findBrandReference(x)); return hit || name }
// Display name in one language: when a source gives "Almarai, المراعي", show the Arabic part.
const oneLanguageBrand = name => {
  const parts = String(name || '').split(/\s*[,،/]\s*/).filter(Boolean)
  if (parts.length > 1) return parts.find(part => /[\u0600-\u06FF]/.test(part)) || parts[0]
  return String(name || '')
}
// A product with no brand field but a known brand as its first word joins that brand's group.
const inferBrandFromName = name => {
  const first = String(name || '').trim().split(/\s+/)[0]
  // A flavour or a product type never names a brand: «Mango juice» is a drink, not the Mango label.
  if (!first || blockedBrandToken(first)) return ''
  return brandAliasesFor(first).length ? first : ''
}

import { BrandSourceDetails, BRAND_STATUS_TONES } from './BrandReference'
import BrandMark from './BrandMark'
import { BRAND_POLICY_RELATIONSHIPS } from '../data/brandPolicyRelationships'
import { useBrandReference } from '../utils/useBrandReference'
import { brandCardPresentation, brandProminenceRank, findBrandReference, brandReferenceMatches, getBrandReferenceRows } from '../utils/brandPresentation'
import { brandForBarcode } from '../utils/brandPrefix'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent } from '../utils/appContent'
import { uiTextMap } from '../utils/uiText'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { arDate } from '../utils/dateFormat.js'
import { failureText } from '../utils/failureText'
import SourcesLink from './SourcesLink'

const input = 'min-w-0 w-full rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night'
const action = 'rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white disabled:opacity-50'
const label = {
  listed: ['مقاطعة', 'Boycott', 'bg-rose-100 text-rose-900'],
  reviewed: ['مراجعة قديمة (مش حكم)', 'Earlier review (not a verdict)', 'bg-slate-100 text-slate-700'],
  unknown: ['', '', 'bg-slate-100 text-slate-700']
}
// The bundled directory is the source of truth. Search, browse and barcode lookups read no Firestore (free-tier limits).
// Flip to true only to re-enable the old per-search server reads.
const REMOTE_PRODUCTS = false
const btnMain = 'flex w-full items-center justify-center gap-1 rounded-xl bg-brand px-4 py-2.5 text-center text-xs font-bold text-white disabled:opacity-60'
const btnSoft = 'flex w-full items-center justify-center gap-1 rounded-xl border border-brand/40 bg-white px-4 py-2.5 text-center text-xs font-bold text-brand disabled:opacity-60 dark:border-mint/40 dark:bg-night-2 dark:text-mint'
const link = 'inline-flex items-center gap-1 break-words font-bold text-brand underline dark:text-mint'


const seedProductsList = EGYPT_PRODUCTS_SEED.map(row => ({
  ...row,
  searchKeys: productSearchKeys(row),
  browseKeys: productBrowseKeys(row)
}))
// Neutral catalogue rows (classification 'unknown', no campaign label) taken from Open Food Facts
// (ODbL). Three chunks, all lazy so none of them sits in the main bundle: the original Open Food
// Facts rows, the Egypt-tagged extract and the 622 (GS1 Egypt) extract, the last two built from
// the 15 Dec 2026 dump. Identity is the barcode, so mergeProductSources folds them into one list
// without duplicates; the richer Egypt rows go first so their images and categories fill the gaps.
const offReady = Promise.all([
  import('../data/productsOpenFoodFacts.json'),
  import('../data/productsOffEgypt.json'),
  import('../data/productsOffEgypt622.json')
]).then(([base, egypt, gs1]) => {
  const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [...egypt.default, ...gs1.default, ...base.default])
  seedProductsList.length = 0
  for (const row of merged) seedProductsList.push({ ...row, searchKeys: productSearchKeys(row), browseKeys: productBrowseKeys(row) })
}).catch(() => {})
// The seed's stored browse keys carry the criteria version of their import day; the live
// classification filter stamps the CURRENT version, so a whole-key match can come back empty
// and surface «الدليل ما اتحمّلش» even though local rows exist. Match facet by facet, and for
// classification match the value (the card re-computes the verdict live under current criteria).
function seedBrowseMatch(row, browseKey) {
  if (!browseKey || browseKey === '[]') return true
  if (row.browseKeys.includes(browseKey)) return true
  let entries
  try { entries = JSON.parse(browseKey) } catch { return false }
  if (!Array.isArray(entries)) return false
  return entries.every(([key, value]) => {
    if (key === 'classification') {
      const stamp = String(value).indexOf(':')
      const want = stamp > -1 ? String(value).slice(stamp + 1) : String(value)
      const version = stamp > -1 ? String(value).slice(0, stamp) : ''
      if ((row.classification || 'unknown') !== want) return false
      return !row.criteriaVersion || !version || row.criteriaVersion === version
    }
    return row.browseKeys.includes(JSON.stringify([[key, value]]))
  })
}
function filterSeedProducts(term, browseKey, exact) {
  if (exact) return seedProductsList.filter(r => r.gtin === exact || r.id === exact)
  return seedProductsList.filter(r => {
    if (term && !r.searchKeys.includes(term)) return false
    if (!seedBrowseMatch(r, browseKey)) return false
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
const CATEGORY_ICONS = { drinks: CupSoda, food: Wheat, restaurants: UtensilsCrossed, personal: Heart, cleaning: SprayCan, home: Package, other: Package }

export default function ProductsDirectory({ lang = 'ar', title, initialQuery = '', onConsumeInitialQuery }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  const BOYCOTT_BRAND_REFERENCE = useBrandReference()
  const en = lang === 'en'
  const criteria=usePublishedConfig('productCriteria',productCriteria)
  const tr = (ar, english) => en ? english : ar
  const [search, setSearch] = useState(() => String(initialQuery || '').trim())
  useEffect(() => {
    const q = String(initialQuery || '').trim()
    if (!q) return
    setSearch(q)
    onConsumeInitialQuery?.()
  }, [initialQuery])
  const [filters,setFilters] = useState({})
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(null)
  const [browseFallback,setBrowseFallback]=useState(false)
  const [serverPage,setServerPage]=useState(false)
  const [seedLimit,setSeedLimit]=useState(25)
  const [reload, setReload] = useState(0)
  const [match, setMatch] = useState(undefined)
  const [watchState, setWatchState] = useState('')
  const [state, setState] = useState('loading')
  const [scanMessage, setScanMessage] = useState('')
  const [scanHold, setScanHold] = useState(null)
  const [scanChoices, setScanChoices] = useState(null)
  const [reportState, setReportState] = useState('')
  const [reportError, setReportError] = useState('')
  const [camera, setCamera] = useState(false)
  const video = useRef(null)
  const [history, setHistory] = useState(null)
  const [sheetRow, setSheetRow] = useState(null)
  const [showSuggest, setShowSuggest] = useState(false)
  const [suggestTarget,setSuggestTarget]=useState(null),[suggestDirty,setSuggestDirty]=useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [sharing,setSharing]=useState('')
  const [suggestImg,setSuggestImg]=useState(''),[suggestImageBusy,setSuggestImageBusy]=useState(false),[suggestImageMessage,setSuggestImageMessage]=useState('')
  const suggestRequest=useRef(null),suggestEpoch=useRef(0),suggestLock=useRef(false)
  const cancelSuggestImage=()=>{suggestEpoch.current++;suggestRequest.current?.abort();suggestRequest.current=null;setSuggestImageBusy(false);setSuggestImageMessage('')}
  const openSuggest=()=>{
    if(busy||showSuggest)return
    const target=visible.length===1?visible[0]:null
    cancelSuggestImage();setSuggestImg('');setSuggestDirty(false);setStatus('')
    setSuggestTarget({productId:target?.__bundled?'':target?.id||'',name:target?.name||'',gtin:exact||'',sourceOptional:!!exact})
    setShowSuggest(true)
  }
  const toggleSuggest=async()=>{
    if(busy)return
    if(!showSuggest){openSuggest();return}
    if((suggestDirty||suggestImg||suggestImageBusy)&&!(await askConfirm({message:tr('فيه اقتراح أو صورة غير مبعوتة. تتجاهل المسودة وتقفل؟','Discard this unsent suggestion and photo?'),confirmText:tr('تجاهل','Discard')})))return
    cancelSuggestImage();setSuggestImg('');setSuggestTarget(null);setSuggestDirty(false);setShowSuggest(false)
  }
  useEffect(()=>()=>{suggestEpoch.current++;suggestRequest.current?.abort()},[])
  const uploadSuggestImage=async event=>{
    const picked=event.target.files?.[0];event.target.value=''
    if(!picked||busy)return
    cancelSuggestImage();const epoch=suggestEpoch.current,controller=new AbortController()
    suggestRequest.current=controller;setSuggestImageBusy(true)
    try{
      const value=await prepareProductImage(picked,{signal:controller.signal})
      if(epoch!==suggestEpoch.current)return
      setSuggestImg(value);setSuggestDirty(true);setSuggestImageMessage(tr(tx('products-draft-photo-ready'),'Photo ready. Not sent yet.'))
    }catch{if(epoch===suggestEpoch.current)setSuggestImageMessage(tr('اختار صورة JPG أو PNG أو WebP أو GIF سليمة، بحد أقصى 10 ميجابايت وأبعاد 8192 بكسل. الصورة السابقة محفوظة.','Use a valid JPG, PNG, WebP or GIF up to 10 MiB and 8192 pixels per edge. Previous photo kept.'))}
    finally{if(epoch===suggestEpoch.current){suggestRequest.current=null;setSuggestImageBusy(false)}}
  }
  const file = useRef(null)
  const size = 25
  const exact = codeFromScan(search)
  const brandRows = getBrandReferenceRows()
  const brandHit = useMemo(() => exact && !match ? brandForBarcode(exact, brandRows) : null, [exact, match, brandRows])
  const brandHitVerdict = brandHit ? brandCardPresentation(brandHit) : null
  // A chip may only print a verdict somebody gave, and it has to say whose verdict it is: on this card the
  // judgement is the brand's, and the scanned product has no record of its own. A brand nobody ruled on, and a
  // barcode with no brand, both say the true thing we know - there is no record - rather than «no verdict»,
  // which reads as if we looked and came up short.
  const brandRuled = !!brandHit && brandHitVerdict.tone !== 'unknown' && !brandHitVerdict.needsReview
  const noRecordLabel = en ? 'Not in our records' : 'منتج مش مسجّل عندنا'
  // A source with no date says nothing about how current the verdict is. The row carries the day it was
  // read, so the card prints it next to the source, as its own field and never inside a sentence.
  const brandReviewedAt = useMemo(() => arDate(brandHit?.checkedAt || ''), [brandHit])
  // Where the barcode is registered, from the GS1 prefix. It is a fact about the number, not a verdict:
  // the same number can be on a product made anywhere.
  const gs1Hint = useMemo(() => exact ? gs1CountryHint(exact) : null, [exact])
  const watching = useMemo(() => Boolean(exact) && readWatched().includes(exact), [exact, watchState])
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
      const code={'section_inactive':'permission-denied','index_required':'failed-precondition'}[payload.error]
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
    setRecords(previous=>append?[...previous,...finalRows]:finalRows)
    setPage(result.next)
    setState('ready')
  }
  const applyPage = (result, append) => {
    const docs=result.docs.slice(0,size)
    const rows=docs.map(row=>({...row.data(),id:row.id}))
    const finalRows = append ? rows : mergeWithSeed(rows, term, browseKey, exact)
    setRecords(previous=>append?[...previous,...finalRows]:finalRows)
    setPage(result.docs.length>size ? docs.at(-1) : null)
    setState('ready')
  }
  useEffect(() => {
    let current = true
    setRecords([]);setPage(null);setBrowseFallback(false);setServerPage(false)
    setState(exact||term.length===1?'ready':'loading')
    if (exact||term.length===1) return
    const timer = setTimeout(() => {
      const run=async()=>{
        try{
          await offReady
          if(!REMOTE_PRODUCTS){if(current)applySeedFallback();return}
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
          if(current){const seed=filterSeedProducts(term,browseKey,exact);if(seed.length){applySeedFallback()}else setState(error.code==='failed-precondition'?'index':error.code==='permission-denied'?'denied':'error')}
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
    }catch{if(termRef.current===requestKey)setState('errorMore')}
  }
  useEffect(() => {
    let current = true
    setMatch(undefined)
    setReportState('');setWatchState('');setReportError('')
    // An unknown barcode goes to review by itself: the number alone, nothing about the person. The card
    // prints what that send actually returned, so it never claims a send that did not happen.
    if (exact&&!REMOTE_PRODUCTS) offReady.then(async () => {
      if(!current)return
      const local=filterSeedProducts('', '[]', exact)[0]||null
      setMatch(local)
      if(local||!validMissCode(exact))return
      const result=await reportBarcodeMiss(exact)
      if(current)setReportState(silentAutoReportState(result))
    }).catch(()=>{if(current)setMatch(null)})
    else if (exact) offReady.then(async () => {
      let found=null
      try {
        const result=await getDocFromServer(doc(db, 'products', exact))
        found=result.exists() && result.data().listed === true ? { ...result.data(), id:result.id } : (filterSeedProducts('', '[]', exact)[0] || null)
      } catch (error) {
        try{
          if(error.code!=='permission-denied')throw error
          const page=await readPublicPage('',exact)
          found=page.rows[0]||filterSeedProducts('', '[]', exact)[0]||null
        }catch{found=filterSeedProducts('', '[]', exact)[0]||false}
      }
      if(!current)return
      setMatch(found)
      // The live directory reports an unknown barcode by itself too, the same way the bundled one does:
      // the number alone, nothing about the person, and only when the read really found no record.
      if(found===null&&validMissCode(exact)){
        const reported=await reportBarcodeMiss(exact)
        if(current)setReportState(silentAutoReportState(reported))
      }
    })
    return () => { current = false }
  }, [exact,reload])
  useEffect(()=>{
    if(!exact||!match||typeof match!=='object')return
    setSheetRow(current=>current&&current.id===match.id?current:match)
  }, [exact,match])
  // There is no separate shelf for records with no verdict, and no control that hides them: a product
  // without a ruling is still a product in the catalogue and lists exactly like the rest.
  const allVisible = exact ? (match ? [match] : []) : records
  // Offline/seed fallback pages locally: 25 at a time, like the server path.
  const localPaged = !exact && browseFallback && !serverPage && !page
  const visible = localPaged ? allVisible.slice(0, seedLimit) : allVisible
  const hasLocalMore = localPaged && allVisible.length > visible.length
  const pending = exact ? match === undefined : state === 'loading'
  const failed = exact ? match === false : ['error','index','denied'].includes(state)
  const shortSearch = !exact && term.length === 1
  const independentRefs = !exact && !Object.values(filters).some(Boolean) ? [...BOYCOTT_BRAND_REFERENCE.map(row=>findBrandReference(row.brand)),...BRAND_POLICY_RELATIONSHIPS.filter(row=>!BOYCOTT_BRAND_REFERENCE.some(ref=>canonicalBrandKey(ref.brand)===canonicalBrandKey(row.brand))).map(row=>findBrandReference(row.brand))].filter(row=>brandReferenceMatches(row,search)) : []
  const empty = !pending && !failed && !shortSearch && !visible.length && !independentRefs.length
  const narrowed = Boolean(exact || term || browseKey !== '[]')
  const errorText = state === 'index' && !exact
    ? tr(tx('products-index-not-ready'), 'The search index is not ready. Try the full barcode.')
    : state === 'denied' && !exact
      ? tr(tx('products-directory-unavailable'), 'The public directory is currently unavailable.')
      : tr(tx('products-directory-failed'), 'Could not load the directory. Check your connection and try again.')
  useEffect(()=>{
    if(!camera)return
    let active=true
    let scanner
    let held=false
    // A scan that ends without a code keeps the screen in the scan: the message stays, and the two
    // retry buttons under it are the way back in, so nothing drops the person at the start.
    const finish=(message,{keepCamera=false}={})=>{
      if(!active)return
      setScanMessage(message)
      if(!keepCamera)setCamera(false)
    }
    // The no-barcode timeout speaks only for a scan that has read nothing at all.
    const timer=setTimeout(()=>{if(!held)finish(tx('products-no-barcode'),{keepCamera:true})},45000)
    ;(async()=>{
      const cap=window.Capacitor
      if(cap?.isNativePlatform?.()&&cap?.Plugins?.RafeeqSystem?.ensureCameraPermission){
        const perm=await cap.Plugins.RafeeqSystem.ensureCameraPermission().catch(()=>({granted:false}))
        if(!active)return
        if(!perm?.granted){finish(psa(lang,'اسمح بإذن الكاميرا من إعدادات التطبيق أو اختار صورة باركود.'));return}
      }
      const {scanProductVideo}=await import('../utils/productScanner')
      if(!active)return
      const controls=await scanProductVideo(video.current,
        // A steady code is held on screen for the person to confirm; it is never looked up on its own.
        code=>{if(!active)return;held=true;setScanHold(current=>nextScanHold(current,code));setScanMessage('');setCamera(false)},
        message=>{if(active)setScanMessage(message)},
        {onCandidate:(code,reads)=>{if(!active)return;held=true;setScanChoices(null);setScanHold({code,reads,steady:reads>=2});setScanMessage('')},
         onAmbiguous:codes=>{if(!active)return;held=true;setScanHold(null);setScanChoices(codes);setScanMessage('');setCamera(false)}})
      if(active)scanner=controls
      else controls.stop()
    })().catch(()=>finish(tx('products-camera-failed')))
    return ()=>{active=false;clearTimeout(timer);scanner?.stop()}
  },[camera])
  const scan = async event => {
    const image=event.target.files?.[0]
    event.target.value=''
    if(!image)return
    setScanMessage(tx('products-reading-image'))
    try {
      if(image.size>12*1024*1024)throw new Error('large image')
      const {scanProductImage}=await import('../utils/productScanner')
      const code=await scanProductImage(image)
      if(!code)throw new Error('missing code')
      setCamera(false)
      setScanHold(current=>nextScanHold(current,code))
      setScanMessage('')
    }catch{setScanMessage(tx('products-barcode-unread'))}
  }
  const acceptScan=code=>{
    if(!code)return
    setScanHold(null);setScanChoices(null);setScanMessage('');setCamera(false);setSearch(displayBarcode(code))
  }
  // The report goes by itself on the result screen; this only repeats a send that did not land.
  const reportUnknown=async()=>{
    if(reportState==='sending'||!validMissCode(exact))return
    setReportState('sending')
    const result=await reportBarcodeMiss(exact)
    setReportState(missReportState(result))
  }
  // The queue takes a real account, so an anonymous session is offered the sign-in and the report then
  // goes on its own, without a second button to press.
  const signInForReport=async()=>{
    if(reportState==='sending'||!validMissCode(exact))return
    setReportError('');setReportState('sending')
    const {signInWithGoogle,googleErrorText}=await import('../utils/googleAuth')
    try{await signInWithGoogle()}catch(error){setReportState('signin');setReportError(googleErrorText(error));return}
    const result=await reportBarcodeMiss(exact)
    setReportState(missReportState(result))
  }
  const watchUnknown=async()=>{
    if(watchState==='sending'||!validMissCode(exact))return
    setWatchState('sending')
    const result=await watchBarcode(exact)
    setWatchState(result==='watching'?'watching':result==='already'?'already':'failed')
  }
  const suggest = async event => {
    event.preventDefault()
    if(suggestLock.current||suggestImageBusy||suggestRequest.current)return
    const data = new FormData(event.currentTarget)
    const intentProblem = productReviewIntentProblem(data.get('reviewIntent'), data.get('alternativeTo') || '')
    if (intentProblem) {
      setStatus(intentProblem === 'اختار نوع مراجعة المنتج' ? tr(intentProblem, 'Choose the product review type') : tr(intentProblem, 'Enter the product this is an alternative for'))
      return
    }
    const user = auth.currentUser
    if (!user?.emailVerified) { setStatus(tr('سجّل الدخول بحساب ببريد مؤكد عشان تبعت الاقتراح.', 'Sign in with a verified email to submit.')); return }
    suggestLock.current=true;setBusy(true); setStatus('')
    try {
      const response = await fetch(apiUrl('/api/account'), {
        method:'POST', headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
        body:JSON.stringify({action:'product_suggest',value:{...Object.fromEntries(data),productId:suggestTarget?.productId||'',...(suggestImg?{imageUrl:suggestImg}:{})}})
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      cancelSuggestImage();setShowSuggest(false);setSuggestTarget(null);setSuggestDirty(false); setSuggestImg(''); setStatus(tr('الاقتراح وصل لرادار للمراجعة.', 'Suggestion sent to Radar for review.'))
    } catch (error) { setStatus(failureText(error, en ? 'en' : 'ar') || tr(tx('products-suggestion-failed'), 'Could not send the suggestion.')) }
    finally { suggestLock.current=false;setBusy(false) }
  }

  const shareProduct=async(row,classification)=>{
    if(sharing)return
    setSharing(row.id);setStatus('')
    try{
      const {generateStudioCardPng,shareOrDownloadPngBlob}=await import('../utils/familyCard')
      const name=(en?row.nameEn:row.name)||row.name||row.nameEn
      const policy=findBrandReference(row.brand)
      const inherited=policy?.tier==='rafeeq-verified-family-policy'
      const cardHost=value=>{try{return new URL(value).hostname.replace(/^www\./,'')}catch{return String(value||'')}}
      const policyNote=inherited?[
        tr('مقاطعة حسب سياسة رفيق','Rafeeq policy boycott'),
        policy.campaignTarget?tr('استهداف: ','Campaign target: ')+policy.campaignTarget:'',
        policy.source?tr('المصدر: ','Source: ')+cardHost(policy.source):'',
        policy.relationship?.source?tr('الملكية: ','Ownership: ')+cardHost(policy.relationship.source):''
      ].filter(Boolean).join('\n'):''
      const facts=[label[classification][en?1:0],policyNote,!inherited&&row.campaign&&classification!=='unknown'?[row.campaign,row.reason].filter(Boolean).join('\n'):'',
        row.alternatives?.length?tr('بدائل لها مصادر: ','Sourced alternatives: ')+row.alternatives.map(item=>item.name).join(' · '):''].filter(Boolean)
      const image=await generateStudioCardPng({title:name,kind:'product',source:row.source,
        body:facts.join('\n').slice(0,650),attribution:tr('آخر مراجعة: ','Reviewed: ')+arDate(row.verifiedAt)+' · '+new URL(row.source).hostname},'portrait')
      if(!image)throw new Error('empty card')
      await shareOrDownloadPngBlob(image,'rafeeq-product.png',name,{preview:true})
    }catch{setStatus(tr(tx('products-card-failed'),'The product card could not be generated.'))}
    finally{setSharing('')}
  }

  return <div className="w-full min-w-0 space-y-3">
    <div className="flex justify-end"><SourcesLink lang={lang} className="text-xs" /></div>
    <div className="rf-field flex items-center gap-2 rounded-2xl border border-line bg-white px-3 dark:border-night-line dark:bg-night-2"><Search className="shrink-0 text-brand dark:text-mint" size={18} aria-hidden="true"/><input className="min-h-12 min-w-0 flex-1 bg-transparent text-sm" type="search" value={search} maxLength={PRODUCT_SEARCH_MAX} onChange={event=>setSearch(event.target.value)} aria-label={tr(tx('products-search-placeholder'), 'Product, company or barcode')} placeholder={tr(tx('products-search-placeholder'),'Product, company or barcode')}/></div>
    {browsing&&<div className="space-y-3 rounded-2xl border border-line p-4 dark:border-night-line">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!filters.classification&&!filters.alternatives} className="rf-tap rounded-xl border border-line px-3 py-1.5 text-sm font-bold aria-pressed:bg-brand aria-pressed:text-white dark:border-night-line" onClick={()=>setFilters({})}>{tr('الكل','All')}</button>
        <button type="button" aria-pressed={filters.classification==='listed'} className="rf-tap rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-bold text-rose-900 aria-pressed:bg-rose-600 aria-pressed:text-white dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200" onClick={()=>setFilters({classification:'listed'})}>{tr('مقاطعة','Boycott')}</button>
        <button type="button" aria-pressed={filters.alternatives==='yes'} className="rf-tap rounded-xl border border-line px-3 py-1.5 text-sm font-bold aria-pressed:bg-brand aria-pressed:text-white dark:border-night-line" onClick={()=>setFilters({alternatives:'yes'})}>{tr(tx('products-with-alternatives'),'With alternatives')}</button>
      </div>
      <div className="flex flex-wrap gap-1.5 px-1 pb-0.5" aria-label={tr(tx('products-categories'),'Categories')}>
        {[['',tr(tx('products-all-sections'),'All categories')],...Object.entries(PRODUCT_CATEGORIES).map(([key,name])=>[key,name[en?1:0]])].map(([key,name])=>
          <button key={key} type="button" aria-pressed={(filters.category||'')===key} className="rf-tap rounded-full border border-line px-3 py-1 text-xs font-bold aria-pressed:bg-brand aria-pressed:text-white dark:border-night-line" onClick={()=>setFilters(current=>({...current,category:key}))}>{name}</button>)}
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-bold">{tr(tx('products-filter-heading'),'Filter records')}</summary>
        <form key={Object.keys(filters).length===0?'empty':'filtered'} className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={event=>{
          event.preventDefault()
          const entries=Object.fromEntries(new FormData(event.currentTarget))
          setFilters(current=>({...entries,category:current.category,alternatives:current.alternatives}))
        }}>
          {[['origin',tr(tx('products-field-origin'),'Country of origin')],['company',tr(tx('products-field-brand'),'Brand or company')],['campaign',tr(tx('products-field-campaign'),'Campaign name')]].map(([key,name])=><label key={key} className="grid gap-1 text-sm">{name}<input name={key} maxLength={90} defaultValue={filters[key]||''} className={input}/></label>)}
          <label className="grid gap-1 text-sm">{tr(tx('products-review-result'),'Review result')}<select name="classification" defaultValue={filters.classification||''} className={input}>
            <option value="">{tr('الكل','All')}</option><option value="listed">{tr('مدرج ضمن حملة','Listed by a campaign')}</option>
          </select></label>
          <div className="flex flex-wrap gap-2"><button className={action}>{tr(tx('products-apply-filters'),'Apply filters')}</button><button type="button" className={link} onClick={()=>setFilters({})}>{tr(tx('products-clear-filters'),'Clear filters')}</button></div>
        </form>
      </details>
    </div>}
        <div className="grid grid-cols-2 gap-2">
      <button className="rf-tap flex min-h-11 w-full items-center justify-center rounded-xl bg-brand px-2 py-2 text-center text-xs font-bold leading-tight text-white" type="button" onClick={()=>{setScanChoices(null);setScanMessage('');setCamera(value=>!value)}} aria-expanded={camera}><span className="min-w-0"><Camera className="me-1 inline align-[-2px]" size={15} aria-hidden="true"/>{camera?(en?'Close camera':tx('products-close-camera')):(en?'Scan a product barcode':tx('products-scan-barcode'))}</span></button>
      <input hidden ref={file} type="file" accept="image/*" onChange={scan}/>
      <button className="rf-tap min-h-11 w-full rounded-xl border border-line px-2 py-2 text-center text-xs font-bold leading-tight text-brand dark:border-night-line dark:text-mint" type="button" onClick={()=>{setCamera(false);file.current?.click()}}>{psa(lang, "اختار صورة باركود")}</button>
    </div>
    {scanChoices&&<div className="space-y-2 rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
      <p className="text-xs font-bold text-amber-900 dark:text-amber-100">{tr(tx('products-scan-ambiguous-title'),'More than one product in the frame')}</p>
      <p className="text-xs leading-5 text-amber-900 dark:text-amber-100">{tr(tx('products-scan-ambiguous-help'),'Move closer to one product and scan again, or pick the number you meant.')}</p>
      <div className="space-y-2">{scanChoices.map(code=><button key={code} type="button" className={btnSoft} onClick={()=>acceptScan(code)}><bdi dir="ltr" className="text-base font-extrabold tracking-[0.15em]">{displayBarcode(code)}</bdi></button>)}</div>
      <button type="button" className={btnMain} onClick={()=>{setScanChoices(null);setScanMessage('');setCamera(true)}}>{tr(tx('products-scan-again'),'Scan again')}</button>
    </div>}
    {scanHold&&<div className="space-y-2 rounded-2xl border-2 border-brand/30 bg-white p-3 dark:border-mint/30 dark:bg-night-2">
      <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{tr(tx('products-scan-hold-title'),'We read this barcode')}</p>
      <p dir="ltr" className="select-all text-center text-2xl font-extrabold tracking-[0.15em] text-nile dark:text-white">{displayBarcode(scanHold.code)}</p>
      <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{tr(tx('products-scan-hold-check'),'Check it is the number on the product before you continue.')}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={btnMain} onClick={()=>acceptScan(scanHold.code)}>{tr(tx('products-scan-accept'),'Show the product')}</button>
        <button type="button" className={btnSoft} onClick={()=>{setScanHold(null);setScanMessage('');setCamera(true)}}>{tr(tx('products-scan-again'),'Scan again')}</button>
      </div>
    </div>}
    {camera&&<div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
      <div className="relative h-36 w-full overflow-hidden rounded-xl bg-night sm:h-44"><video ref={video} muted playsInline className="h-full w-full object-cover"/><span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-1/2 h-0.5 -translate-y-1/2 bg-rose-500/80"/><span aria-hidden="true" className="pointer-events-none absolute inset-x-4 inset-y-5 rounded-lg border-2 border-white/70"/></div>
      <p className="text-sm">{psa(lang,'وجّه الكاميرا للباركود وخلي الرقم واضح جوه الصورة.')}</p>
    </div>}
    {scanMessage&&<p role="status" className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100"><Info className="mt-0.5 shrink-0" size={16} aria-hidden="true"/><span className="min-w-0">{scanMessage}</span></p>}
    {scanMessage&&!camera&&!scanHold&&<div className="grid grid-cols-2 gap-2">
      <button type="button" className={btnMain} onClick={()=>{setScanMessage('');setCamera(true)}}>{tr(tx('products-scan-again'),'Scan again')}</button>
      <button type="button" className={btnSoft} onClick={()=>{setScanMessage('');file.current?.click()}}>{tr(tx('products-scan-from-image'),'Try a photo')}</button>
    </div>}
    {!exact&&<header className="space-y-1.5 rounded-3xl border border-line bg-white p-3 sm:p-5 dark:border-night-line dark:bg-night-2">
      <h1 className="sr-only">{title || tr(tx('products-switch-product'), 'Products directory')}</h1>
      <details className="max-w-prose text-xs leading-5 text-slate-500 dark:text-slate-400"><summary className="cursor-pointer font-bold">{tr('عن البيانات والمصادر والرخصة','About the data, sources and licence')}</summary><p className="mt-1">{tr('الدليل بيعرض المنتجات اللي ليها مصادر، وتاريخ مراجعتها، والبدائل المتاحة في كل سجل. عدم ظهور منتج كمقاطعة مش معناه إنه مش مقاطعة. ','Browse sourced products, review dates and documented alternatives. Not being listed as boycotted does not mean a product is not boycotted. ')}{tr('منتجات «معندناش معلومات كفاية لتحديد موقفها» (الاسم والباركود والعلامة) فيها معلومات من ','Items marked as not having enough information to determine their boycott status (name, barcode, brand) contain information from ')}<a className={link} href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>{tr(' (ومعاه مشروعيه الشقيقين: ',' (and its sister projects: ')}<bdi className="whitespace-nowrap">Open Beauty Facts</bdi>{tr(' و ',' and ')}<bdi className="whitespace-nowrap">Open Products Facts</bdi>{tr(')',')')}{tr('، المتاحة تحت رخصة ',', made available under the ')}<a className={link} href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>{tr('. المقتطف المستخدم هنا متاح بنفس الرخصة (مشاركة بالمثل) من ','. The extract used here is offered under the same licence (share-alike) at ')}<a className={link} href="/open-data/OPEN_FOOD_FACTS_NOTICE.md" target="_blank" rel="noreferrer">{tr('صفحة الإشعار','the notice page')}</a>{tr('.','.')}</p><p className="mt-2">{tr('الإضافات اختيرت عبر مرشح مصر في المصدر، ومش تحقق مستقل من بلد التصنيع أو توافر المنتج حاليًا. التغطية جزئية، واللي من غير حكم مش حكم بالمقاطعة ولا بعدمها.', 'Additions were selected with the source Egypt filter, not independent verification of manufacturing origin or current availability. Coverage is partial; unknown status is not a boycott or no-boycott verdict.')}</p></details>
    </header>}
    {pending&&<p className="text-sm" role="status">{tr(tx('products-loading-records'), 'Loading listings…')}</p>}
    {shortSearch&&<p className="text-sm" role="status">{tr(tx('products-min-two-chars'), 'Enter at least two characters.')}</p>}
    {failed&&<div className="space-y-2 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
      <p role="alert" className="text-sm">{errorText}</p>
      <button type="button" className={link} onClick={()=>setReload(value=>value+1)}>{tr(tx('products-retry'),'Retry')}</button>
    </div>}
    {empty&&<section className="space-y-2 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" role="status">
      <PackageSearch size={24} className="text-brand dark:text-mint" aria-hidden="true"/>
      <h2 dir="auto" className="text-base font-bold text-nile dark:text-white">{exact?(brandHit?brandHit.brand:tr('منتج غير معروف','Unknown product')):narrowed?tr(tx('products-no-match'),'No matching products'):tr(tx('products-none-published'),'No products published yet')}</h2>
      {exact&&<p className="text-xs font-medium text-slate-500 dark:text-slate-400">{tr('باركود ','Barcode ')}<bdi>{displayBarcode(exact)}</bdi></p>}
      {exact&&<span className={'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold '+(brandRuled?BRAND_STATUS_TONES[brandHitVerdict.tone]:label.unknown[2])}>{brandRuled?(en?'Brand: '+brandHitVerdict.en:'العلامة '+brandHitVerdict.ar):noRecordLabel}</span>}
      {exact&&brandHit&&<p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{tr(tx('products-not-added'),'The product itself has no record with us; the verdict above is the brand’s.')}</p>}
      {exact&&brandHit&&brandHit.prefixBasis&&<p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{en?'The prefix behind this number is inferred from the product catalogue, not from the brand page: ':'البريفيکس اللي ورا الرقم ده مستنتج من كتالوج المنتجات، مش من صفحة العلامة: '}<bdi>{Object.entries(brandHit.prefixBasis.counts).map(([prefix,count],index,all)=><span key={prefix} className="inline-block whitespace-nowrap" dir="ltr">{`${prefix} (${count}${en?(count===1?' product':' products'):(count>=3&&count<=10?' منتجات':' منتج')})`}{index<all.length-1?(en?',\u00A0':'، '):''}</span>)}</bdi></p>}
      {exact&&brandHit&&isValidHttpsUrl(brandHit.source)&&<div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">{brandReviewedAt&&<span className="text-slate-500 dark:text-slate-400">{en?'Last reviewed ':'آخر مراجعة '}<bdi dir="ltr">{brandReviewedAt}</bdi></span>}</div>}
      {exact&&!brandHit&&gs1Hint&&<p className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">{en?'Barcode registered in '+gs1Hint.en:'الباركود ده مسجّل في '+gs1Hint.ar}</p>}
      {!exact&&<p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{narrowed?tr('جرّب اسم تاني أو امسح الفلاتر.','Try another name or clear the filters.'):tr('تقدر تبعت اسم منتج ورابط مصدره لرادار، ويتضاف للدليل بعد المراجعة والنشر.','Send a product name and its source to Radar for review and publication.')}</p>}
      {!exact&&narrowed&&<button type="button" className={btnSoft} onClick={()=>{setFilters({});setSearch('')}}>{tr(tx('products-clear-search'),'Clear search and filters')}</button>}
      {exact&&<div className="space-y-2">
        {reportState===''&&<button type="button" className={btnSoft} onClick={reportUnknown}>{tr(tx('products-report-missing'),'بلّغ إن الباركود مش مسجّل')}</button>}
        {reportState==='sending'&&<p role="status" className="text-xs leading-5 text-slate-600 dark:text-slate-300">{tr(tx('products-report-sending'),'Sending…')}</p>}
        {reportState==='sent'&&<p role="status" className="text-xs font-semibold leading-5 text-emerald-800 dark:text-mint">{tr(tx('products-report-sent'),'Sent for review. The report went from your account with the barcode number and the time.')}</p>}
        {reportState==='already'&&<p role="status" className="text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">{tr(tx('products-report-already'),'This barcode was already sent for review from your account.')}</p>}
        {reportState==='signin'&&<>
          <p role="status" className="text-xs font-semibold leading-5 text-amber-800 dark:text-amber-200">{tr(tx('products-report-signin'),'The report only goes from your account, and you are not signed in. Sign in with Google and it goes by itself.')}</p>
          <button type="button" className={btnMain} onClick={signInForReport}>{tr(tx('products-report-signin-cta'),'Sign in with Google')}</button>
          {reportError&&<p role="alert" className="text-xs leading-5 text-rose-800 dark:text-rose-200">{reportError}</p>}
        </>}
        {reportState==='failed'&&<>
          <p role="status" className="text-xs font-semibold leading-5 text-rose-800 dark:text-rose-200">{tr(tx('products-report-failed'),'It did not send. Check your connection and try again.')}</p>
          <button type="button" className={btnMain} onClick={reportUnknown}>{tr(tx('products-retry'),'Try again')}</button>
        </>}
        {(reportState==='sent'||reportState==='already')&&<>
          {watching||watchState==='watching'||watchState==='already'
            ?<p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{tr(tx('products-watch-already'),'You will be told when it is added.')}</p>
            :<button type="button" className={btnMain} disabled={watchState==='sending'} onClick={watchUnknown}>{watchState==='sending'?tr(tx('products-watch-saving'),'Saving…'):tr(tx('products-watch'),'Tell me when it is added')}</button>}
          {watchState==='failed'&&<p role="status" className="text-xs leading-5 text-rose-800 dark:text-rose-200">{tr(tx('products-watch-failed'),'Could not save it. Try again later.')}</p>}
        </>}
        <button type="button" className={btnSoft} disabled={busy} onClick={openSuggest}>{tr(tx('products-add-data'),'Add the product details')}</button>
      </div>}
    </section>}
    {!exact&&<button type="button" className={action} disabled={busy} onClick={toggleSuggest}>{tr(tx('products-suggest'), 'Suggest a product or correction')}</button>}
    {showSuggest&&<form onSubmit={suggest} onChange={()=>setSuggestDirty(true)} className="grid min-w-0 grid-cols-1 gap-2 rounded-xl border border-line p-3 dark:border-night-line">
      <p className="text-xs break-words">{suggestTarget?.productId?tr('تصحيح للسجل: ','Correction for record: ')+suggestTarget.productId:tr('اقتراح للمراجعة، مش تعديل مباشر على سجل منشور.','Suggestion for review, not a direct edit to a published record.')}{tr(' تغيير البحث لا يغير هدف المسودة المفتوحة.',' Changing search does not change this draft target.')}</p>
      <input type="hidden" name="productId" value={suggestTarget?.productId||''}/>
      <label className="min-w-0">{tr('نوع طلب المراجعة', 'Review request type')}
        <select name="reviewIntent" defaultValue="unsure" className={input}>
          {Object.entries(PRODUCT_REVIEW_INTENTS).map(([key, label]) => <option key={key} value={key}>{tr(label.ar, label.en)}</option>)}
        </select>
      </label>
      <label className="min-w-0">{tr('لو اخترت بديل، بديل عن أي منتج؟', 'If suggesting an alternative, alternative for which product?')}
        <input name="alternativeTo" className={input} maxLength={ALTERNATIVE_TO_MAX} />
      </label>
      <label className="min-w-0">{tr(tx('products-name-label'),'Product name')}<input className={input} name="name" maxLength={100} required defaultValue={suggestTarget?.name||''}/></label>
      <label className="min-w-0">{tr(tx('products-source-optional'),'Source (optional with barcode)')}<input className={input} name="source" type="url" maxLength={500} dir="ltr"/><span className="mt-1 block text-xs leading-4 text-slate-500 dark:text-slate-400">{tr('اكتب رابط HTTPS أو باركود صحيح. الصورة بتساعد في المراجعة، لكنها مش بديل عن الرابط أو الباركود.','Enter an HTTPS link or a valid barcode. A photo helps reviewers, but is not a substitute for the link or barcode.')}</span></label>
      <label className="min-w-0">{tr(tx('products-barcode-optional'),'Barcode if available')}<input className={input} name="gtin" inputMode="numeric" maxLength={14} defaultValue={suggestTarget?.gtin||''} dir="ltr"/></label>
      <label className="grid min-w-0 gap-1 text-sm">{tr(tx('products-image-optional'),'Product photo or brand logo (optional)')}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} className="min-w-0 w-full max-w-full text-xs" onChange={uploadSuggestImage}/>
        {suggestImageMessage&&<span role="status" className="text-sm break-words">{suggestImageMessage}</span>}
        {suggestImageBusy&&<span role="status">{tr(tx('products-image-preparing'),'Preparing photo…')} <button type="button" onClick={cancelSuggestImage} className={link}>{tr(tx('products-image-cancel'),'Cancel photo preparation')}</button></span>}
        {suggestImg&&<span className="flex items-center gap-2"><img src={suggestImg} alt={tr(tx('products-suggestion-image-alt'),'Suggestion photo')} className="h-14 w-14 rounded-xl border border-line object-contain bg-white p-1"/><button type="button" disabled={busy} className={link} onClick={()=>{cancelSuggestImage();setSuggestImg('');setSuggestDirty(true)}}>{tr('حذف الصورة','Remove photo')}</button></span>}
      </label>
      <button className={action} type="submit" disabled={busy||suggestImageBusy}>{tr(tx('products-send-review'),'Send for review')}</button>
    </form>}
    {status&&<p role="status" className="text-sm">{status}</p>}
    <div className="grid gap-3 lg:grid-cols-2">
    {(()=>{const renderRow=row => {
      const policyReference=findBrandReference(row.brand)
      const inherited=policyReference?.tier==='rafeeq-verified-family-policy'
      const rawClass=inherited?'listed':currentProductClassification(row,criteria)
      // A row that carries its own corpus verdict keeps it on the card; only a row with no corpus verdict
      // falls back to "not enough information".
      const classification=rawClass==='reviewed'&&!row.verdict?'unknown':rawClass
      const hasSource=isValidHttpsUrl(row.source)
      const [ar, english, tone] = label[classification]
      const displayName=((en?row.nameEn:row.name)||row.name||row.nameEn||'').trim()
      const brandDuplicatesName=(row.brand||'').trim().toLowerCase()===displayName.toLowerCase()
      const secondaryName=((en?row.name:row.nameEn)||'').trim()
      const productLogoSrc=/^\/product-logos\/[A-Za-z0-9._-]+\.(?:webp|png|jpe?g)$/i.test(String(row.logo||'').trim())?String(row.logo).trim():''
      const imageSrc=isValidProductImage(row.imageUrl)?row.imageUrl.trim():productLogoSrc
      const brandLevel=Boolean(row.brand)&&(brandDuplicatesName||String(row.name||'').trim()===String(row.brand||'').trim())
      const barcodeDigits=displayBarcode(row.gtin)
      const nameKey=displayName.toLowerCase()
      const repeatedName=!exact&&!!barcodeDigits&&visible.some(item=>item.id!==row.id&&((en?item.nameEn:item.name)||item.name||item.nameEn||'').trim().toLowerCase()===nameKey&&canonicalBrandKey(item.brand||'')===canonicalBrandKey(row.brand||''))
      const variants=brandLevel&&exact?seedProductsList.filter(item=>item.id!==row.id&&canonicalBrandKey(item.brand||'')===canonicalBrandKey(row.brand||'')).slice(0,6):[]
      const facts=[[tr(tx('products-brand-label'),'Brand'),row.brand],[tr('الشركة الأم (من السجل)','Parent company (from record)'),row.parent],[tr('المنشأ (من السجل)','Origin (from record)'),row.origin],[tr('التصنيع (من السجل، مش متحقق)','Manufacture (from record, unverified)'),row.manufacture],[tr('الملكية (من السجل)','Ownership (from record, unverified)'),row.ownership]].filter(([,value])=>value)
      const scanView=exact
      return <article key={row.id} className="min-w-0 space-y-3 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night">
        <button type="button" onClick={()=>setSheetRow(row)} className="flex w-full items-center gap-3 text-start">
          {imageSrc
            ?<img src={imageSrc} alt={row.brand||row.name||''} loading="lazy" className="h-12 w-12 shrink-0 rounded-xl border border-line bg-white object-contain p-1 dark:border-night-line dark:bg-[#F1F3F2]/90" onError={e=>{e.currentTarget.style.display='none'}}/>
            :(()=>{const Icon=CATEGORY_ICONS[row.category]||Package;return <span aria-hidden="true" className={'grid h-11 w-11 shrink-0 place-items-center rounded-xl '+(classification==='listed'?'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200':classification==='unknown'?'bg-slate-100 text-slate-600 dark:bg-night-2 dark:text-slate-300':'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-mint')}><Icon size={22}/></span>})()}
          <div className="min-w-0 flex-1">
            <h2 dir="auto" className="text-lg font-bold leading-snug">{displayName}</h2>
            {secondaryName&&secondaryName!==displayName&&<p dir="auto" className="text-xs font-medium text-slate-500 dark:text-slate-400">{secondaryName}</p>}
            {brandLevel&&<p className="text-xs font-semibold text-amber-800 dark:text-amber-200">{tr('ده سجل على مستوى العلامة، مش منتج بعينه.','This is a brand-level record, not one specific product.')}</p>}
            {(repeatedName||scanView)&&barcodeDigits&&<p className="text-xs font-medium text-slate-500 dark:text-slate-400">{tr('باركود ','Barcode ')}<bdi>{barcodeDigits}</bdi></p>}
            {/* The same rule as the sheet, in the list: a brand outside the reference prints no verdict and no sentence
                (Ahmed, 20 Dec 2026). Only the case with no brand to look up says why, and it says only that. */}
            {!scanView&&!row.brand&&<p className="text-xs font-semibold text-amber-800 dark:text-amber-200">{tr('معندناش براند متحقق للمنتج ده، فمقدرناش نقيّمه.','We have no verified brand for this product, so we could not assess it.')}</p>}
            
            {!scanView&&PRODUCT_CATEGORIES[row.category]&&<p className="text-xs font-medium text-slate-500">{PRODUCT_CATEGORIES[row.category][en?1:0]}</p>}
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(ar||english)&&<span className={'inline-block rounded-full px-2.5 py-0.5 font-bold '+tone}>{en?english:ar}</span>}
          {!scanView&&row.brand&&!brandDuplicatesName&&<span className="font-semibold text-slate-600 dark:text-slate-300">{row.brand}</span>}
        </div>
        {!scanView&&!!facts.length&&<dl className="grid grid-cols-2 gap-2 rounded-xl bg-paper p-2.5 text-xs dark:bg-night">{facts.map(([name,value])=><div key={name}><dt className="font-semibold">{name}</dt><dd className="break-words">{value}</dd></div>)}</dl>}
        {!scanView&&classification!=='unknown'&&!!alternativesFor(row).items.length&&<div className="rounded-xl bg-emerald-50/70 p-2.5 text-xs dark:bg-emerald-950/20"><p className="font-bold text-emerald-900 dark:text-mint">{alternativesFor(row).categoryLevel?tr(tx('products-egyptian-alternatives'),'Egyptian alternatives in the same category:'):tr('بدائل مذكورة في سجل المراجعة (مش تقييم حالي):','Alternatives named in the review record (not a current assessment):')}</p><ul className="mt-1 space-y-1">{alternativesFor(row).items.map(item=><li key={item.name+item.source}><span className="font-semibold">{item.name}</span>{item.reason&&<span className="text-slate-600 dark:text-slate-300"> — {item.reason}</span>}</li>)}</ul></div>}
        {!scanView&&variants.length>0&&<div className="rounded-xl bg-paper p-2.5 text-xs dark:bg-night"><p className="font-bold">{tr(tx('products-same-brand'),'More products from this brand, with more detail:')}</p><ul className="mt-1 space-y-1">{variants.map(item=><li key={item.id}><button type="button" className={link} onClick={()=>setSearch(item.gtin||item.id)}>{((en?item.nameEn:item.name)||item.name||item.nameEn||'').trim()}</button>{item.gtin&&<bdi className="text-slate-500 dark:text-slate-400"> · {item.gtin}</bdi>}</li>)}</ul></div>}
        {!scanView&&<details className="text-xs" open={Boolean(exact)}>
          <summary className="cursor-pointer font-bold text-brand dark:text-mint">{tr(tx('products-details-sources'),'Details & sources')}</summary>
          <div className="mt-2 space-y-2">
            <p>{row.verifiedAt?<>{classification==='unknown'?tr('آخر تحديث لبيانات المنتج','Product data updated'):tr(tx('products-last-review'),'Last reviewed')} <bdi>{arDate(row.verifiedAt)}</bdi></>:tr(tx('products-review-date-missing'),'Review date unavailable')}</p>
            {rawClass==='reviewed'&&row.campaign&&<div><p className="font-semibold">{tr('سجل مراجعة قديم (مش حكم):','Earlier review note (not a verdict):')}</p><p>{row.campaign} · {row.reason} · <bdi>{arDate(row.verifiedAt)}</bdi></p>{isValidHttpsUrl(row.campaignSource)&&<a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr('المصدر','Source')}</a>}</div>}
            {!row.brand&&<p>{tr('هوية العلامة التجارية مش متحققة في السجل ده. تشابه اسم المنتج وحده مش دليل إنه تابع لشركة بنفس الاسم.','This record has no verified brand identity. A matching product name alone does not prove ownership.')}</p>}
            {inherited&&<BrandSourceDetails row={policyReference} tr={tr}/>}
            {classification==='listed'&&!inherited&&<p className="font-semibold">{tr('الذكر ده على مستوى العلامة أو الشركة في المصدر، مش حكم على المنتج ده بالذات.','The source names the brand or company, not this specific product.')}</p>}
            {classification!=='unknown'&&row.campaign&&<div><p>{row.campaign} · {row.reason}</p><a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr(tx('products-campaign-source'),'Campaign source')}</a></div>}
            {classification!=='unknown'&&Object.entries(row.evidence||{}).filter(([key])=>key!=='campaign').map(([key,item])=>
              <p className="break-words" key={key}>{PRODUCT_REVIEW_DIMENSIONS[key]} · {item.reason} · <bdi>{item.date}</bdi></p>)}
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" className={link} onClick={()=>setHistory(current=>current===row.id?null:row.id)}>{tr(tx('products-view-record'),'Show classification history')}</button>
              {hasSource&&row.verifiedAt&&<button type="button" disabled={Boolean(sharing)} className={link} onClick={()=>shareProduct(row,classification)}>{sharing===row.id?tr(tx('products-card-preparing'),'Generating card…'):tr(tx('products-card-share'),'Share product card')}</button>}
            </div>
          </div>
        </details>}
        {history===row.id&&<PublicProductHistory key={row.id} productId={row.id} lang={lang}/>}
        {scanView&&<div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
          {/* The scanned card carried a source with no date, while the same record's details section
              prints one. A source with no date says nothing about how current the record is, so the
              date sits here as its own field, in the Egyptian day/month/year order. */}
          {hasSource&&row.verifiedAt&&<span className="text-slate-500 dark:text-slate-400">{classification==='unknown'?tr('آخر تحديث لبيانات المنتج ','Product data updated '):tr('آخر مراجعة ','Last reviewed ')}<bdi dir="auto">{arDate(row.verifiedAt)}</bdi></span>}
          {hasSource&&row.verifiedAt&&<button type="button" disabled={Boolean(sharing)} className={link} onClick={()=>shareProduct(row,classification)}>{sharing===row.id?tr(tx('products-card-preparing'),'Generating card…'):tr(tx('products-card-share'),'Share product card')}</button>}
        </div>}
      </article>
    }
    if(exact) return <>{visible.map(renderRow)}</>
    const groups=new Map()
    const loose=[]
    for(const row of visible){
      const name=resolveListedBrand(String(row.brand||'').trim())||inferBrandFromName(row.name)
      if(!name){loose.push(row);continue}
      const key=brandGroupKey(name)
      if(!groups.has(key))groups.set(key,{brand:name,rows:[]})
      groups.get(key).rows.push(row)
    }
    for(const reference of independentRefs){const key=brandGroupKey(reference.brand);if(!groups.has(key))groups.set(key,{brand:reference.brand,rows:[]})}
    return <>
      {[...groups.values()].sort((a,b)=>term||exact?0:(Number(b.rows.length>0||Boolean(findBrandReference(b.brand)?.source))-Number(a.rows.length>0||Boolean(findBrandReference(a.brand)?.source)))||brandProminenceRank(a.brand)-brandProminenceRank(b.brand)).slice(0,term||exact?undefined:seedLimit).map(group=>{
        const reference=findBrandReference(group.brand), status=brandCardPresentation(reference)
        const alias=brandAliasesFor(group.brand).find(item=>/[\u0600-\u06ff]/.test(item)&&normalizeBrandText(item)!==normalizeBrandText(group.brand))
        return <details data-testid="unified-brand-result" key={brandGroupKey(group.brand)} open={Boolean(exact)} className="group min-w-0 rounded-2xl border border-line bg-white p-3 lg:col-span-2 dark:border-night-line dark:bg-night-2">
          <summary className="flex cursor-pointer list-none items-center gap-2">
            <BrandMark brand={group.brand} size="h-10 w-12"/>
            <span className="min-w-0 flex-1">
              <span dir="auto" className="block text-base font-extrabold text-nile dark:text-white">{!en&&alias?alias:oneLanguageBrand(group.brand)}</span>
              {group.rows.length>0&&<span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">{en?(group.rows.length===1?tr(tx('products-one-record'),'1 product record'):group.rows.length+' product records'):arCount(group.rows.length,PRODUCT_RECORD_FORMS)}</span>}
            </span>
            {status.ar&&<span className={'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold '+BRAND_STATUS_TONES[status.tone]}><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current"/>{tr(status.ar,status.en)}</span>}
            <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-open:rotate-180"/>
          </summary>
          <div className="mt-3 space-y-3 border-t border-line pt-3 dark:border-night-line"><BrandSourceDetails row={reference} tr={tr}/>{group.rows.length>0&&<details open={Boolean(exact)}><summary className="cursor-pointer text-sm font-bold">{tr(tx('products-available-for-brand'),'Available product records')}</summary><div className="mt-3 grid gap-3 lg:grid-cols-2">{group.rows.map(renderRow)}</div></details>}</div>
        </details>
      })}
      {browsing?(loose.length>0&&<p className="text-xs leading-5 text-slate-500 lg:col-span-2">{tr(loose.length+' سجل بدون علامة تجارية معروفة بيظهر بالبحث بالاسم أو الباركود بس.',loose.length+' records without a known brand appear only in name or barcode search.')}</p>):loose.map(renderRow)}
    </>
  })()}
    </div>
    {(hasLocalMore||(!term&&!exact&&independentRefs.length>seedLimit))&&<button type="button" className={action} onClick={()=>setSeedLimit(n=>n+25)}>{tr('نتائج أكتر','More results')}</button>}
    {!exact&&page&&<button type="button" className={action} disabled={state==='loadingMore'} onClick={more}>
      {state==='loadingMore'?tr(tx('products-loading'),'Loading…'):state==='errorMore'?tr(tx('products-load-more-retry'),'Retry loading more'):tr(tx('products-more-results'),'More results')}
    </button>}
    {sheetRow&&<ProductSheet row={sheetRow} criteria={criteria} lang={lang} onClose={()=>setSheetRow(null)} onShare={shareProduct} sharing={sharing} scan={Boolean(exact)}/>}
  </div>
}


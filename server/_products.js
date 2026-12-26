import { createHash, randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, verifyUserToken } from './_firebaseAdmin.js'
import { liveSection } from '../src/utils/liveControl.js'
import { isValidProductImage, normalizeProduct, productBarcode, productSearchKeys, productBrowseKeys, productCriteria, productEvidence, productSearchText, productBrowseKey, PRODUCT_SEARCH_MAX, PRODUCT_REVIEW_DIMENSIONS } from '../src/utils/products.js'
import { isValidHttpsUrl } from '../src/utils/dataValidation.js'
import { productReviewBatch } from '../src/utils/productReviewBatch.js'
import { productReviewIntentProblem, productReviewIntentNote } from '../src/utils/productReviewIntent.js'

// Public read path for clients that cannot use the Firestore query directly.
export async function handlePublicProducts(req,res) {
  res.setHeader('Cache-Control','no-store')
  const { term='', facet='[]', cursor='', barcode='' }=req.query||{}
  const fail=(status,error)=>res.status(status).json({error})
  if (![term,facet,cursor,barcode].every(value=>typeof value==='string') ||
      term.length>PRODUCT_SEARCH_MAX || facet.length>750 || cursor&&!isSafeId(cursor) ||
      barcode&&!productBarcode(barcode) || barcode&&(term||facet!=='[]'||cursor) ||
      term&&(term.length<2||term!==productSearchText(term)||facet!=='[]')) return fail(400,'invalid_query')
  try {
    const entries=JSON.parse(facet)
    if (!Array.isArray(entries)||entries.some(entry=>!Array.isArray(entry)||entry.length!==2||
      entry.some(value=>typeof value!=='string'||value.length>90))||productBrowseKey(Object.fromEntries(entries))!==facet)
      return fail(400,'invalid_query')
  } catch { return fail(400,'invalid_query') }

  const sa=getServiceAccount()
  if(!sa)return fail(503,'service_unavailable')
  try{
    const root=`projects/${sa.project_id}/databases/(default)/documents`
    const base='https://firestore.googleapis.com/v1/'+root
    const token=await getGoogleAccessToken(sa,['https://www.googleapis.com/auth/datastore'])
    const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
    const read=path=>fetch(base+'/'+path,{headers,signal:AbortSignal.timeout(6000)})
    const config=await read('settings/liveControl')
    if(!config.ok&&config.status!==404)return fail(503,'service_unavailable')
    const configData=config.ok?fromFsDoc(await config.json()):{}
    if((configData.states?.products ?? 'active')!=='active'||liveSection(configData,'products').state!=='active')return fail(403,'section_inactive')
    const listed={fieldFilter:{field:{fieldPath:'listed'},op:'EQUAL',value:{booleanValue:true}}}
    const criteriaVersion=record=>typeof record.criteriaVersion==='string'?record.criteriaVersion:''
    const publicRow=doc=>{
      const record=fromFsDoc(doc)
      const product=record.listed===true?normalizeProduct(record):null
      if(!product)return null
      const checks=Object.keys(PRODUCT_REVIEW_DIMENSIONS).filter(key=>record.evidence?.[key])
      return {...product,id:doc.name.split('/').at(-1),criteriaVersion:criteriaVersion(record),
        evidence:productEvidence(record.evidence,checks)||{}}
    }
    if(barcode){
      const response=await read('products/'+productBarcode(barcode))
      if(response.status===404)return res.status(200).json({rows:[],next:null})
      if(!response.ok)return fail(503,'service_unavailable')
      const row=publicRow(await response.json())
      return res.status(200).json({rows:row?[row]:[],next:null})
    }
    const constraint=term||facet!=='[]'?{fieldFilter:{field:{fieldPath:term?'searchKeys':'browseKeys'},op:'ARRAY_CONTAINS',value:{stringValue:term||facet}}}:null
    const structuredQuery={from:[{collectionId:'products'}],where:constraint?{compositeFilter:{op:'AND',filters:[listed,constraint]}}:listed,
      orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:26}
    if(cursor)structuredQuery.startAt={values:[{referenceValue:`${root}/products/${cursor}`}],before:false}
    const result=await fetch(base+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery}),signal:AbortSignal.timeout(6000)})
    if(!result.ok){
      const error=await result.json().catch(()=>null)
      return error?.error?.status==='FAILED_PRECONDITION'?fail(503,'index_required'):fail(503,'service_unavailable')
    }
    const docs=(await result.json()).filter(row=>row.document).map(row=>row.document)
    const page=docs.slice(0,25)
    return res.status(200).json({rows:page.map(publicRow).filter(Boolean),next:docs.length>25?page.at(-1).name.split('/').at(-1):null})
  }catch{return fail(503,'service_unavailable')}
}

// A suggestion is a queue row anyone signed in can add, and the only limit was one row per (member, day, item): a
// member who wanted to could fill radarQueue with a hundred different names. Two ceilings, both claimed the same way
// the AI quota is - a conditional write, so two requests cannot both read the same count and both pass (25 Dec 2026).
export const SUGGEST_PER_USER_DAILY = 10
export const SUGGEST_QUEUE_DAILY = 200

async function claimCounter({ base, root, headers, id, cap, code, fetcher }) {
  const name = `${root}/rateLimits/${id}`
  const read = await fetcher(`${base}/rateLimits/${encodeURIComponent(id)}`, { headers }).catch(() => null)
  if (!read || !read.ok) {
    // A counter that cannot be read is not a free suggestion: the ceiling is unknown, so the answer is a refusal
    // that says so, not a write nobody counted.
    if (read && read.status === 404) {
      const created = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [partialUpdateWrite(name, { count: 1, windowStartMs: Date.now() }, { exists: false })] }) }).catch(() => null)
      return created && created.ok ? { ok: true } : { ok: false, code: 'product_suggest_limit_unavailable' }
    }
    return { ok: false, code: 'product_suggest_limit_unavailable' }
  }
  const raw = await read.json().catch(() => null)
  const used = Number(fromFsDoc(raw || {}).count || 0)
  if (used >= cap) return { ok: false, code }
  const write = partialUpdateWrite(name, { count: used + 1, windowStartMs: Date.now() }, raw?.updateTime ? { updateTime: raw.updateTime } : { exists: false })
  const commit = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [write] }) }).catch(() => null)
  if (!commit) return { ok: false, code: 'product_suggest_limit_unavailable' }
  if (!commit.ok) return { ok: false, code: commit.status >= 500 ? 'product_suggest_limit_unavailable' : code }
  return { ok: true }
}

// The member's own ceiling first, then the queue's: a full queue refuses everyone, and a member at their ceiling is
// refused without touching the queue counter.
export async function claimSuggestQuota({ base, root, headers, uid, day, fetcher = globalThis.fetch, perUser = SUGGEST_PER_USER_DAILY, queue = SUGGEST_QUEUE_DAILY }) {
  const mine = await claimCounter({ base, root, headers, id: `product_suggest_${uid}_${day}`, cap: perUser, code: 'product_suggest_daily_limit', fetcher })
  if (!mine.ok) return mine
  const all = await claimCounter({ base, root, headers, id: `product_suggest_queue_${day}`, cap: queue, code: 'product_suggest_queue_full', fetcher })
  return all.ok ? { ok: true } : all
}

export async function handleProducts(req, res) {
  const { action, value, id, revision, suggestionId, cursor } = req.body || {}
  const fail = (status, error) => res.status(status).json({ error })
  const submitting = action === 'product_suggest'
  if (!submitting && !['product_publish', 'product_unpublish', 'product_reject', 'product_reindex','product_stage_batch'].includes(action)) return fail(400, 'طلب غير صالح.')
  const sa = getServiceAccount()
  if (!sa) return fail(503, 'خدمة الدليل غير مهيأة.')
  const actor = submitting ? await verifyUserToken(req) : await requireStaff(req, ['catalog', 'services'])
  if (submitting ? !actor?.uid || actor.isAnonymous || !actor.emailVerified : !actor?.ok) return fail(actor?.status || 401, 'سجّل الدخول بحساب مصرح له.')
  try {
    const root = `projects/${sa.project_id}/databases/(default)/documents`
    const base = 'https://firestore.googleapis.com/v1/' + root
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
    const read = async path => {
      const response = await fetch(`${base}/${path}`, { headers })
      if (response.status === 404) return null
      if (!response.ok) throw new Error('read failed')
      return response.json()
    }
    const commit = async writes => {
      const result = await fetch(base + ':commit', { method: 'POST', headers, body: JSON.stringify({ writes }) })
      return result.ok
    }
    if(action==='product_stage_batch'){
      const rows=productReviewBatch(value)
      if(!rows)return fail(400,'راجع أسماء ومصادر الدفعة. الحد ١٢ سجل من غير تكرار.')
      const at=new Date().toISOString()
      const writes=rows.map(row=>{
        const id=createHash('sha256').update(row.key).digest('hex').slice(0,32)
        const write=partialUpdateWrite(`${root}/radarQueue/product_batch_${id}`,{
          mode:'products',productCandidate:true,status:'pending',title:row.name,sourceUrl:row.source,notes:row.note,
          gtin:row.gtin,productId:'',submittedAt:at,submittedBy:actor.email
        },{exists:false})
        write.updateTransforms=[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]
        return write
      })
      writes.push(partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action,detail:String(rows.length),by:actor.email,ts:at},{exists:false}))
      return await commit(writes)?res.status(200).json({ok:true,staged:rows.length}):fail(409,'الدفعة ما اتحفظتش. راجع السجلات المكررة وحالة الاتصال.')
    }
    if(action==='product_reindex'){
      if(cursor && !isSafeId(cursor))return fail(400,'صفحة الفهرسة غير صالحة.')
      const structuredQuery={from:[{collectionId:'products'}],orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:11}
      if(cursor)structuredQuery.startAt={values:[{referenceValue:`${root}/products/${cursor}`}],before:false}
      const response=await fetch(base+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery})})
      if(!response.ok)throw new Error('index query failed')
      const rows=(await response.json()).filter(row=>row.document).map(row=>row.document)
      const page=rows.slice(0,10)
      const writes=page.flatMap(row=>{
        const data=fromFsDoc(row)
        const searchKeys=productSearchKeys(data)
        const browseKeys=productBrowseKeys(data)
        return JSON.stringify(searchKeys)===JSON.stringify(data.searchKeys)&&JSON.stringify(browseKeys)===JSON.stringify(data.browseKeys)?[]:
          [partialUpdateWrite(row.name,{searchKeys,browseKeys},{updateTime:row.updateTime})]
      })
      if(writes.length&&!await commit(writes))return fail(409,'سجل اتغير. جرّب الصفحة دي تاني.')
      return res.status(200).json({ok:true,updated:writes.length,next:rows.length>10?page.at(-1).name.split('/').at(-1):null})
    }
    const config = await read('settings/liveControl')
    const enabled = liveSection(fromFsDoc(config || {}), 'products').state === 'active'
    if (!enabled && (submitting || action === 'product_publish')) return fail(409, 'الدليل غير متاح للنشر أو استقبال الاقتراحات حاليًا.')
    const verifyConfig = { verify: `${root}/settings/liveControl`, currentDocument: config ? { updateTime:config.updateTime } : { exists:false } }
    const now = new Date().toISOString()

    if (submitting) {
      const name = typeof value?.name === 'string' ? value.name.trim() : ''
      const source = typeof value?.source === 'string' ? value.source.trim() : ''
      const gtin = productBarcode(value?.gtin)
      const imageUrl = typeof value?.imageUrl === 'string' && value.imageUrl.trim() ? value.imageUrl.trim() : ''
      if (!name || name.length > 100 || (value?.gtin && !gtin) || (source && (!isValidHttpsUrl(source) || source.length > 500)) || (!source && !gtin) || (imageUrl && !isValidProductImage(imageUrl))) {
        return fail(400, 'اكتب اسم المنتج ومعاه رابط مصدر HTTPS أو باركود صحيح.')
      }
      if (value.productId && !isSafeId(value.productId)) return fail(400, 'مرجع المنتج غير صالح.')
      const intentProblem = productReviewIntentProblem(value?.reviewIntent, value?.alternativeTo)
      if (intentProblem) return fail(400, intentProblem)
      const reviewNote = productReviewIntentNote(value?.reviewIntent, value?.alternativeTo)
      const day = now.slice(0, 10)
      const itemKey = gtin || name.toLowerCase()
      const digest = createHash('sha256').update(JSON.stringify([actor.uid, day, itemKey])).digest('hex')
      const candidate = `product_${digest.slice(0, 32)}`
      const quota = await claimSuggestQuota({ base, root, headers, uid: actor.uid, day })
      if (!quota.ok) {
        // A ceiling that refuses silently reads as a broken button: the screen gets a code it can translate.
        return res.status(quota.code === 'product_suggest_limit_unavailable' ? 503 : 429).json({ error: quota.code, code: quota.code })
      }
      const write = partialUpdateWrite(`${root}/radarQueue/${candidate}`, {
        mode:'products', productCandidate:true, status:'pending', title:name, sourceUrl:source,
        gtin, ...(imageUrl?{imageUrl}:{}), ...(reviewNote ? { notes: reviewNote } : {}), productId:value.productId || '', submittedByUid:actor.uid,
        submittedAt:now
      }, { exists:false })
      write.updateTransforms = [{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]
      return await commit([verifyConfig, write]) ? res.status(200).json({ ok:true }) : fail(409, 'الاقتراح متسجل النهارده أو حالة الدليل اتغيّرت.')
    }

    if (suggestionId && !isSafeId(suggestionId)) return fail(400, 'مرجع الاقتراح غير صالح.')
    const suggestion = suggestionId ? await read('radarQueue/' + suggestionId) : null
    const pending = suggestion ? fromFsDoc(suggestion) : null
    if (suggestionId && (!pending?.productCandidate || pending.status !== 'pending')) return fail(409, 'الاقتراح اتراجع أو غير متاح.')
    const audit = (verb, detail) => partialUpdateWrite(`${root}/auditLog/${randomUUID()}`, { action:verb, detail, by:actor.email, ts:now }, { exists:false })
    const resolve = status => partialUpdateWrite(suggestion.name, { status, reviewedAt:now, reviewedBy:actor.email }, { updateTime:suggestion.updateTime })
    if (action === 'product_reject') {
      if (!suggestion) return fail(400, 'اختار اقتراح للمراجعة.')
      return await commit([resolve('rejected'), audit(action,suggestionId)]) ? res.status(200).json({ ok:true }) : fail(409, 'الاقتراح اتغير قبل الحفظ.')
    }
    const publishing = action === 'product_publish'
    const product = publishing ? normalizeProduct(value) : null
    if (publishing && (!product || req.body.reviewed !== true)) return fail(400, 'راجع المصادر والتصنيف وأكد المراجعة قبل النشر.')
    if (id && !isSafeId(id)) return fail(400, 'معرّف المنتج غير صالح.')
    const recordId = id || product?.gtin || (publishing ? randomUUID() : '')
    if (!recordId || pending?.productId && pending.productId !== recordId) return fail(400, 'احفظ التعديل على المنتج المحدد في الاقتراح.')
    const current = await read('products/' + recordId)
    const previous = fromFsDoc(current || {})
    if (current && previous.revision !== revision || !current && id || !publishing && !current) return fail(409, 'المنتج اتغير. حدّث البيانات قبل الحفظ.')
    if (publishing && product.gtin && product.gtin !== recordId && product.gtin !== previous.gtin) return fail(400, 'تغيير باركود المنتج له سجل مستقل بالمعرّف الصحيح.')
    const criteriaRaw=publishing?await read('settings/productCriteria'):null
    const criteria=criteriaRaw?productCriteria(fromFsDoc(criteriaRaw)):null
    if(criteriaRaw&&!criteria)return fail(503,'معايير التصنيف الحالية غير صالحة.')
    const criteriaVersion=criteria?.version||''
    if(publishing&&(req.body.criteriaVersion||'')!==criteriaVersion)return fail(409,'معايير المراجعة اتغيرت. حدّث الصفحة وراجعها تاني.')
    const evidence=product&&criteria&&product.classification!=='unknown'
      ?productEvidence({...value.evidence,campaign:{reason:product.reason,source:product.campaignSource,date:product.verifiedAt}},criteria.required)
      :{}
    if(!evidence)return fail(400,'سجّل السبب والمصدر وتاريخ التحقق لكل معيار مطلوب.')
    const newRevision = randomUUID()
    const productPath = `${root}/products/${recordId}`
    const indexed=product&&{...product,category:product.category||'',aliases:product.aliases||[],criteriaVersion,evidence}
    const updated = { ...(indexed || previous), ...(indexed?{searchKeys:productSearchKeys(indexed),browseKeys:productBrowseKeys(indexed)}:{}), listed:publishing, revision:newRevision, updatedAt:now }
    const history = { classification:updated.classification, campaign:updated.campaign, reason:updated.reason, campaignSource:updated.campaignSource, source:updated.source, verifiedAt:updated.verifiedAt, listed:publishing, criteriaVersion:updated.criteriaVersion||'', evidence:updated.evidence||{}, at:now }
    const writes = [
      ...(publishing ? [verifyConfig,{verify:`${root}/settings/productCriteria`,currentDocument:criteriaRaw?{updateTime:criteriaRaw.updateTime}:{exists:false}}] : []),
      partialUpdateWrite(productPath, updated, current ? {updateTime:current.updateTime} : {exists:false}),
      partialUpdateWrite(`${productPath}/history/${newRevision}`, history, {exists:false}),
      audit(action, recordId)
    ]
    if (suggestion && publishing) writes.push(resolve('published'))
    return await commit(writes) ? res.status(200).json({ ok:true, id:recordId }) : fail(409, 'تعذر حفظ التعديل. حدّث البيانات وحاول تاني.')
  } catch {
    return fail(503, 'تعذر الاتصال ببيانات الدليل.')
  }
}

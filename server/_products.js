import { createHash, randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, verifyUserToken } from './_firebaseAdmin.js'
import { liveSection } from '../src/utils/liveControl.js'
import { normalizeProduct, productBarcode } from '../src/utils/products.js'
import { isValidHttpsUrl } from '../src/utils/dataValidation.js'

export async function handleProducts(req, res) {
  const { action, value, id, revision, suggestionId } = req.body || {}
  const fail = (status, error) => res.status(status).json({ error })
  const submitting = action === 'product_suggest'
  if (!submitting && !['product_publish', 'product_unpublish', 'product_reject'].includes(action)) return fail(400, 'طلب غير صالح.')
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
    const config = await read('settings/liveControl')
    const enabled = liveSection(fromFsDoc(config || {}), 'products').state === 'active'
    if (!enabled && (submitting || action === 'product_publish')) return fail(409, 'الدليل غير متاح للنشر أو استقبال الاقتراحات حاليًا.')
    const verifyConfig = { verify: `${root}/settings/liveControl`, currentDocument: config ? { updateTime:config.updateTime } : { exists:false } }
    const now = new Date().toISOString()

    if (submitting) {
      const name = typeof value?.name === 'string' ? value.name.trim() : ''
      const source = value?.source
      if (!name || name.length > 100 || !isValidHttpsUrl(source) || source.length > 500 || value.gtin && !productBarcode(value.gtin)) {
        return fail(400, 'اكتب اسم المنتج ومصدر HTTPS وباركود صحيح لو متاح.')
      }
      if (value.productId && !isSafeId(value.productId)) return fail(400, 'مرجع المنتج غير صالح.')
      const day = now.slice(0, 10)
      const digest = createHash('sha256').update(JSON.stringify([actor.uid, day])).digest('hex')
      const candidate = `product_${digest.slice(0, 32)}`
      const write = partialUpdateWrite(`${root}/radarQueue/${candidate}`, {
        mode:'products', productCandidate:true, status:'pending', title:name, sourceUrl:source,
        gtin:productBarcode(value.gtin), productId:value.productId || '', submittedByUid:actor.uid,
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
    const newRevision = randomUUID()
    const productPath = `${root}/products/${recordId}`
    const updated = { ...(product || previous), listed:publishing, revision:newRevision, updatedAt:now }
    const history = { classification:updated.classification, campaign:updated.campaign, reason:updated.reason, campaignSource:updated.campaignSource, source:updated.source, verifiedAt:updated.verifiedAt, listed:publishing, at:now }
    const writes = [
      ...(publishing ? [verifyConfig] : []),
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

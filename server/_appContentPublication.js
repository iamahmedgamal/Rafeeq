import { randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { validateAppContentPublication, embassyCityId } from '../src/utils/appContent.js'
import { VARIANTS } from '../src/data/variants.js'
import { EMBASSIES } from '../src/data/abroad.js'
import { VISA_GUIDES } from '../src/data/visaGuides.js'

const variants = new Set(Object.entries(VARIANTS).flatMap(([service, rows]) => rows.filter(row => !row.goto).map(row => JSON.stringify([service, row.id]))))
const embassies = new Set(EMBASSIES.map(row => embassyCityId(row.cityEn)))
const visas = new Set(VISA_GUIDES.flatMap(guide => guide.types.map(type => JSON.stringify([guide.id, type.id]))))
export function validateEditableAppContent(input) {
  const value = validateAppContentPublication(input)
  if (!value || value.items.some(item => item.kind === 'variants' ? !variants.has(JSON.stringify([item.serviceId, item.variantId])) : item.kind === 'embassyNote' ? !embassies.has(item.cityId) : item.kind === 'visaNote' ? !visas.has(JSON.stringify([item.countryId, item.typeId])) : true)) return null
  return value
}
const fail = (res, status, error) => res.status(status).json({ error })
const validRevision = value => value === null || (typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value) && Number.isFinite(Date.parse(value)))
function currentValue(document) {
  if (!document) return { schemaVersion: 1, items: [] }
  if (Object.keys(document.fields || {}).some(key => !['schemaVersion', 'items', 'version', 'publishedAt'].includes(key))) return null
  const raw = fromFsDoc(document)
  if (Object.keys(raw).some(key => !['schemaVersion', 'items', 'version', 'publishedAt'].includes(key)) || (raw.version !== undefined && !isSafeId(raw.version))) return null
  return validateEditableAppContent({ schemaVersion: raw.schemaVersion, items: raw.items })
}
function versionValue(document) {
  const raw = fromFsDoc(document)
  return validateEditableAppContent(raw.value)
}
export async function handleAppContentPublication(req, res) {
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return fail(res, staff.status, staff.status >= 500 ? 'تعذر التحقق من صلاحية الإعدادات.' : 'تحتاج صلاحية تعديل الإعدادات.')
  const { operation = 'save', value, version, baseRevision } = req.body || {}
  if (!['read', 'history', 'preview', 'save', 'restore'].includes(operation) || (['preview', 'restore'].includes(operation) && !isSafeId(version))) return fail(res, 400, 'طلب المحتوى غير صالح.')
  if (['save', 'restore'].includes(operation) && (!Object.hasOwn(req.body, 'baseRevision') || !validRevision(baseRevision))) return fail(res, 400, 'حمّل النسخة الحالية من السيرفر قبل الحفظ.')
  const account = getServiceAccount()
  if (!account) return fail(res, 503, 'حفظ المحتوى مش متاح حاليًا.')
  try {
    const root = `projects/${account.project_id}/databases/(default)/documents`, base = 'https://firestore.googleapis.com/v1/' + root
    const token = await getGoogleAccessToken(account, ['https://www.googleapis.com/auth/datastore'])
    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
    if (operation === 'history') {
      const response = await fetch(`${base}/settings/appContent:runQuery`, { method: 'POST', headers, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'versions' }], select: { fields: ['publishedAt', 'itemCount', 'source', 'restoredFrom'].map(fieldPath => ({ fieldPath })) }, orderBy: [{ field: { fieldPath: 'publishedAt' }, direction: 'DESCENDING' }], limit: 20 } }) })
      if (!response.ok) throw Error('History unavailable')
      const data = await response.json()
      if (!Array.isArray(data) || data.some(row => !row || typeof row !== 'object' || (Object.hasOwn(row, 'error') || (Object.hasOwn(row, 'document') ? !row.document || typeof row.document !== 'object' : typeof row.readTime !== 'string' || !validRevision(row.readTime))))) throw Error('Malformed history')
      const rows = data.filter(row => row.document).map(({ document }) => {
        const fields = fromFsDoc(document), id = document.name?.split('/').at(-1)
        if (!document.name?.startsWith(root + '/settings/appContent/versions/') || !isSafeId(id) || !Number.isFinite(Date.parse(fields.publishedAt)) || !Number.isInteger(fields.itemCount) || fields.itemCount < 0 || fields.itemCount > 500) throw Error('Malformed history row')
        return { id, publishedAt: fields.publishedAt, itemCount: fields.itemCount, source: fields.source === 'baseline' ? 'baseline' : fields.source === 'restore' ? 'restore' : 'save' }
      })
      return res.status(200).json({ ok: true, rows, limit: 20 })
    }
    let candidate
    if (['preview', 'restore'].includes(operation)) {
      const response = await fetch(`${base}/settings/appContent/versions/${version}`, { headers })
      if (response.status === 404) return fail(res, 404, 'النسخة المطلوبة مش موجودة.')
      if (!response.ok) throw Error('Version unavailable')
      const document = await response.json()
      candidate = versionValue(document)
      if (!candidate) return fail(res, 422, 'النسخة دي محتاجة مراجعة قبل استرجاعها.')
      if (operation === 'preview') return res.status(200).json({ ok: true, value: candidate, version, publishedAt: fromFsDoc(document).publishedAt })
    }
    if (operation === 'save') {
      candidate = validateEditableAppContent(value)
      if (!candidate) return fail(res, 400, 'راجع نوع المحتوى والمعرّفات والحقول والمصدر والتاريخ. مفيش حقول بتتجاهل وقت النشر.')
    }
    const response = await fetch(`${base}/settings/appContent`, { headers })
    if (!response.ok && response.status !== 404) throw Error('Current content unavailable')
    const document = response.ok ? await response.json() : null
    if (document && (typeof document.updateTime !== 'string' || !validRevision(document.updateTime))) throw Error('Missing current revision')
    const current = currentValue(document)
    if (!current) return fail(res, 422, 'المحتوى الحالي محتاج مراجعة. الحفظ موقوف بدل تجاهل تعديلات موجودة.')
    const revision = document?.updateTime || null, previousVersion = document ? fromFsDoc(document).version || '' : ''
    if (operation === 'read') return res.status(200).json({ ok: true, protocolVersion: 1, value: current, revision, version: previousVersion })
    if (baseRevision !== revision) return fail(res, 409, 'فيه نسخة أحدث. المسودة لسه موجودة، حدّث النسخة وراجعها قبل النشر.')
    if (JSON.stringify(candidate) === JSON.stringify(current)) return fail(res, 400, 'مفيش تغيير جديد للنشر.')
    const id = randomUUID(), publishedAt = new Date().toISOString()
    const write = partialUpdateWrite(`${root}/settings/appContent`, { ...candidate, version: id, publishedAt }, document ? { updateTime: revision } : { exists: false })
    delete write.updateMask
    const audit = partialUpdateWrite(`${root}/auditLog/${id}`, { action: operation === 'restore' ? 'restore_app_content' : 'publish_app_content', detail: 'appContent', by: staff.email, ts: publishedAt, version: id, previousVersion }, { exists: false })
    audit.update.fields.ts = { timestampValue: publishedAt }
    const writes = [write, partialUpdateWrite(`${root}/settings/appContent/versions/${id}`, { value: candidate, publishedAt, itemCount: candidate.items.length, source: operation, by: staff.email, restoredFrom: operation === 'restore' ? version : '' }, { exists: false }), audit]
    if (!previousVersion) writes.push(partialUpdateWrite(`${root}/settings/appContent/versions/baseline-${id}`, { value: current, publishedAt: document?.updateTime || publishedAt, itemCount: current.items.length, source: 'baseline', by: staff.email }, { exists: false }))
    const result = await fetch(base + ':commit', { method: 'POST', headers, body: JSON.stringify({ writes }) })
    if (!result.ok) {
      let code
      try { code = (await result.json())?.error?.status } catch { /* no raw server detail is disclosed */ }
      if ([409, 412].includes(result.status) || ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(code)) return fail(res, 409, 'الحفظ تعارض مع تغيير أحدث. المسودة لسه موجودة، حدّث النسخة وراجعها.')
      throw Error('Commit not confirmed')
    }
    const confirmation = await result.json()
    if (!validRevision(confirmation.commitTime) || typeof confirmation.commitTime !== 'string' || !Array.isArray(confirmation.writeResults) || confirmation.writeResults.length !== writes.length || confirmation.writeResults.some(row => typeof row?.updateTime !== 'string' || !validRevision(row.updateTime))) throw Error('Malformed commit confirmation')
    return res.status(200).json({ ok: true, version: id })
  } catch {
    return fail(res, 503, 'الحفظ أو القراءة ما اتأكدش. راجع النسخة من السيرفر قبل تكرار التغيير.')
  }
}

import { withRequestDeadline } from './requestDeadline.js'
import { validateAppContentPublication } from './appContent.js'

const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value)
const timestamp = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value) && Number.isFinite(Date.parse(value))
function validResponse(operation, result, data, validateValue) {
  if (result?.ok !== true) return false
  if (operation === 'read') return result.protocolVersion === 1 && !!validateValue(result.value) && (result.revision === null || timestamp(result.revision)) && (result.version === '' || safeId(result.version))
  if (operation === 'history') {
    if (!Array.isArray(result.rows) || result.rows.length > 20 || result.limit !== 20) return false
    if(result.more!==undefined&&typeof result.more!=='boolean')return false
    if(result.cursor!==undefined&&result.cursor!==null&&(!safeId(result.cursor.id)||!timestamp(result.cursor.publishedAt)))return false
    const last=result.rows.at(-1)
    if(result.more===true&&(!last||!result.cursor))return false
    if(result.cursor&&(result.cursor.id!==last?.id||result.cursor.publishedAt!==last?.publishedAt))return false
    const seen = new Set()
    return result.rows.every(row => {
      if (!safeId(row?.id) || seen.has(row.id) || !timestamp(row.publishedAt) || !Number.isInteger(row.itemCount) || row.itemCount < 0 || row.itemCount > 500 || !['baseline', 'save', 'restore'].includes(row.source)) return false
      seen.add(row.id)
      return true
    })
  }
  if (operation === 'preview') return result.version === data.version && safeId(result.version) && timestamp(result.publishedAt) && !!validateValue(result.value)
  return safeId(result.version)
}
// The default below is a bare path: it resolves against whatever host serves the page, which on the dashboard
// project is not the API's host. Every caller passes apiUrl(...) today; anyone who leans on the default must
// wrap it in apiUrl first.
export function createContentClient({ getToken, fetcher = globalThis.fetch, url = '/api/account', kind, validateValue }) {
  return async function request(operation, data = {}, milliseconds = 15000) {
    if (!['read', 'history', 'preview', 'save', 'restore'].includes(operation)) return { ok: false, code: 'invalid-argument', error: 'عملية المحتوى غير مدعومة.' }
    try {
      return await withRequestDeadline(async signal => {
        const token = await getToken()
        if (signal.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' })
        const response = await fetcher(url, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify({ ...data, action: 'publish_settings', kind, operation }) })
        const result = await response.json()
        if (!response.ok) return { ok: false, status: response.status, error: typeof result?.error === 'string' ? result.error : 'الطلب ما اتأكدش. راجع النسخة من السيرفر.' }
        if (!validResponse(operation, result, data, validateValue)) throw Error('Malformed response')
        return result
      }, milliseconds)
    } catch (error) {
      return { ok: false, code: error?.name === 'AbortError' ? 'deadline-exceeded' : 'unavailable', error: 'الطلب ما اتأكدش. المسودة لسه موجودة، راجع النسخة من السيرفر قبل تكرار التغيير.' }
    }
  }
}

export const createAppContentClient = options => createContentClient({ ...options, kind: 'appContent', validateValue: validateAppContentPublication })

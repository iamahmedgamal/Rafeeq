import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, toFsDoc } from './_firebaseAdmin.js'
import { EXPORT_EXCLUSIONS, EXPORT_SOURCES } from './_customerExportSchema.js'

const DATASTORE = ['https://www.googleapis.com/auth/datastore']
const AUTH = ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform']
const PAGE_SIZE = 20
const MAX_AGE = 10 * 60
const AUTH_FIELDS = 'nextPageToken,users(localId,email,emailVerified,displayName,phoneNumber,createdAt,lastLoginAt,disabled,providerUserInfo(providerId))'

export function authorizeExport(staff, bearer, project, now = Date.now()) {
  if (!staff.ok) return staff.status
  if (staff.role !== 'owner') return 403
  try {
    // The same signed ID token has already been validated by Identity Toolkit in requireStaff.
    const claims = JSON.parse(Buffer.from(bearer.split('.')[1], 'base64url').toString('utf8'))
    const age = Math.floor(now / 1000) - claims.auth_time
    if (claims.aud !== project || claims.iss !== `https://securetoken.google.com/${project}` ||
        claims.email?.toLowerCase() !== staff.email || claims.email_verified !== true ||
        claims.firebase?.sign_in_provider !== 'google.com' || !Number.isSafeInteger(claims.auth_time) ||
        age < 0 || age > MAX_AGE) return 401
    return 200
  } catch { return 401 }
}

export function parseExportScope(body) {
  const { section = 'all', uid = '', from = '', to = '' } = body
  if ((section !== 'all' && !Object.hasOwn(EXPORT_SOURCES, section)) || (uid !== '' && !isSafeId(uid))) return null
  const validDate = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const parsed = new Date(value)
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
  }
  if ((from !== '' && !validDate(from)) || (to !== '' && !validDate(to)) || (from && to && from > to)) return null
  return { section, uid, from, to }
}

const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
const mac = (value, key) => createHmac('sha256', key).update('customer-export:' + value).digest('base64url')

function seal(state, key) {
  const value = encode(state)
  return `${value}.${mac(value, key)}`
}

function open(token, key, actor, now) {
  if (typeof token !== 'string' || token.length > 16000) return null
  const [value, signature, ...rest] = token.split('.')
  if (!value || !signature || rest.length) return null
  const actual = Buffer.from(signature)
  const expected = Buffer.from(mac(value, key))
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  try {
    const state = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    return state.actor === actor && now - Date.parse(state.readTime) < 45 * 60000 ? state : null
  } catch { return null }
}

const accept = (raw, scope, dateFields) => {
  if (raw.accountDeletedAt || raw.deletedAt || raw.deletedByUser || ['deleted', 'deleted_by_user', 'anonymized'].includes(raw.status)) return false
  if (!scope.from && !scope.to) return true
  const date = dateFields.map(key => raw[key]).find(value => value != null && value !== '')
  const timestamp = typeof date === 'string' && /^\d+$/.test(date) ? Number(date) : date
  const ms = new Date(timestamp ?? NaN).getTime()
  if (!Number.isFinite(ms)) return false
  const day = new Date(ms).toISOString().slice(0, 10)
  return (!scope.from || day >= scope.from) && (!scope.to || day <= scope.to)
}

const scalar = value => value === null || ['boolean', 'string', 'number'].includes(typeof value)
const allowedArray = new Set(['toUids', 'badges', 'manualBadges', 'stops'])
export function redactExportCredentials(text) {
  return text
    .replace(/-----BEGIN [^-\r\n]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-\r\n]*PRIVATE KEY-----|$)/gi, '[redacted private key]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[redacted token]')
    .replace(/\bBearer[ \t]+[A-Za-z0-9._~+\/-]{12,}={0,2}/gi, 'Bearer [redacted]')
    .replace(/(["']?\b(?:password|passwd|access[ _-]?token|refresh[ _-]?token|api[ _-]?key|client[ _-]?secret|session[ _-]?token)\b["']?\s*[:=]\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s,;<>]+)/gi, '$1[redacted]')
}

const sanitizeScalar = value => typeof value === 'string' ? redactExportCredentials(value) : value
const safeValue = (key, value) => scalar(value) ? sanitizeScalar(value)
  : allowedArray.has(key) && Array.isArray(value) ? value.filter(scalar).map(sanitizeScalar) : undefined

const shapeAccount = account => ({
  uid: account.localId, email: account.email, verified: account.emailVerified,
  displayName: account.displayName, phoneNumber: account.phoneNumber, createdAt: account.createdAt,
  lastLoginAt: account.lastLoginAt, disabled: account.disabled,
  providers: (Array.isArray(account.providerUserInfo) ? account.providerUserInfo : []).map(provider => provider?.providerId)
})

const json = async (fetcher, url, options) => {
  const response = await fetcher(url, { ...options, signal: options.signal || AbortSignal.timeout(12000) })
  if (!response.ok) throw new Error('Export source unavailable')
  return response.json()
}

export async function loadExportPage({ state, project, ds, authToken, fetcher = fetch }) {
  const selections = Object.entries(EXPORT_SOURCES)
    .filter(([section]) => state.scope.section === 'all' || state.scope.section === section)
    .flatMap(([section, sources]) => sources.map(source => ({ section, ...source })))
  const source = selections[state.index]
  const { scope } = state
  const root = `projects/${project}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${root}`
  const options = { headers: { Authorization: `Bearer ${ds}`, 'Content-Type': 'application/json' } }
  const cache = new Map()
  const read = async (path, fields) => {
    const key = path + fields.join(',')
    if (!cache.has(key)) cache.set(key, (async () => {
      const params = new URLSearchParams({ readTime: state.readTime })
      fields.forEach(field => params.append('mask.fieldPaths', field))
      const response = await fetcher(`${base}/${path}?${params}`, { ...options, signal: AbortSignal.timeout(12000) })
      if (response.status === 404) return {}
      if (!response.ok) throw new Error('Export relationship unavailable')
      return fromFsDoc(await response.json())
    })())
    return cache.get(key)
  }
  const records = []
  let next = ''
  if (source.auth) {
    const headers = { Authorization: `Bearer ${await authToken()}`, 'Content-Type': 'application/json' }
    const url = `https://identitytoolkit.googleapis.com/v1/projects/${project}`
    const params = new URLSearchParams({ fields: AUTH_FIELDS })
    let result
    if (scope.uid) {
      result = await json(fetcher, `${url}/accounts:lookup?${params}`, { method: 'POST', headers, body: JSON.stringify({ localId: [scope.uid] }) })
    } else {
      params.set('maxResults', String(PAGE_SIZE))
      if (state.position) params.set('nextPageToken', state.position)
      result = await json(fetcher, `${url}/accounts:batchGet?${params}`, { headers })
      next = result.nextPageToken || ''
    }
    for (const account of result.users || []) {
      const row = Object.fromEntries(Object.entries(shapeAccount(account)).map(([key,value]) => [key, key === 'providers' ? value.filter(item=>typeof item==='string') : safeValue(key,value)]))
      if (isSafeId(row.uid) && accept(row, scope, source.date)) records.push({ path: `authAccounts/${row.uid}`, id: row.uid, data: row })
    }
  } else {
    const query = {
      from: [{ collectionId: source.collection, allDescendants: !!source.group }],
      select: { fields: [...new Set([...source.fields, 'deletedAt', 'deletedByUser', 'status'])].map(fieldPath => ({ fieldPath })) },
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
      limit: PAGE_SIZE
    }
    if (state.position) query.startAt = { before: false, values: [{ referenceValue: state.position }] }
    if (scope.uid && source.related.includes('@id')) {
      query.where = { fieldFilter: { field: { fieldPath: '__name__' }, op: 'EQUAL', value: { referenceValue: `${root}/${source.collection}/${scope.uid}` } } }
    }
    if (scope.uid && !source.group && !query.where && source.related.every(key => !key.startsWith('@'))) {
      const filters = source.related.map(fieldPath => ({fieldFilter:{
        field:{fieldPath}, op:'EQUAL', value:{stringValue:scope.uid}
      }}))
      query.where = filters.length === 1 ? filters[0] : {compositeFilter:{op:'OR',filters}}
    }
    const rows = await json(fetcher, `${base}:runQuery`, {
      ...options, method: 'POST', body: JSON.stringify({ structuredQuery: query, readTime: state.readTime })
    })
    const docs = rows.flatMap(row => row.document ? [row.document] : [])
    if (docs.length === PAGE_SIZE) next = docs.at(-1).name
    const candidates = []
    for (const doc of docs) {
      const path = doc.name.slice(root.length + 1)
      const parts = path.split('/')
      if (source.group && (parts.length !== 4 || parts[0] !== source.group)) continue
      const id = parts.at(-1)
      const raw = fromFsDoc(doc)
      if (!accept(raw, scope, source.date)) continue
      candidates.push({ path, parts, id, raw })
    }
    const match = async ({ raw, id, parts }) => {
      if (!scope.uid) return true
      for (const key of source.related) {
        if (key === '@id' && id === scope.uid) return true
        if (key === '@ticket' && (await read(`tickets/${encodeURIComponent(parts[1])}`, ['uid', 'deletedAt'])).uid === scope.uid) return true
        if (key === '@payment' && isSafeId(raw.requestId) && (await read(`paymentRequests/${raw.requestId}`, ['uid'])).uid === scope.uid) return true
        if ((key === '@email' || key === '@actor') && (key !== '@email' || (raw.to && !['all', 'group'].includes(raw.to)))) {
          const email = (await read(`users/${scope.uid}`, ['email'])).email
          if (email && email === (key === '@email' ? raw.to : raw.triggeredBy)) return true
        }
        if (raw[key] === scope.uid || (Array.isArray(raw[key]) && raw[key].includes(scope.uid))) return true
      }
      return false
    }
    const matches = await Promise.all(candidates.map(match))
    let bytes = 0
    for (const [index, { path, parts, id, raw }] of candidates.entries()) {
      if (!matches[index]) continue
      if (source.group === 'tickets') {
        const ticket = await read(`tickets/${encodeURIComponent(parts[1])}`, ['uid', 'deletedAt'])
        if (!ticket.uid || ticket.deletedAt) continue
      }
      const data = Object.fromEntries(source.fields.filter(key => Object.hasOwn(raw, key) && key !== 'accountDeletedAt').map(key => [key, safeValue(key, raw[key])]))
      const record = { path, id, data }
      const size = Buffer.byteLength(JSON.stringify(record))
      if (bytes + size > 1800000 && records.length) {
        // Start after the preceding emitted record. Any skipped documents can be safely read again.
        next = `${root}/${records.at(-1).path}`
        break
      }
      records.push(record)
      bytes += size
    }
  }
  return {
    section: source.section, collection: source.collection, records,
    nextIndex: next ? state.index : state.index + 1, position: next, done: !next && state.index + 1 >= selections.length
  }
}

export function createExportHandler({ checkStaff = requireStaff, serviceAccount = getServiceAccount, token = getGoogleAccessToken, fetcher = fetch, now = Date.now } = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store, max-age=0')
    res.setHeader('CDN-Cache-Control', 'no-store')
    res.setHeader('Pragma', 'no-cache')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const staff = await checkStaff(req)
    if (!staff.ok || staff.role !== 'owner') return res.status(staff.ok ? 403 : staff.status).json({ error: 'التصدير الكامل متاح لمالك رفيق بس.' })
    const sa = serviceAccount()
    if (!sa) return res.status(503).json({ error: 'خدمة التصدير مش متاحة.', code: 'customer_export_unavailable' })
    const access = authorizeExport(staff, req.headers.authorization?.slice(7) || '', sa.project_id, now())
    if (access !== 200) return res.status(access).json({ error: 'أعد تأكيد دخولك بحساب Google قبل التصدير.' })
    const body = req.body || {}
    const state = body.cursor ? open(body.cursor, sa.private_key, staff.email, now()) : {
      scope: parseExportScope(body), index: 0, position: '', actor: staff.email, id: randomUUID(), readTime: new Date(now()).toISOString()
    }
    if (!state?.scope) return res.status(400).json({ error: 'نطاق التصدير أو رابط الاستكمال غير صالح.' })
    let audit
    try {
      const ds = await token(sa, DATASTORE)
      const root = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
      audit = async (status, count = 0, collection = '') => {
        await json(fetcher, `${root}/customerExportAudit`, {
          method: 'POST', headers: { Authorization: `Bearer ${ds}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: toFsDoc({
            exportId: state.id, by: staff.email, ts: new Date(now()).toISOString(), status,
            section: state.scope.section, targeted: Boolean(state.scope.uid), from: state.scope.from, to: state.scope.to,
            collection, count
          }) })
        })
      }
      if (!body.cursor) await audit('started')
      const page = await loadExportPage({ state, project: sa.project_id, ds, authToken: () => token(sa, AUTH), fetcher })
      await audit(page.done ? 'completed' : 'page', page.records.length, page.collection)
      const cursor = page.done ? null : seal({ ...state, index: page.nextIndex, position: page.position }, sa.private_key)
      return res.status(200).json({ ok: true, id: state.id, readTime: state.readTime, scope: state.scope,
        section: page.section, collection: page.collection, records: page.records, cursor,
        exclusions: body.cursor ? undefined : EXPORT_EXCLUSIONS })
    } catch {
      try { await audit?.('failed') } catch { /* never release export data when the audit write fails */ }
      return res.status(503).json({ error: 'دفعة التصدير ما اتجهزتش. اتأكد من الاتصال وحاول تاني.', code: 'customer_export_batch_failed' })
    }
  }
}
export const handleCustomerExport = createExportHandler()

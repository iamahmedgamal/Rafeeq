// Backfill: a radar record's title is its service name, never its id.
//
// A record staged before the write path was fixed carries the service id in `serviceName` (values like «dg-7551f8c9»),
// so the review screen prints a hash where a name belongs. This reads every such record, takes the real name from the
// services catalogue (the cloud record first, the bundled catalogue second), and writes it. A record with no name
// anywhere is left alone: the screen prints «بدون اسم» for it, which is true, and inventing a name would not be.
//
// Dry run by default. Nothing is written without --apply.
//
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node scripts/backfill-radar-service-names.mjs --project rafeeq-22196
//   FIREBASE_SERVICE_ACCOUNT='{"project_id":...}' node scripts/backfill-radar-service-names.mjs --apply
import fs from 'node:fs'

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const projectArg = args.find(a => a.startsWith('--project='))?.split('=')[1] || process.env.FIREBASE_PROJECT_ID || ''
const emulator = process.env.FIRESTORE_EMULATOR_HOST || ''
const serviceAccount = (() => {
  try { return process.env.FIREBASE_SERVICE_ACCOUNT ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null } catch { return null }
})()
const project = projectArg || serviceAccount?.project_id || 'rafeeq-22196'
const COLLECTIONS = ['radarChanges', 'radarQueue']

// Same shape the screen treats as an id: a short prefix, a dash, a hex tail.
const looksLikeId = value => /^(dg-[0-9a-f]{6,}|[a-z]{2,}-[0-9a-f]{6,})$/i.test(String(value || '').trim())

let accessToken = ''
async function token() {
  if (accessToken) return accessToken
  if (!serviceAccount) return ''
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url')
  const claim = Buffer.from(JSON.stringify({ iss: serviceAccount.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })).toString('base64url')
  const crypto = await import('node:crypto')
  const signature = crypto.createSign('RSA-SHA256').update(`${header}.${claim}`).sign(serviceAccount.private_key, 'base64url')
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claim}.${signature}` }) })
  const body = await res.json()
  accessToken = body.access_token || ''
  return accessToken
}

const base = emulator
  ? `http://${emulator}/v1/projects/${project}/databases/(default)/documents`
  : `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`
async function headers() {
  const bearer = emulator ? 'owner' : await token()
  return { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' }
}

async function list(collection) {
  const docs = []
  let pageToken = ''
  do {
    const url = `${base}/${collection}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`
    const res = await fetch(url, { headers: await headers() })
    if (!res.ok) throw new Error(`read ${collection}: ${res.status}`)
    const body = await res.json()
    for (const doc of body.documents || []) docs.push({ name: doc.name, fields: doc.fields || {} })
    pageToken = body.nextPageToken || ''
  } while (pageToken)
  return docs
}

const str = fields => (fields?.stringValue ?? '')

async function serviceName(id) {
  if (!id) return ''
  const res = await fetch(`${base}/services/${encodeURIComponent(id)}`, { headers: await headers() })
  if (res.ok) {
    const body = await res.json()
    const name = str(body.fields?.name).trim()
    if (name && !looksLikeId(name)) return name
  }
  // The bundled catalogue is the same list the dashboard's own form reads, so a service that only exists in the app
  // still gets its real name.
  try {
    const { BUILTIN } = await import('../src/data/services.js')
    const row = BUILTIN.find(r => r.id === id)
    const name = String(row?.name || '').trim()
    if (name && !looksLikeId(name)) return name
  } catch { /* a build without the catalogue still backfills the cloud names */ }
  return ''
}

async function patch(collection, name, serviceNameValue) {
  const path = name.split('/documents/')[1]
  const res = await fetch(`${base}/${path}?updateMask.fieldPaths=serviceName`, {
    method: 'PATCH',
    headers: await headers(),
    body: JSON.stringify({ fields: { serviceName: { stringValue: serviceNameValue } } })
  })
  if (!res.ok) throw new Error(`write ${collection}: ${res.status}`)
}

const report = { apply, project, emulator: Boolean(emulator), scanned: 0, idTitled: 0, named: 0, unnamed: 0, written: 0, rows: [] }
for (const collection of COLLECTIONS) {
  for (const doc of await list(collection)) {
    report.scanned++
    const id = str(doc.fields.serviceId) || String(doc.fields.expectedChange?.mapValue?.fields?.serviceId?.stringValue || '')
    const current = str(doc.fields.serviceName) || String(doc.fields.expectedChange?.mapValue?.fields?.serviceName?.stringValue || '')
    if (!looksLikeId(current)) continue
    report.idTitled++
    const name = await serviceName(id)
    const row = { collection, id: doc.name.split('/').pop(), serviceId: id, before: current, after: name || '(بدون اسم)' }
    if (name) report.named++
    else report.unnamed++
    if (name && apply) { await patch(collection, doc.name, name); report.written++ }
    report.rows.push(row)
  }
}
console.log(JSON.stringify(report, null, 2))
if (!apply) console.log('dry run: nothing written. Re-run with --apply to write the names.')

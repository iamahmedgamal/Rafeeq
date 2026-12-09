// Adds the composite indexes firestore.indexes.json declares. Add-only: it never removes one.
//
// firestore.indexes.json is the single source of truth. This reads that file instead of restating
// the indexes in code, so the file and the project cannot drift apart. It talks to the Firestore
// Admin API with a signed JWT from the service account in FCM_SERVICE_ACCOUNT_JSON, because the
// Firebase CLI's `firestore:indexes` deploy is a full sync: it also removes indexes that are not
// in the file, and a removal is not something this job is allowed to do.
//
// Usage:
//   node scripts/create-firestore-indexes.mjs            add every index the file declares
//   node scripts/create-firestore-indexes.mjs --list     print the live indexes and exit
//   node scripts/create-firestore-indexes.mjs --dry-run  print what would be added and exit
//
// Safe to re-run: an index that already exists answers 409 and is reported as already there.
import { createSign } from 'node:crypto'
import { readFileSync } from 'node:fs'

const PROJECT = process.env.FIRESTORE_PROJECT || 'rafeeq-22196'
const SCOPE = 'https://www.googleapis.com/auth/datastore'
const API = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)`
const args = process.argv.slice(2)
const LIST = args.includes('--list')
const DRY = args.includes('--dry-run')

const b64url = value => Buffer.from(value).toString('base64url')

async function accessToken() {
  const raw = process.env.FCM_SERVICE_ACCOUNT_JSON
  if (!raw) throw new Error('FCM_SERVICE_ACCOUNT_JSON is not set')
  const sa = JSON.parse(raw)
  const iat = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(JSON.stringify({
    iss: sa.client_email, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token',
    iat, exp: iat + 3600,
  }))
  const signature = createSign('RSA-SHA256').update(`${header}.${claim}`).sign(sa.private_key, 'base64url')
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claim}.${signature}` }),
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`token: ${response.status} ${body.error_description || body.error || ''}`)
  return body.access_token
}

const declared = JSON.parse(readFileSync(new URL('../firestore.indexes.json', import.meta.url), 'utf8')).indexes || []
const describe = index => `${index.collectionGroup}(${(index.fields || []).map(field => `${field.fieldPath}:${field.order || field.arrayConfig || ''}`).join(',')})`

if (DRY) {
  console.log(`firestore.indexes.json declares ${declared.length} indexes`)
  for (const index of declared) {
    const path = `${API}/collectionGroups/${index.collectionGroup}/indexes`
    const body = { queryScope: index.queryScope, fields: index.fields }
    console.log(`would POST ${path} ${JSON.stringify(body)}`)
  }
  process.exit(0)
}

const token = await accessToken()
const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

if (LIST) {
  const response = await fetch(`${API}/collectionGroups/-/indexes`, { headers: auth })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    console.log(`index list FAILED: ${response.status} ${body?.error?.message || ''}`)
    process.exit(1)
  }
  const rows = body.indexes || []
  console.log(`indexes live: ${rows.length}`)
  for (const row of rows) {
    const fields = (row.fields || []).map(field => `${field.fieldPath}:${field.order || field.arrayConfig || ''}`).join(',')
    console.log(`  ${row.name} state=${row.state} fields=${fields}`)
  }
  process.exit(0)
}

let failed = false
for (const index of declared) {
  const path = `${API}/collectionGroups/${index.collectionGroup}/indexes`
  const response = await fetch(path, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ queryScope: index.queryScope, fields: index.fields }),
  })
  const body = await response.json().catch(() => ({}))
  if (response.ok) {
    console.log(`created: ${describe(index)} -> ${body.name || ''} state=${body.state || 'CREATING'}`)
  } else if (response.status === 409 || /already exists/i.test(body?.error?.message || '')) {
    console.log(`already there: ${describe(index)}`)
  } else {
    failed = true
    console.log(`FAILED: ${describe(index)} -> ${response.status} ${body?.error?.message || ''}`)
  }
}
if (failed) process.exit(1)
console.log('done')

// Creates the two composite indexes the app's message reads need, and nothing else.
//
// It talks to the Firestore Admin API with a signed JWT from the service account in
// FCM_SERVICE_ACCOUNT_JSON, because the Firebase CLI's `firestore:indexes` deploy is a full sync:
// it also removes indexes that are not in firestore.indexes.json. This job only ever adds.
//
// Safe to re-run: an index that already exists answers 409 and is reported as already there.
const PROJECT = process.env.FIRESTORE_PROJECT || 'rafeeq-22196'
const SCOPE = 'https://www.googleapis.com/auth/datastore'
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/collectionGroups/messages/indexes`

const INDEXES = [
  {
    label: 'messages to + ts desc (announcements newest first)',
    body: {
      queryScope: 'COLLECTION',
      fields: [
        { fieldPath: 'to', order: 'ASCENDING' },
        { fieldPath: 'ts', direction: 'DESCENDING' },
      ],
    },
  },
  {
    label: 'messages to + kind (popups for everyone)',
    body: {
      queryScope: 'COLLECTION',
      fields: [
        { fieldPath: 'to', order: 'ASCENDING' },
        { fieldPath: 'kind', order: 'ASCENDING' },
      ],
    },
  },
]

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
  const signature = (await import('node:crypto')).createSign('RSA-SHA256').update(`${header}.${claim}`).sign(sa.private_key, 'base64url')
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claim}.${signature}` }),
  })
  const body = await response.json()
  if (!response.ok) throw new Error(`token: ${response.status} ${body.error_description || body.error || ''}`)
  return body.access_token
}

const token = await accessToken()
let failed = false
for (const index of INDEXES) {
  const response = await fetch(BASE, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(index.body),
  })
  const body = await response.json().catch(() => ({}))
  if (response.ok) {
    console.log(`created: ${index.label} -> ${body.name || ''} state=${body.state || 'CREATING'}`)
  } else if (response.status === 409 || /already exists/i.test(body?.error?.message || '')) {
    console.log(`already there: ${index.label}`)
  } else {
    failed = true
    console.log(`FAILED: ${index.label} -> ${response.status} ${body?.error?.message || ''}`)
  }
}
if (failed) process.exit(1)
console.log('done')

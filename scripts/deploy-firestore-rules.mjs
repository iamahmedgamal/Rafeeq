// Deploys firestore.rules and proves the live ruleset is the one in this commit.
//
// It prints two hashes: the sha256 of firestore.rules at this commit, and the sha256 of the ruleset
// the cloud.firestore release points at after the deploy. Equal hashes mean the rules serving the
// project are this commit's rules. Nothing else is written: no documents, no data, no index beyond
// the add-only script that runs before this one.
//
// Auth is the same service account the indexes workflow already uses (FCM_SERVICE_ACCOUNT_JSON),
// signed into a short-lived token inside the runner. The key never leaves GitHub.
import { createHash, createSign } from 'node:crypto'
import { readFileSync } from 'node:fs'

const PROJECT = process.env.FIRESTORE_PROJECT || 'rafeeq-22196'
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform'
const API = 'https://firebaserules.googleapis.com/v1'
const RELEASE = `projects/${PROJECT}/releases/cloud.firestore`

const b64url = value => Buffer.from(value).toString('base64url')
const sha256 = value => createHash('sha256').update(value).digest('hex')
const fail = message => {
  console.log(`FAILED: ${message}`)
  process.exit(1)
}

async function accessToken() {
  const raw = process.env.FCM_SERVICE_ACCOUNT_JSON
  if (!raw) fail('FCM_SERVICE_ACCOUNT_JSON is not set')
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
  if (!response.ok) fail(`token: ${response.status} ${body.error_description || body.error || ''}`)
  return body.access_token
}

const token = await accessToken()
const json = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
const content = readFileSync('firestore.rules', 'utf8')
const localHash = sha256(content)
console.log(`rules file: firestore.rules sha256=${localHash} bytes=${Buffer.byteLength(content)}`)
console.log(`commit under deploy: ${process.env.GITHUB_SHA || 'unknown'}`)

let response = await fetch(`${API}/projects/${PROJECT}/rulesets`, {
  method: 'POST',
  headers: json,
  body: JSON.stringify({ source: { files: [{ name: 'firestore.rules', content }] } }),
})
const created = await response.json().catch(() => ({}))
if (!response.ok) fail(`ruleset create: ${response.status} ${JSON.stringify(created).slice(0, 500)}`)
const rulesetName = created.name
console.log(`ruleset created: ${rulesetName}`)

response = await fetch(`${API}/${RELEASE}?updateMask=rulesetName`, {
  method: 'PATCH',
  headers: json,
  body: JSON.stringify({ release: { name: RELEASE, rulesetName } }),
})
const patched = await response.json().catch(() => ({}))
if (!response.ok) fail(`release update: ${response.status} ${JSON.stringify(patched).slice(0, 500)}`)
console.log(`release updated: ${patched.name} -> ${patched.rulesetName}`)

response = await fetch(`${API}/${RELEASE}`, { headers: json })
const live = await response.json().catch(() => ({}))
if (!response.ok) fail(`release read: ${response.status} ${JSON.stringify(live).slice(0, 500)}`)

response = await fetch(`${API}/${live.rulesetName}`, { headers: json })
const ruleset = await response.json().catch(() => ({}))
if (!response.ok) fail(`ruleset read: ${response.status} ${JSON.stringify(ruleset).slice(0, 500)}`)

const liveContent = (ruleset.source?.files || []).map(file => file.content || '').join('')
const liveHash = sha256(liveContent)
console.log(`live release: ${live.name} -> ${live.rulesetName}`)
console.log(`live ruleset sha256=${liveHash} bytes=${Buffer.byteLength(liveContent)}`)
console.log(`RULES_MATCH=${localHash === liveHash ? 'YES' : 'NO'}`)

response = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/collectionGroups/-/indexes`, {
  headers: { Authorization: `Bearer ${token}` },
})
const indexes = await response.json().catch(() => ({}))
if (response.ok) {
  const rows = indexes.indexes || []
  console.log(`indexes live: ${rows.length}`)
  for (const row of rows) {
    const fields = (row.fields || []).map(field => `${field.fieldPath}:${field.order || field.arrayConfig || ''}`).join(',')
    console.log(`  index ${row.name} state=${row.state} fields=${fields}`)
  }
} else {
  console.log(`index list failed: ${response.status}`)
}

if (localHash !== liveHash) fail('the live ruleset is not this commit\'s firestore.rules')
console.log('done')

#!/usr/bin/env node
// New-version push: one FCM HTTP v1 call to topic "updates" after a release
// becomes officially public (runs as the last step of the publish job).
// Free tier only. No user data is read: the topic fan-out happens inside FCM.
//
// Copy: fixed strings approved by Ahmed (voice, 2026-12-03, relayed via main):
// the same title/body go out with every release, no per-release variables.
// The notification targets the regular GitHub-APK installs and tells users to
// open the app and update through the in-app updater — it does NOT link to
// Google Play and carries no external deep link; the FCM tap opens the app
// itself, where the in-app updater banner takes over.
import { readFileSync } from 'node:fs'
import { createSign } from 'node:crypto'

// Approved by Ahmed 2026-12-03, exact strings, fixed for every release:
const TITLE = 'رفيق اتحدّث 🎉'
const BODY = 'في تحديث جديد لرفيق. افتح التطبيق وحدّث دلوقتي'
const PROJECT = 'rafeeq-22196'
const TOPIC = 'updates'

const [planPath] = process.argv.slice(2)
const plan = JSON.parse(readFileSync(planPath, 'utf8'))

const saRaw = process.env.FCM_SERVICE_ACCOUNT_JSON || ''
if (!saRaw) {
  console.log('::warning::Update push skipped: FCM_SERVICE_ACCOUNT_JSON secret is not set.')
  process.exit(0)
}
const sa = JSON.parse(saRaw)

const now = Math.floor(Date.now() / 1000)
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
  iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
  aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
})}`
const sign = createSign('RSA-SHA256'); sign.update(unsigned)
const jwt = `${unsigned}.${sign.sign(sa.private_key, 'base64url')}`

const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
})
if (!tokenRes.ok) throw new Error(`OAuth token exchange failed: ${tokenRes.status}`)
const { access_token } = await tokenRes.json()

const message = {
  message: {
    topic: TOPIC,
    notification: { title: TITLE, body: BODY },
    android: { notification: { channel_id: 'rafeeq_updates' } },
    data: { version: String(plan.version), build: String(plan.build) },
  },
}
const sendRes = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
  method: 'POST',
  headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' },
  body: JSON.stringify(message),
})
if (!sendRes.ok) throw new Error(`FCM send failed: ${sendRes.status} ${await sendRes.text()}`)
console.log(`Update push sent to topic "${TOPIC}" for v${plan.version} (build ${plan.build}).`)

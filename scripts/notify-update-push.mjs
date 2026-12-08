#!/usr/bin/env node
// New-version push: one FCM HTTP v1 call to topic "updates" after a release becomes officially public.
// Free tier only. No user data is read: the topic fan-out happens inside FCM.
//
// Runs in two places now: as the last step of the CI publish job, and locally with
//   FCM_SERVICE_ACCOUNT_JSON="$(cat service-account.json)" node scripts/notify-update-push.mjs android-plan.json
// `--dry-run` prints the exact message without sending and needs no key, so the payload can be checked
// before anything reaches a phone.
//
// Copy: fixed strings approved by Ahmed (voice, 2026-12-03, relayed via main):
// the same title/body go out with every release, no per-release variables.
// The notification targets the regular GitHub-APK installs and tells users to open the app and update
// through the in-app updater — it does NOT link to Google Play and carries no external deep link.
import { readFileSync } from 'node:fs'
import { createSign } from 'node:crypto'

// Approved by Ahmed 2026-12-03, exact strings, fixed for every release:
const TITLE = 'رفيق اتحدّث 🎉'
const BODY = 'في تحديث جديد لرفيق. افتح التطبيق وحدّث دلوقتي'
const PROJECT = 'rafeeq-22196'
const TOPIC = 'updates'
const CHANNEL = 'rafeeq_updates'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const allowMissingKey = args.includes('--allow-missing-key')
const [planPath] = args.filter(a => !a.startsWith('--'))
if (!planPath) {
  console.error('Usage: notify-update-push.mjs <android-plan.json> [--dry-run] [--allow-missing-key]')
  process.exit(2)
}
const plan = JSON.parse(readFileSync(planPath, 'utf8'))
if (!Number.isSafeInteger(Number(plan.build)) || Number(plan.build) <= 0) {
  console.error('Plan carries no usable build number; refusing to announce a version nobody can name.')
  process.exit(2)
}

// A notification message with HIGH priority, not the default NORMAL: normal priority is deferred to
// the Doze maintenance window, so a phone that is asleep would hear about the release hours later.
// The TTL keeps a device that was offline at send time from being told about a build that is already
// superseded, and the collapse key makes a repeated send replace the waiting one instead of stacking.
const message = {
  message: {
    topic: TOPIC,
    notification: { title: TITLE, body: BODY },
    data: { version: String(plan.version), build: String(plan.build), targetTab: 'home' },
    android: {
      priority: 'HIGH',
      ttl: '1209600s',
      collapse_key: 'rafeeq-update',
      notification: {
        channel_id: CHANNEL,
        icon: 'ic_stat_rafeeq',
        color: '#0F766E',
        sound: 'default',
        default_vibrate_timings: false,
      },
    },
  },
}

if (dryRun) {
  console.log(JSON.stringify(message, null, 2))
  console.log(`Dry run: nothing sent. Topic "${TOPIC}", v${plan.version} (build ${plan.build}).`)
  process.exit(0)
}

const saRaw = process.env.FCM_SERVICE_ACCOUNT_JSON || ''
if (!saRaw) {
  if (allowMissingKey) {
    console.log('::warning::Update push skipped: FCM_SERVICE_ACCOUNT_JSON is not set.')
    process.exit(0)
  }
  // A release with no notice is a silent failure, so this is an error unless it was asked for.
  console.error('FCM_SERVICE_ACCOUNT_JSON is not set: the update push was NOT sent. Pass --allow-missing-key to skip on purpose.')
  process.exit(2)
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

const sendRes = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
  method: 'POST',
  headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' },
  body: JSON.stringify(message),
})
if (!sendRes.ok) throw new Error(`FCM send failed: ${sendRes.status} ${await sendRes.text()}`)
const sent = await sendRes.json().catch(() => ({}))
console.log(`Update push accepted by FCM for topic "${TOPIC}" v${plan.version} (build ${plan.build})${sent.name ? `: ${sent.name}` : ''}.`)

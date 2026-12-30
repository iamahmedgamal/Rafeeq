// Tells the owner, on their phone, that a travel day did not reach the site - and says nothing at any other time.
//
// Asked for on 30 Dec 2026: nobody should have to open anything to find out whether the read happened. A red run in the
// Actions tab reaches no one, and an issue in a public repository tells everyone, so this goes to one person, through the
// two doors the app already has: a message in their inbox, and a push to their own device.
//
// It speaks at most twice about a day: once in the evening before, once on the morning itself. The inbox message is
// written with a fixed id and «must not exist yet», so whichever run gets there first is the only one that sends.
//
// Usage: node scripts/transport-alert.mjs --index public/data/transport-prices.index.json [--dry-run]
// READING=1 says a read is running right now; the evening message waits for it.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { addDays, cairoToday, transportDayGaps } from './check-transport-days.mjs'
import { fcmMessage, fromFsDoc, getGoogleAccessToken, partialUpdateWrite } from '../server/_firebaseAdmin.js'
import { ROOT_OWNER_EMAILS } from '../server/_ownerGrants.js'

// By 18:00 Cairo the reads of 07:30, 10:30 and 16:30 have all had their turn at tomorrow; by 08:00 the last of the night
// has had its turn at today. Earlier than that, a missing day is a day still being worked on.
export const EVENING_HOUR = 18
export const MORNING_HOUR = 8

const cairoHour = now => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' }).format(now))

/** What there is to say, or null. Pure: the index, the moment and whether a read is running. */
export function alertFor (index, { now = new Date(), reading = false } = {}) {
  if (!index?.buses || !index?.trains) return null
  const today = cairoToday(now)
  const tomorrow = addDays(today, 1)
  const hour = cairoHour(now)
  const { problems } = transportDayGaps(index, { today, days: 2 })
  const missing = day => ['buses', 'trains'].filter(kind => problems.some(p => p.kind === kind && p.day === day && /^(no set|the set has no rows)/.test(p.why)))
  const what = kinds => kinds.length === 2 ? 'القطارات والأتوبيسات' : kinds[0] === 'trains' ? 'القطارات' : 'الأتوبيسات'
  if (hour >= MORNING_HOUR && missing(today).length) {
    return { id: `transport_missing_${today}_today`, day: today, title: `مواعيد ${what(missing(today))} بتاعة النهارده ناقصة`, body: 'مواعيد النهارده ما اتنشرتش في رفيق. رفيق بيحاول يقراها تاني لوحده، ولو فضلت ناقصة ابعت لكلود يشوفها.' }
  }
  if (hour >= EVENING_HOUR && !reading && missing(tomorrow).length) {
    return { id: `transport_missing_${tomorrow}_eve`, day: tomorrow, title: `مواعيد ${what(missing(tomorrow))} بتاعة بكرة لسه ما اتنشرتش`, body: 'رفيق هيحاول يقراها تاني لوحده بالليل. لو وصلك تنبيه تاني بكرة الصبح يبقى محتاجة حد يبص عليها.' }
  }
  return null
}

/** Writes the inbox message once and pushes it once. Returns what happened, with nothing that identifies anyone. */
export async function sendAlert (alert, { sa, email = ROOT_OWNER_EMAILS[0], fetcher = fetch, accessToken = getGoogleAccessToken, now = new Date() }) {
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${root}`
  const headers = { Authorization: `Bearer ${await accessToken(sa)}`, 'Content-Type': 'application/json' }
  const found = await fetcher(`${base}:runQuery`, { method: 'POST', headers, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'users' }],
    where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } },
    limit: 5
  } }) })
  if (!found.ok) throw new Error(`the owner's account could not be looked up (HTTP ${found.status})`)
  const uids = [...new Set((await found.json()).map(row => row?.document?.name).filter(Boolean).map(name => name.split('/').pop()))]
  if (!uids.length) throw new Error('no account carries the owner address, so there is nobody to tell')
  const write = partialUpdateWrite(`${root}/messages/${alert.id}`, {
    toUids: uids, title: alert.title, body: alert.body, kind: 'notification', targetTab: 'inbox', from: 'transport', ts: now.toISOString()
  }, { exists: false })
  const committed = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [write] }) })
  if (!committed.ok) {
    const text = await committed.text()
    if (committed.status === 409 || /ALREADY_EXISTS/.test(text)) return { sent: false, reason: 'already told' }
    throw new Error(`the message could not be written (HTTP ${committed.status})`)
  }
  let pushed = 0
  for (const uid of uids) {
    const doc = await fetcher(`${base}/fcmTokens/${encodeURIComponent(uid)}`, { headers })
    const token = doc.ok ? fromFsDoc(await doc.json()).token : ''
    if (!token) continue
    const push = await fetcher(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST', headers, body: JSON.stringify(fcmMessage(token, alert.title, alert.body, { kind: 'notification', targetTab: 'inbox' }))
    })
    if (push.ok) pushed += 1
  }
  return { sent: true, pushed }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--index')
  const index = JSON.parse(readFileSync(process.argv[at + 1], 'utf8'))
  const alert = alertFor(index, { reading: process.env.READING === '1' })
  if (!alert) {
    console.log('transport alert: nothing to say')
  } else if (process.argv.includes('--dry-run')) {
    console.log(`transport alert (not sent): ${alert.title}`)
  } else {
    const raw = String(process.env.FCM_SERVICE_ACCOUNT_JSON || '').trim()
    if (!raw) { console.error('::error::a travel day is missing and FCM_SERVICE_ACCOUNT_JSON is empty, so nobody can be told'); process.exit(1) }
    try {
      const result = await sendAlert(alert, { sa: JSON.parse(raw) })
      console.log(`transport alert for ${alert.day}: ${JSON.stringify(result)}`)
      if (result.sent && !result.pushed) console.log('::warning::the message is in the inbox, but no device took the push')
    } catch (error) {
      console.error(`::error::the transport alert was not sent: ${error?.message || error}`)
      process.exit(1)
    }
  }
}

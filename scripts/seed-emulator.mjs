// Seeds the local Firebase emulators with realistic demo data so the app and the dashboard can be
// developed and reviewed without touching production. Run via:  npm run dev:emulators
// (starts emulators, seeds, then serves the app with VITE_FIREBASE_EMULATORS=1)
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { Timestamp, doc, setDoc, writeBatch } from 'firebase/firestore'
import fs from 'node:fs'

const PROJECT = 'rafeeq-22196'
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099'
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':')
// The emulator admin password is not in this file any more: this repository is public, and a fixed
// password beside a real address is a credential looking for a reuse. Set SEED_ADMIN_PASSWORD when you
// run the seed; without it a throwaway random one is generated and printed once, for the local
// emulator only (it signs up against 127.0.0.1, never against the live project).
export const DEV_ADMIN = {
  email: process.env.SEED_ADMIN_EMAIL || 'emulator-admin@rafeeq.local',
  password: process.env.SEED_ADMIN_PASSWORD || randomThrowawayPassword(),
}

function randomThrowawayPassword() {
  // Not a secret: it exists for the length of one local seed run and is printed so the developer can sign in.
  return 'dev-' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10)
}

let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = a => a[Math.floor(rnd() * a.length)]
const DAY = 864e5
const now = Date.now()
const ago = ms => new Date(now - ms)

async function authUser(email, password) {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) })
  const j = await r.json()
  let localId = j.localId
  if (!localId) { // already created by an earlier seed run
    const s = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) })
    localId = (await s.json()).localId
  }
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ localId, emailVerified: true, displayName: 'Ahmed (dev)' }) })
  return localId
}

const NAMES = ['محمد علي', 'سارة أحمد', 'كريم حسن', 'منى إبراهيم', 'يوسف محمود', 'نور الهدى', 'أحمد سمير', 'ريم خالد', 'عمر فاروق', 'هبة مصطفى', 'مصطفى عادل', 'دينا طارق', 'خالد يسري', 'آية عبد الله', 'طارق نبيل']
const QUESTIONS = ['الأوراق المطلوبة لتجديد البطاقة إيه؟', 'أروح الشهر العقاري إمتى؟', 'إزاي أطلع فيش أونلاين؟', 'أقرب مترو لرمسيس', 'رسوم جواز السفر المستعجل كام؟', 'تطعيم الشهر الرابع إيه؟']

async function main() {
  const adminUid = await authUser(DEV_ADMIN.email, DEV_ADMIN.password)
  const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host, port: Number(port), rules: fs.readFileSync('firestore.rules', 'utf8') } })
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    let batch = writeBatch(db), n = 0
    const put = async (path, data) => { batch.set(doc(db, path), data); if (++n % 400 === 0) { await batch.commit(); batch = writeBatch(db) } }

    await put('settings/app', { aiEnabled: true, aiDailyFreeLimit: 10, aiDailyProLimit: 25, latestBuild: 201, latestVersion: '2.0.1', updateMode: 'optional', showWhatsNew: true, releaseNotesAr: 'مساعد رفيق بقى يفتكر المحادثة ويرد أسرع\nتصحيح حساب الرسوم في المصالح الحكومية\nوضع أسود كامل لشاشات AMOLED', apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk' })
    const users = []
    for (let i = 0; i < 160; i++) {
      const first = rnd() ** 1.6 * 75 * DAY
      const last = Math.min(first, rnd() ** 2.2 * 40 * DAY)
      const provider = rnd() < 0.62 ? 'google.com' : 'anonymous'
      const uid = `u${String(i).padStart(4, '0')}x${Math.floor(rnd() * 1e6).toString(36)}`
      const name = provider === 'google.com' ? pick(NAMES) : ''
      users.push({ uid, provider, name, first, last })
      await put(`users/${uid}`, { email: provider === 'google.com' ? `user${i}@gmail.com` : '', name, provider, platform: rnd() < 0.78 ? 'android' : rnd() < 0.5 ? 'desktop' : 'ios', appVersion: pick(['2.0.1', '2.0.1', '2.0.0', '1.8.0', '1.7.0']), appBuild: pick([201, 201, 200, 180, 174]), firstSeen: ago(first).toISOString(), lastSeen: Timestamp.fromDate(ago(last)), push: rnd() < 0.55, standalone: false })
      if (provider === 'google.com' && rnd() < 0.6) {
        await put(`communityProfiles/${uid}`, { uid, displayName: name, username: 'user' + i, points: Math.floor(rnd() ** 2 * 400), isPro: rnd() < 0.12, referralCode: 'RFQ' + uid.slice(-6).toUpperCase(), referralsCount: rnd() < 0.15 ? Math.ceil(rnd() * 6) : 0, createdAt: ago(first).toISOString() })
        if (rnd() < 0.55) await put(`fcmTokens/${uid}`, { token: 'demo-' + uid, ts: Timestamp.fromDate(ago(last)) })
      }
    }
    for (let i = 0; i < 2400; i++) await put(`events/e${i}`, { p: pick(['open_services', 'open_transit', 'open_worship', 'open_family', 'landing_visit', 'landing_visit', 'install', 'open_community']), ts: Timestamp.fromDate(ago(rnd() ** 1.3 * 60 * DAY)), u: pick(users).uid })
    for (let i = 0; i < 14; i++) { const u = pick(users); await put(`tickets/t${i}`, { uid: u.uid, name: u.name || 'زائر', email: '', text: pick(['التطبيق بيقفل لما أفتح المصحف', 'عايز أعرف رسوم البطاقة', 'الإشعارات مش بتوصل', 'اقتراح: إضافة مواعيد القطارات']), serviceId: 'general', serviceName: 'عام', status: i < 5 ? 'open' : 'answered', lastBy: 'user', ts: Timestamp.fromDate(ago(rnd() * 9 * DAY)), updatedAt: Timestamp.fromDate(ago(rnd() * 2 * DAY)) }) }
    for (let i = 0; i < 7; i++) { const u = pick(users); await put(`paymentRequests/p${i}`, { requestId: 'p' + i, uid: u.uid, email: '', displayName: u.name, plan: 'شهري', days: 30, method: pick(['InstaPay', 'PayPal']), amount: pick(['49 EGP', '$2 USD']), status: i < 2 ? 'pending' : 'approved', delivered: i >= 2, createdAt: ago(rnd() * 20 * DAY).toISOString() }) }
    for (let i = 0; i < 420; i++) { const fb = rnd() < 0.18; await put(`aiUsageLogs/a${i}`, { uid: pick(users).uid, ok: !fb || rnd() < 0.5, fallbackUsed: fb, cacheHit: !fb && rnd() < 0.12, reason: fb ? pick(['daily_limit', 'deadline', 'api_error']) : 'gemini-2.5-flash', latencyMs: Math.round(800 + rnd() * 4200), ts: ago(rnd() * 14 * DAY).toISOString() }) }
    const inviters = users.filter(u => u.provider === 'google.com').slice(0, 10)
    for (let i = 0; i < 26; i++) { const inv = pick(inviters), ee = pick(users); await put(`referrals/${ee.uid}_${i}`, { inviteeUid: ee.uid, inviterUid: inv.uid, code: 'RFQ' + inv.uid.slice(-6).toUpperCase(), status: 'registered', inviterBonus: 15, inviteeBonus: 5, ts: ago(rnd() * 28 * DAY).toISOString() }) }
    for (let i = 0; i < 4; i++) await put(`communityReports/r${i}`, { status: i < 3 ? 'open' : 'resolved', reason: 'spam', preview: 'منشور مبلّغ عنه', ts: ago(rnd() * 5 * DAY).toISOString() })
    for (let i = 0; i < 18; i++) { const anon = i >= 6; const u = anon ? pick(users.filter(x => x.provider === 'anonymous')) : pick(inviters); const msgs = []; for (let k = 0; k < 3; k++) { msgs.push({ role: 'user', text: pick(QUESTIONS), ts: ago(k * 3e5).toISOString() }); const fb = anon && k === 2 && i % 3 === 0; msgs.push({ role: 'assistant', text: fb ? '[رد احتياطي من بيانات التطبيق — Gemini مكانش متاح]' : 'دي الخطوات باختصار: جهّز البطاقة الأصل وصورة، واحجز من بوابة مصر الرقمية، وتأكد من الرسوم الحالية على البوابة.', ts: ago(k * 3e5).toISOString(), model: fb ? 'fallback:api_error' : 'gemini-2.5-flash' }) } await put(`aiConversations/${u.uid}_c${i}`, { id: 'c' + i, uid: u.uid, anonymous: anon, title: msgs[0].text, messages: msgs, createdAt: ago((i + 1) * DAY).toISOString(), updatedAt: ago(i * DAY / 2).toISOString(), lastModel: 'gemini-2.5-flash' }) }
    await put(`communityProfiles/${adminUid}`, { uid: adminUid, displayName: 'أحمد (تجريبي)', username: 'ahmed_dev', points: 120, isPro: true, referralCode: 'RFQDEV001', createdAt: ago(30 * DAY).toISOString() })
    await put(`usernames/ahmed_dev`, { uid: adminUid })
    await put(`auditLog/l1`, { action: 'save_settings', detail: 'الإعدادات العامة', by: DEV_ADMIN.email, ts: Timestamp.fromDate(ago(36e5)) })
    await batch.commit()
  })
  await env.cleanup()
  console.log(`Seeded emulators. Dashboard login (local only): ${DEV_ADMIN.email} / ${DEV_ADMIN.password} · admin uid ${adminUid}`)
}
main().catch(e => { console.error(e); process.exit(1) })

// Local round trip against the Firebase emulators only. Runs the REAL api/transit.js handler.
// Only the network hosts are redirected (Google OAuth/Identity/Firestore -> emulators). No production access.
import { generateKeyPairSync } from 'node:crypto'
import { createRequire } from 'node:module'
import fs from 'node:fs'
const require = createRequire(import.meta.url)
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing')
const { doc, setDoc, getDoc } = require('firebase/firestore')
const AUTH = '127.0.0.1:9099', FS = '127.0.0.1:8085', P = 'rafeeq-22196'
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({ project_id: P, client_email: 'local@test.invalid', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) })
process.env.FIREBASE_WEB_API_KEY = 'demo'
const realFetch = globalThis.fetch
globalThis.fetch = (url, init = {}) => {
  const u = String(url)
  if (u.startsWith('https://oauth2.googleapis.com/token')) return Promise.resolve(Response.json({ access_token: 'owner', expires_in: 3600 }))
  if (u.startsWith('https://identitytoolkit.googleapis.com/')) return realFetch(u.replace('https://identitytoolkit.googleapis.com', `http://${AUTH}/identitytoolkit.googleapis.com`), init)
  if (u.startsWith('https://firestore.googleapis.com/')) return realFetch(u.replace('https://firestore.googleapis.com', `http://${FS}`), init)
  if (/googleapis\.com|google\.com/.test(u)) throw new Error('unexpected external host ' + u)
  return realFetch(url, init)
}
const { default: handler } = await import('./api/transit.js')
const call = async (token, body) => {
  let code = 0, out
  const res = { setHeader() {}, getHeader() {}, status(c) { code = c; return this }, json(o) { out = o; return this }, end() { return this } }
  await handler({ method: 'POST', headers: { authorization: 'Bearer ' + token, origin: 'http://localhost:5173' }, body }, res)
  return { code, out }
}
const mk = async (email, verified = true) => {
  const j = await (await realFetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'synthetic-emulator-1', returnSecureToken: true }) })).json()
  await realFetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/projects/${P}/accounts:update`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ localId: j.localId, emailVerified: verified }) })
  const k = await (await realFetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'synthetic-emulator-1', returnSecureToken: true }) })).json()
  return { uid: j.localId, token: k.idToken, email }
}
const env = await initializeTestEnvironment({ projectId: P, firestore: { host: '127.0.0.1', port: 8085, rules: fs.readFileSync('firestore.rules', 'utf8') } })
const tag = Date.now().toString(36)
const author = await mk(`author${tag}@example.test`), reporter = await mk(`reporter${tag}@example.test`), staff = await mk(`staff${tag}@example.test`), plain = await mk(`plain${tag}@example.test`)
await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'admins', staff.email), { role: 'editor', perms: { catalog: true } }) })
const results = []
const check = (name, ok, detail = '') => { results.push([ok, name, detail]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')) }
// 1. author creates a route through the REAL security rules
const rid = 'rt_' + tag
const af = env.authenticatedContext(author.uid, { email: author.email, email_verified: true }).firestore()
const now = new Date()
await setDoc(doc(af, 'transitRoutes', rid), { name: 'ميكروباص تجربة', mode: 'microbus', provider: 'ميكروباص', serviceClass: '', lineNo: '', description: '', origin: 'المنيب', destination: 'العتبة', stops: ['المنيب'], fare: '10 ج', schedule: '', status: 'unconfirmed', version: 1, confirmCount: 0, reportCount: 0, history: [], createdBy: author.uid, createdAt: now, updatedAt: now })
check('rules: author can create the route', true)
// 2. reporter: fare_change without proposed is rejected, with proposed is stored
let r = await call(reporter.token, { action: 'report', routeId: rid, reason: 'fare_change', note: '' })
check('report fare_change without proposed -> 400', r.code === 400, JSON.stringify(r.out))
r = await call(reporter.token, { action: 'report', routeId: rid, reason: 'fare_change', proposed: '12 ج', note: 'ركبته النهارده' })
check('report fare_change with proposed -> 200', r.code === 200 && r.out?.ok, JSON.stringify(r.out))
let rep = await (await realFetch(`http://${FS}/v1/projects/${P}/databases/(default)/documents/transitReports`, { headers: { Authorization: 'Bearer owner' } })).json()
const repDoc = (rep.documents || []).find(d => d.fields?.routeId?.stringValue === rid)
check('report doc stores proposed + open status', repDoc?.fields?.proposed?.stringValue === '12 ج' && repDoc?.fields?.status?.stringValue === 'open', JSON.stringify(repDoc?.fields?.proposed))
// 3. the route fare is NOT changed by the report
const readRoute = async () => (await getDoc(doc(af, 'transitRoutes', rid))).data()
let route = await readRoute()
check('report does not change displayed fare', route.fare === '10 ج')
// 4. a non-staff user cannot fare-review; anonymous-like unverified user cannot either
r = await call(plain.token, { action: 'fare_review', routeId: rid, evidence: 'ركوب فعلي بتاريخ اليوم من الموقف' })
check('non-staff fare_review -> 403', r.code === 403, JSON.stringify(r.out))
// 5. staff: short evidence rejected; valid evidence stored; moderate to verified leaves fareReview intact
r = await call(staff.token, { action: 'fare_review', routeId: rid, evidence: 'قصير' })
check('staff fare_review with short evidence -> 400', r.code === 400, JSON.stringify(r.out))
r = await call(staff.token, { action: 'fare_review', routeId: rid, evidence: 'ركوب فعلي بتاريخ اليوم من الموقف' })
check('staff fare_review with evidence -> 200', r.code === 200 && r.out?.ok, JSON.stringify(r.out))
route = await readRoute()
const fr = route.fareReview
check('route now has fareReview {fare, evidence, verifiedAt, by}', fr && fr.fare === '10 ج' && fr.evidence && fr.verifiedAt && fr.by === staff.email, JSON.stringify(fr))
r = await call(staff.token, { action: 'moderate', routeId: rid, status: 'verified' })
route = await readRoute()
check('moderate verified -> 200 and fareReview kept', r.code === 200 && route.status === 'verified' && !!route.fareReview, JSON.stringify(r.out))
// 6. clear removes it
r = await call(staff.token, { action: 'fare_review', routeId: rid, clear: true })
route = await readRoute()
check('clear fare review -> fareReview null', r.code === 200 && !route.fareReview, JSON.stringify(r.out))
// 7. audit log entries
const audit = await (await realFetch(`http://${FS}/v1/projects/${P}/databases/(default)/documents/auditLog`, { headers: { Authorization: 'Bearer owner' } })).json()
const acts = (audit.documents || []).map(d => d.fields?.action?.stringValue).filter(a => a?.startsWith('transit_'))
check('audit log has review, unreview and moderate', ['transit_fare_review', 'transit_fare_unreview', 'transit_moderate'].every(a => acts.includes(a)), acts.join(','))
await env.cleanup()
const failed = results.filter(x => !x[0]).length
console.log(failed ? `FAILED ${failed}` : `ALL ${results.length} CHECKS PASSED`)
process.exit(failed ? 1 : 0)

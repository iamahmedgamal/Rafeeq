// Fixtures for the prayer-card background proof: one staff account, the published settings document, and its history.
// Synthetic only. Runs against the local emulators, never production.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'

const AUTH = '127.0.0.1:9099'
const P = 'rafeeq-22196'

const signUp = async email => {
  const response = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'synthetic-emulator-1', returnSecureToken: true })
  })
  const body = await response.json()
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/projects/${P}/accounts:update`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: body.localId, emailVerified: true })
  })
  return body.localId
}

// The licensed Al-Azhar frame is the standing background, with a Ramadan row so the date control is visible too.
const value = {
  schemaVersion: 1,
  default: { preset: 'al-azhar-night' },
  scheduled: [{ id: 'ramadan-1448', name: 'رمضان 1448', preset: 'al-azhar-night', from: '2027-02-18', to: '2027-03-20' }]
}

const { validatePublication } = await import('../server/_publishedSettings.js')
if (!validatePublication('prayerCard', value)) throw new Error('fixture is not a valid publication')

await signUp('staff2@example.test')
const env = await initializeTestEnvironment({ projectId: P, firestore: { host: '127.0.0.1', port: 8085 } })
await env.withSecurityRulesDisabled(async context => {
  const db = context.firestore()
  await setDoc(doc(db, 'admins', 'staff2@example.test'), { role: 'superadmin' })
  await setDoc(doc(db, 'settings', 'prayerCard'), { ...value, version: 'fixture-current', publishedAt: '2026-12-13T09:00:00Z' })
  await setDoc(doc(db, 'settings', 'prayerCard', 'versions', 'fixture-current'), { value, publishedAt: '2026-12-13T09:00:00Z' })
  await setDoc(doc(db, 'settings', 'prayerCard', 'versions', 'fixture-earlier'), { value: { schemaVersion: 1, default: null, scheduled: [] }, publishedAt: '2026-12-11T09:00:00Z' })
})
await env.cleanup()
console.log('prayer-card fixtures seeded')

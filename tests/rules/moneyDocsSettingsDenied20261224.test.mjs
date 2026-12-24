// Money path review, item 4 (24 December 2026). The settings permission could read paymentRequests, paymentReceipts and
// subscriptions, which is a payer's email, their InstaPay or PayPal account and the receipt itself. Reading money
// documents is the payments permission; settings is the content-settings one.
//
// The member's own row stays readable in every case, and the owner and the superadmin keep their standing access
// through can(). Each test fails on the rules as they stood: the settings box opened all three collections.
// Run: npx firebase emulators:exec --only firestore --project demo-rafeeq "node --test tests/rules/moneyDocsSettingsDenied20261224.test.mjs"
// Synthetic fixtures only.
import test, { after } from 'node:test'
import fs from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const rules = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const env = await initializeTestEnvironment({ projectId: 'demo-rafeeq', firestore: { rules, host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(':')[1] || 8080) } })
const tok = email => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' } })

const settings = env.authenticatedContext('u_settings', tok('settings@example.test')).firestore()
const payments = env.authenticatedContext('u_payments', tok('payments@example.test')).firestore()
const member = env.authenticatedContext('u_member', tok('member@example.test')).firestore()
const other = env.authenticatedContext('u_other', tok('other@example.test')).firestore()

await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore()
  await setDoc(doc(db, 'admins', 'settings@example.test'), { role: 'staff', perms: { settings: true } })
  await setDoc(doc(db, 'admins', 'payments@example.test'), { role: 'staff', perms: { payments: true } })
  await setDoc(doc(db, 'paymentRequests', 'PAY-1'), { uid: 'u_member', email: 'member@example.test', method: 'InstaPay (EGP)', amount: 250, status: 'pending' })
  await setDoc(doc(db, 'paymentRequests', 'PAY-2'), { uid: 'u_other', email: 'other@example.test', method: 'PayPal (USD)', amount: 9, status: 'pending' })
  await setDoc(doc(db, 'paymentReceipts', 'R-1'), { uid: 'u_member', dataUrl: 'data:image/png;base64,AAAA' })
  await setDoc(doc(db, 'paymentReceipts', 'R-2'), { uid: 'u_other', dataUrl: 'data:image/png;base64,BBBB' })
  await setDoc(doc(db, 'subscriptions', 'u_member'), { tier: 'pro', status: 'active', expiresAt: '2027-01-01T00:00:00.000Z' })
  await setDoc(doc(db, 'subscriptions', 'u_other'), { tier: 'pro', status: 'active', expiresAt: '2027-02-01T00:00:00.000Z' })
  // A live promo code is up to 365 days of Pro: reading one is a money decision too (independent review, 24 Dec 2026).
  await setDoc(doc(db, 'promoCodes', 'PRO-LIVE1'), { code: 'PRO-LIVE1', durationDays: 365, maxUses: 10, usedCount: 0, active: true })
  await setDoc(doc(db, 'promoRedemptions', 'RD-1'), { uid: 'u_member', code: 'PRO-LIVE1', redeemedAt: '2026-12-24T08:00:00.000Z' })
})

test('the settings permission cannot read a payment request, a receipt or a subscription', async () => {
  await assertFails(getDoc(doc(settings, 'paymentRequests', 'PAY-1')))
  await assertFails(getDoc(doc(settings, 'paymentReceipts', 'R-1')))
  await assertFails(getDoc(doc(settings, 'subscriptions', 'u_member')))
})

test('the settings permission cannot read a live promo code or a redemption', async () => {
  await assertFails(getDoc(doc(settings, 'promoCodes', 'PRO-LIVE1')))
  await assertFails(getDoc(doc(settings, 'promoRedemptions', 'RD-1')))
})

test('the payments permission reads the codes and the redemptions, and a member reads their own redemption', async () => {
  await assertSucceeds(getDoc(doc(payments, 'promoCodes', 'PRO-LIVE1')))
  await assertSucceeds(getDoc(doc(payments, 'promoRedemptions', 'RD-1')))
  await assertSucceeds(getDoc(doc(member, 'promoRedemptions', 'RD-1')))
  await assertFails(getDoc(doc(other, 'promoRedemptions', 'RD-1')))
})

test('the payments permission still reads all three', async () => {
  await assertSucceeds(getDoc(doc(payments, 'paymentRequests', 'PAY-1')))
  await assertSucceeds(getDoc(doc(payments, 'paymentReceipts', 'R-1')))
  await assertSucceeds(getDoc(doc(payments, 'subscriptions', 'u_member')))
})

test('a member still reads their own row and nothing else', async () => {
  await assertSucceeds(getDoc(doc(member, 'paymentRequests', 'PAY-1')))
  await assertSucceeds(getDoc(doc(member, 'paymentReceipts', 'R-1')))
  await assertSucceeds(getDoc(doc(member, 'subscriptions', 'u_member')))
  await assertFails(getDoc(doc(member, 'paymentRequests', 'PAY-2')))
  await assertFails(getDoc(doc(member, 'paymentReceipts', 'R-2')))
  await assertFails(getDoc(doc(member, 'subscriptions', 'u_other')))
  await assertFails(getDoc(doc(other, 'subscriptions', 'u_member')))
})

after(() => env.cleanup())

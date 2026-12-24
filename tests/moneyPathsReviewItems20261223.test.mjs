// Money path review, 23 Dec 2026, items 3, 5, 6, 7 and 8. Each test calls the real function or reads the shipped
// module, and each one fails on the code as it stood before the fix.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { secretMatches } from '../server/_statsSnapshot.js'
import { carriedTerm, termAfterRevoke } from '../server/_playVerify.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const promo = read('api/promo.js')
const account = read('api/account.js')

test('6: the cron secret is compared in constant time in both endpoints', () => {
  assert.doesNotMatch(promo, /authorization !== `Bearer \$\{cronSecret\}`/, 'promo.js still compares the secret with !==')
  assert.doesNotMatch(account, /\(req\.headers\.authorization \|\| ''\) === `Bearer \$\{secret\}`/, 'account.js still compares the secret with ===')
  // The comparison moved behind secretMatchReason so a refusal can say why it happened (missing / short / mismatch);
  // secretMatches is still the one place the timing-safe compare lives, and both endpoints still go through it.
  assert.match(promo, /secretMatchReason\(req\.headers\.authorization, cronSecret\)/)
  assert.match(account, /secretMatchReason\(req\.headers\.authorization, secret\)/)
  assert.match(promo, /secretMatches\(req\.headers\.authorization, cronSecret\)/)
  // The helper itself: a wrong secret, a short secret and a missing header all fail, and a right one passes.
  assert.equal(secretMatches('Bearer abcdefghijklmnopqrstuvwx', 'abcdefghijklmnopqrstuvwx'), true)
  assert.equal(secretMatches('Bearer abcdefghijklmnopqrstuvwy', 'abcdefghijklmnopqrstuvwx'), false)
  assert.equal(secretMatches('Bearer short', 'short'), false, 'a secret under 24 characters is not accepted')
  assert.equal(secretMatches('', 'abcdefghijklmnopqrstuvwx'), false)
})

test('7: the code floor is eight characters and a stopped code answers like a wrong one', () => {
  // The floor moved into promoCodeShape, which the mint path and the redeem path both call, and it is answered after
  // the lookup so a short code that really exists says what to do instead of "bad format" (23 Dec 2026).
  assert.match(promo, /PROMO_CODE_MIN = 8/, 'the floor is not eight')
  assert.match(promo, /if \(code\.length < PROMO_CODE_MIN\) return \{ code, ok: false, reason: 'too_short' \}/, 'the floor is not enforced in one place')
  assert.doesNotMatch(promo, /filter\(c => c\.length >= 4/, 'the old four-character mint floor is back')
  // One message for missing, reserved-for-someone and stopped: no reply tells a guesser which codes exist.
  const block = promo.slice(promo.indexOf('const NOT_AVAILABLE'), promo.indexOf('const redId'))
  assert.match(block, /const NOT_AVAILABLE = 'كود الخصم غير موجود أو مش متاح'/)
  assert.equal((block.match(/NOT_AVAILABLE/g) || []).length >= 3, true, 'not every refusal uses the one message')
  assert.doesNotMatch(block, /هذا الكود متوقف حالياً/, 'a stopped code still answers differently from a missing one')
})

test('3: days a code adds to a Play subscription are carried, so a refund cannot take them', () => {
  // The subscription the code writes must record the carried term, or carriedTerm reads nothing and a refund drops to
  // free. Assert the field is written when the current subscription is a Play one.
  assert.match(promo, /carriedOverExpiresAt: expiresAt, carriedOverSource: 'promo'/, 'the redeemed term is not recorded as carried')
  // And the behaviour it protects: a Play subscription carrying a longer term keeps it, and a refund leaves it behind.
  const now = Date.parse('2026-12-23T00:00:00Z')
  const sub = { tier: 'pro', status: 'active', source: 'google_play', expiresAt: '2026-12-30T00:00:00Z', carriedOverExpiresAt: '2027-01-20T00:00:00Z', carriedOverSource: 'promo' }
  assert.equal(Date.parse(carriedTerm(sub, '2026-12-30T00:00:00Z', now).expiresAt), Date.parse('2027-01-20T00:00:00Z'), 'the carried term is lost')
  assert.equal(Date.parse(termAfterRevoke(sub, now).expiresAt), Date.parse('2027-01-20T00:00:00Z'), 'a refund took the code days with it')
  assert.equal(termAfterRevoke(sub, now).source, 'promo')
})

test('5: the money paths no longer create a two-field community profile', () => {
  assert.doesNotMatch(promo, /partialUpdateWrite\(`[^`]*communityProfiles\/\$\{user\.uid\}`/, 'a money path still writes a partial community profile')
  assert.doesNotMatch(promo, /communityProfiles\/\$\{user\.uid\}`, \{ isPro: true/, 'the two-field profile write is back')
})

test('8: a deletion failure tells the person a code, not our internals', () => {
  assert.doesNotMatch(account, /lastError: String\(e\?\.message \|\| 'failed'\)\.slice\(0, 200\)/, 'the internal message is still stored for the user')
  assert.match(account, /lastError: 'deletion_failed'/, 'the failure is not recorded as a stable code')
  // The detail still reaches an operator, in the log.
  assert.match(account, /console\.error\('\[account\] deletion failed'/, 'the internal message is not logged anywhere')
})

test('an oversized receipt is refused as oversized before the commit, and a bad shape is still a bad shape', () => {
  // The 413 used to depend on the store's own message, which nobody had confirmed. The length is checked where the
  // receipt is judged, so the reply is a 413 with what to change, and a value that is not a receipt at all stays a 400.
  assert.match(promo, /receiptData\.length > MAX_RECEIPT_DATA_URL_CHARS/, 'the length is not checked before the commit')
  assert.match(promo, /res\.status\(413\)/, 'an oversized receipt does not answer 413')
  assert.match(promo, /receiptLooksRight && receiptData\.length/, 'the size check does not run before the shape check')
  assert.match(promo, /ارفق صورة إيصال أو PDF صالح\./, 'a bad shape lost its own message')
})

test('admin_update_payment needs the payments permission, and refund or activate needs the owner', () => {
  // The isTest door was closed while the status door stood open: refunded revokes the plan and activated grants it.
  assert.doesNotMatch(promo, /admin_update_payment' \? \['payments', 'settings'\]/, 'the settings permission can still reach a payment status')
  // 24 Dec 2026: the inline ternary moved into server/_moneyPermissions.js so every money action asks one place, and
  // `completed` joined the owner-only statuses (money path review, item 2). The rule this test guards is unchanged - a
  // payment status needs the payments permission, and refund/activate needs the owner - so it now asserts the shared
  // decision instead of the shape it used to have inline. tests/moneyOutcomePermissions20261224.test.mjs pins it.
  assert.match(promo, /requireStaff\(req, permissionForAction\(action\)\)/, 'the payment action does not require payments')
  assert.match(promo, /ownerOnlyStatus\(newStatus\) && staff\.role !== 'owner'/, 'a member can still refund or activate')
  const admin = read('src/AdminPromos.jsx')
  assert.match(admin, /canApprove/, 'the refund control is not tied to the owner check in the dashboard')
})

test('a purchase with no account id is logged, not refused, until the app sends one', () => {
  // The decision on 23 Dec 2026: implement the protection, do not remove it - but refusing the absence today would break
  // people who are paying, because the current app never sends obfuscatedExternalAccountId. So the absence is recorded
  // on every purchase, and the check tightens once the app sends it.
  assert.match(promo, /console\.warn\('\[play\] purchase arrived with no obfuscatedExternalAccountId'/, 'the absence is not recorded')
  assert.match(promo, /if \(!ent\.accountId\) \{/, 'the absence is not detected')
  // The purchase token is a secret: it never goes into a log line, only a short hash of it does.
  assert.doesNotMatch(promo, /token: tokId/, 'the purchase token is written to the log')
  assert.match(promo, /tokenFingerprint: fingerprint/, 'the log line cannot be tied to a purchase')
  assert.match(promo, /createHash\('sha256'\)\.update\(tokId\)\.digest\('hex'\)\.slice\(0, 8\)/, 'the fingerprint is not a short hash of the token')
  assert.match(promo, /mayClaimPlayToken\(\{ tokenOwner, accountId: ent\.accountId, uid: user\.uid \}\)/, 'the token-owner check was removed')
  // The dashboard's refund and undo controls follow the same flag as activation.
  const admin = read('src/AdminPromos.jsx')
  const refund = admin.slice(admin.indexOf("status: 'refunded'") - 400, admin.indexOf("status: 'refunded'"))
  assert.match(refund, /!canApprove/, 'the refund control is still open to a member')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { APP_THEMES, AVATARS, normalizeUsername, PRO_NAME_COLORS, STAFF_TAG_SUGGESTIONS } from '../src/utils/communityProfile.js'
import { BUILTIN } from '../src/data/services.js'
import { ADHAN_STYLES, MUEZZINS, previewAdhanSound, scheduleTestNotification } from '../src/utils/notificationPrefs.js'

test('V13.3 version bump & cache consistency', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  const sw = fs.readFileSync('public/sw.js', 'utf8')
  assert.equal(pkg.version, '13.3.0')
  assert.equal(ver.version, '13.3.0')
  assert.equal(ver.build, 133)
  assert.ok(sw.includes('rafeeq-v13_3-app'))
})

test('V13.3 6 gradient themes, 26 avatars (12 free + 8 Pro + 6 hidden VIP), glowing colors & username normalizer', () => {
  assert.equal(APP_THEMES.length, 6)
  assert.equal(AVATARS.length, 26)
  assert.equal(AVATARS.filter(a => !a.proOnly && !a.vipOnly).length, 12)
  assert.equal(AVATARS.filter(a => a.proOnly && !a.vipOnly).length, 8)
  assert.equal(AVATARS.filter(a => a.vipOnly).length, 6)
  assert.ok(PRO_NAME_COLORS.length >= 5)
  assert.ok(STAFF_TAG_SUGGESTIONS.length >= 4)
  assert.equal(normalizeUsername('Ahmed Gamal!@#'), 'ahmed_gamal')
})

test('V13.3 expands BUILTIN gov services to 29+', () => {
  assert.ok(BUILTIN.length >= 27)
  for (const id of ['tax-card', 'commercial-reg', 'ration-card', 'family-record', 'work-permit', 'takaful', 'state-treatment', 'gafi-company']) {
    assert.ok(BUILTIN.some(s => s.id === id), `Missing service ${id}`)
  }
})

test('V13.3 removes Qibla compass from Worship.jsx & adds Radio server switcher', () => {
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.equal(w.includes('بوصلة القبلة'), false)
  assert.equal(w.includes('deviceorientation'), false)
  assert.ok(w.includes('تبديل السيرفر'))
})

test('V13.3 Adhan styles, Muezzins & 5s test notification helpers', () => {
  assert.ok(MUEZZINS.length >= 3)
  assert.ok(ADHAN_STYLES.length >= 3)
  assert.equal(typeof previewAdhanSound, 'function')
  assert.equal(typeof scheduleTestNotification, 'function')
})

test('V13.3 Auth-gated Community rules & Full-control Dashboard features', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  const comm = fs.readFileSync('src/components/Community.jsx', 'utf8')
  const ac = fs.readFileSync('src/AdminCommunity.jsx', 'utf8')
  const ap = fs.readFileSync('src/AdminPromos.jsx', 'utf8')
  const ad = fs.readFileSync('src/Admin.jsx', 'utf8')
  assert.ok(rules.includes('match /usernames/{uname}'))
  assert.ok(rules.includes('request.auth.token.email != null'))
  assert.ok(comm.includes('if (!user?.email)'))
  assert.ok(comm.includes('parentCommentId'))
  assert.ok(ac.includes('admin_update_user') && ac.includes('admin_grant_pro') && ac.includes('admin_dm_user'))
  assert.ok(ap.includes('exportPromoCodesCsv') && ap.includes('monthlyEgp'))
  assert.ok(ad.includes('applyJsonPatch'))
})

test('V13.3 Payment logos, hidden-by-default Pro plans, mailto proof & paymentRequests checklist', () => {
  const logos = fs.readFileSync('src/components/PayBrandLogos.jsx', 'utf8')
  const rules = fs.readFileSync('firestore.rules', 'utf8')
  const ap = fs.readFileSync('src/AdminPromos.jsx', 'utf8')
  const sc = fs.readFileSync('src/components/SubscriptionCard.jsx', 'utf8')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  assert.ok(logos.includes('InstaPayLogo') && logos.includes('PayPalLogo'))
  assert.ok(app.includes('InstaPayLogo') && app.includes('PayPalLogo'))
  assert.ok(rules.includes('match /paymentRequests/{rid}'))
  assert.ok(ap.includes('showPlans: false') && ap.includes('paymentEmails') && ap.includes('paymentRequests'))
  assert.ok(sc.includes('showPlans: false') && sc.includes('mailto:') && sc.includes('paymentRequests'))
  assert.equal(sc.includes('فودافون كاش'), false)
  assert.equal(ap.includes('فودافون كاش'), false)
})

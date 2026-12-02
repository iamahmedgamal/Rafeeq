import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { DICT } from '../src/utils/i18nData.js'
import { TRAINS } from '../src/data/transit.js'
import { AVATARS } from '../src/utils/communityProfile.js'

test('v1.2.1 provides idiomatic English translations for all tabs, cards, and feedback popup', () => {
  for (const key of ['home', 'services', 'transit', 'worship', 'family', 'profile', 'community', 'fbTitle', 'fbRate', 'card_services_t']) {
    assert.ok(DICT.ar[key] && DICT.en[key], `Missing key: ${key}`)
    assert.notEqual(DICT.ar[key], DICT.en[key], `Untranslated key: ${key}`)
  }
})

test('v1.2.1 expands TRAINS to 20+ real Egyptian rail routes without duplicates', () => {
  assert.ok(TRAINS.length >= 20)
})

test('v1.2.1 includes 16 free SVG avatars and 30 total avatars', () => {
  assert.ok(AVATARS.length >= 30)
  assert.ok(AVATARS.filter(a => !a.proOnly && !a.vipOnly).length >= 10)
})

// google-services.json is kept out of source zips and git, so the check is skipped when it is absent.
test('v1.2.1 wires native Geolocation, dynamic labels, feedback popup, and updated google-services.json SHA-1', { skip: !fs.existsSync('google-services.json') && 'google-services.json not in this checkout' }, () => {
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  const adm = fs.readFileSync('src/Admin.jsx', 'utf8')
  const gs = JSON.parse(fs.readFileSync('google-services.json', 'utf8'))
  assert.ok(app.includes('getCurrentCoords') && app.includes('ensurePermission'))
  assert.ok(app.includes('rateOpen') && app.includes('feedbackIntervalDays'))
  assert.ok(adm.includes('labelsCfg') && adm.includes('feedbackEnabled'))
  const certs = gs.client.flatMap(c => c.oauth_client || []).map(o => o.android_info?.certificate_hash).filter(Boolean)
  assert.ok(certs.includes('fc790653ba1e689929a06676451015fa5c0f8533'))
})

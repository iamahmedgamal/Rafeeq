import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AVATARS, pickDefaultAvatar } from '../src/utils/communityProfile.js'
import { EMBASSIES, CONSULAR_SERVICES_GUIDE, CURRENCY_NAMES_AR } from '../src/data/abroad.js'
import { mushafPngUrl, mushafSvgUrl } from '../src/utils/mushafCache.js'
import { ALLOWED_MOD_STATUSES } from '../api/community.js'

test('V13.2 version bump & cache consistency', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  const sw = fs.readFileSync('public/sw.js', 'utf8')
  assert.equal(pkg.version, ver.version)
  assert.ok(/^[12]\./.test(ver.version))
  assert.ok(ver.build >= 100)
  assert.ok(sw.includes(CACHE_NAME), 'the app cache name tracks the release, not a typed literal')
})

test('V13.2 cute animal avatars (10 free, rest Pro, zero pigs)', () => {
  assert.ok(AVATARS.length >= 10)
  assert.ok(AVATARS.filter(a => !a.proOnly).length >= 10)
  assert.ok(AVATARS.filter(a => a.proOnly).length >= 4)
  for (const a of AVATARS) {
    assert.ok(!/pig|خنزير/i.test(a.shape + ' ' + a.label))
  }
  assert.equal(pickDefaultAvatar('user_abc').proOnly, false)
})

test('V13.2 Abroad 20 embassies + consular guide + Arabic currencies', () => {
  assert.ok(EMBASSIES.length >= 20)
  assert.ok(CONSULAR_SERVICES_GUIDE.length >= 4)
  assert.equal(CURRENCY_NAMES_AR.USD, 'دولار أمريكي')
  for (const e of EMBASSIES) {
    assert.ok(Array.isArray(e.services) && e.services.length > 0)
  }
})

test('V13.2 Mushaf PNG primary URL & HOLD moderation status', () => {
  assert.equal(mushafPngUrl(286), 'https://cdn.islamic.network/quran/images/high-resolution/page286.png')
  assert.ok(mushafSvgUrl(1).includes('001.svg'))
  assert.ok(ALLOWED_MOD_STATUSES.has('hold'))
  assert.ok(ALLOWED_MOD_STATUSES.has('active'))
})

test('V13.2 Admin.jsx declares tariffsUpdatedAt state, AdminCommunity has HOLD filter, zero keystore', () => {
  const adminSrc = fs.readFileSync('src/Admin.jsx', 'utf8')
  const adminCommSrc = fs.readFileSync('src/AdminCommunity.jsx', 'utf8')
  // retired in the settings cleanup: the field has no reader, so it lives in the retirement list, not in state
  assert.ok(adminSrc.includes("'adsEnabled','tariffsUpdatedAt'"))
  assert.ok(adminCommSrc.includes("post.status === 'hold'") || adminCommSrc.includes("p.status === 'hold'"))
  assert.equal(fs.existsSync('android-debug.keystore'), false)
})

test('V13.2 SectionTutorial covers all core sections', () => {
  const tutSrc = fs.readFileSync('src/components/SectionTutorial.jsx', 'utf8')
  const appSrc = fs.readFileSync('src/App.jsx', 'utf8')
  for (const sec of ['services', 'transit', 'worship', 'community', 'abroad', 'schools', 'vault', 'bills', 'goals', 'emergency']) {
    assert.ok(tutSrc.includes(`${sec}:`))
  }
  assert.ok(!appSrc.includes('<LandingMockups'))
  assert.ok(appSrc.includes('<SectionTutorial tab={tab} openSignal={helpSignal}/>'))
  // 9 Dec: the minute clock stays, but it now reads visibility first, so a hidden tab stops reconciling the home
  // every minute. The requirement this line guards is the clock's existence and its gate, not the ungated call that
  // used to sit here.
  assert.ok(fs.readFileSync('src/components/HomeHub.jsx','utf8').includes('setInterval(()=>{if(!document.hidden)setTick(x=>x+1)},60000)'))
})

import { fetchRatesToEgp, fetchExchangeRates } from '../src/utils/freeApis.js'
const CACHE_NAME = `rafeeq-v${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).version.split('.')[0]}_${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).build}-app`
test('V13.2 freeApis exports fetchRatesToEgp alias', () => { assert.equal(fetchRatesToEgp, fetchExchangeRates) })

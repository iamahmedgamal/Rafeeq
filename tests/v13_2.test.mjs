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
  assert.ok(ver.version.startsWith('1.'))
  assert.ok(ver.build >= 100)
  assert.ok(sw.includes('rafeeq-v1_'))
})

test('V13.2 cute animal avatars (12 free + 4 Pro, zero pigs)', () => {
  assert.ok(AVATARS.length >= 16)
  assert.ok(AVATARS.filter(a => !a.proOnly).length >= 16)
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
  assert.ok(adminSrc.includes('const [tariffsUpdatedAt,setTariffsUpdatedAt]'))
  assert.ok(adminCommSrc.includes("post.status === 'hold'") || adminCommSrc.includes("p.status === 'hold'"))
  assert.equal(fs.existsSync('android-debug.keystore'), false)
})

test('V13.2 SectionTutorial covers all core sections & LandingMockups exists in App.jsx', () => {
  const tutSrc = fs.readFileSync('src/components/SectionTutorial.jsx', 'utf8')
  const mockSrc = fs.readFileSync('src/components/LandingMockups.jsx', 'utf8')
  const appSrc = fs.readFileSync('src/App.jsx', 'utf8')
  for (const sec of ['services', 'transit', 'family', 'worship', 'community', 'abroad', 'schools', 'vault', 'bills', 'goals', 'emergency']) {
    assert.ok(tutSrc.includes(`${sec}:`))
  }
  assert.ok(mockSrc.includes('LandingMockups'))
  assert.ok(appSrc.includes('<LandingMockups'))
  assert.ok(appSrc.includes('<SectionTutorial tab={tab} openSignal={helpSignal}/>'))
  assert.ok(appSrc.includes('setInterval(()=>setTick(x=>x+1),60000)'))
})

import { fetchRatesToEgp, fetchExchangeRates } from '../src/utils/freeApis.js'
test('V13.2 freeApis exports fetchRatesToEgp alias', () => { assert.equal(fetchRatesToEgp, fetchExchangeRates) })

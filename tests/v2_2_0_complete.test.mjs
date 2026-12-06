import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { isAdultFamilyMember } from '../src/utils/familyCard.js'
import { releaseNotes, decideUpdateUi } from '../src/utils/releases.js'
import { APP_VERSION, APP_BUILD, APP_RELEASE_NOTES } from '../src/utils/updater.js'
import { MICROBUS_HUBS, INTERCITY_BUSES, PUBLIC_BUSES, TRAINS } from '../src/data/transit.js'
import { SCHOOLS } from '../src/data/schools.js'
import { trEn } from '../src/utils/i18nContent.js'

test('v2.2.0 Family Health Card: hides vaccinations for adults and shows them for children', () => {
  const calcAge = (birthDate) => {
    if (!birthDate) return null
    const d = new Date(birthDate)
    const months = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24 * 30.4375))
    return { months, text: months < 24 ? `${months} شهر` : `${Math.floor(months / 12)} سنة` }
  }
  assert.equal(isAdultFamilyMember({ name: 'أحمد', relation: 'شخصي' }, calcAge), true)
  assert.equal(isAdultFamilyMember({ name: 'سارة', relation: 'الزوجة' }, calcAge), true)
  assert.equal(isAdultFamilyMember({ name: 'والدي', relation: 'أب' }, calcAge), true)
  assert.equal(isAdultFamilyMember({ name: 'عمر', relation: 'ابن', birthDate: '2000-01-01' }, calcAge), true)
  assert.equal(isAdultFamilyMember({ name: 'ياسين', relation: 'طفل', birthDate: '2025-05-01' }, calcAge), false)
  assert.equal(isAdultFamilyMember({ name: 'ليلى', relation: 'ابنة', birthDate: '2022-05-01' }, calcAge), false)
})

test('v2.2.0 Branded Image Cards wired across Family, Services, Transit, Schools, Bills, and Admin', () => {
  for (const file of [
    'src/components/Family.jsx',
    'src/App.jsx',
    'src/components/Transit.jsx',
    'src/components/Schools.jsx',
    'src/components/BillCalculator.jsx',
    'src/Admin.jsx'
  ]) {
    const src = fs.readFileSync(file, 'utf8')
    assert.ok(src.includes('familyCard'), `${file} should import from familyCard.js`)
  }
})

test('v2.2.0 Mushaf keeps full page image and supports long-press + bottom Ayah strip recitation', () => {
  const worship = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.ok(worship.includes('<img'))
  assert.ok(worship.includes('playSpecificAyah'))
  assert.ok(worship.includes('onTouchStart'))
  assert.ok(worship.includes('onContextMenu'))
})

test('v2.2.0 Transit route suggestion renders at top of page with selection-first UI', () => {
  const transitSrc = fs.readFileSync('src/components/Transit.jsx', 'utf8')
  const commTransitSrc = fs.readFileSync('src/components/CommunityTransit.jsx', 'utf8')
  const commIndex = transitSrc.indexOf('<CommunityTransit openSignal={suggestSignal}')
  // marker kept shape-agnostic: the hubs list is whatever maps fHubs, however its callback is written
  const hubsIndex = transitSrc.indexOf('fHubs.map(')
  assert.ok(commIndex > 0 && commIndex < hubsIndex, 'CommunityTransit must render above the hubs list')
  assert.ok(commTransitSrc.includes('TRANSPORT_MODES'))
  assert.ok(commTransitSrc.includes('INTERCITY_COMPANIES'))
  assert.ok(!commTransitSrc.includes('QUICK_FARES_BY_MODE'), 'unverified quick-fare presets must not be suggested')
  assert.ok(commTransitSrc.includes('اكتب السعر لو متأكد منه فقط'))
  assert.ok(commTransitSrc.includes('serviceClass'))
  assert.ok(commTransitSrc.includes('Microbus hubs are origin/destination places'))
})

test('v2.2.0 Auto-read version & release notes from public/version.json + Dashboard referral points', () => {
  const verJson = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
  assert.equal(APP_VERSION, verJson.version)
  assert.equal(APP_BUILD, verJson.build)
  assert.equal(typeof APP_RELEASE_NOTES, 'string') // launch build ships without release notes (Ahmed 02/12/2026)
  const notes = releaseNotes({}, {})
  assert.ok(Array.isArray(notes))
  assert.deepEqual(releaseNotes({}, {notes:'- a\n- b'}), ['a','b'])
  assert.equal(decideUpdateUi({ currentBuild: 210, remote: { build: 220 }, cfg: {} }), 'optional')

  const adminSrc = fs.readFileSync('src/Admin.jsx', 'utf8')
  const growthSrc = fs.readFileSync('src/admin/AdminGrowth.jsx', 'utf8')
  const apiComm = fs.readFileSync('api/community.js', 'utf8')
  assert.ok(adminSrc.includes('referralInviter') && adminSrc.includes('referralInvitee'))
  assert.ok(growthSrc.includes('referralInviter') && growthSrc.includes('referralInvitee'))
  assert.ok(apiComm.includes('referralInviter') && apiComm.includes('referralInvitee'))
})

test('v2.2.0 Expanded Egyptian transit & schools datasets and complete English translations', () => {
  assert.ok(MICROBUS_HUBS.length >= 45)
  assert.ok(INTERCITY_BUSES.length >= 44)
  assert.ok(PUBLIC_BUSES.length >= 65)
  assert.ok(TRAINS.length >= 36)
  assert.ok(SCHOOLS.length >= 50)
  assert.equal(trEn('+ اقترح خط مواصلات', 'en'), '+ Suggest Transit Route')
  assert.equal(trEn('بطاقة الأسرة (صورة)', 'en'), 'Family Health Card (Image)')
})

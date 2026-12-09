import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { buildServiceShareCard, buildRouteShareCard, publicUrl } from '../src/utils/shareCard.js'

test('service share card is public data only', () => {
  const card = buildServiceShareCard({ name: 'جواز السفر', source: 'وزارة الداخلية', link: 'https://example.gov.eg/p', checkedAt: 'نوفمبر 2026', office: 'مكتب الجوازات', note: 'private', userNotes: 'secret' })
  assert.match(card, /جواز السفر/); assert.match(card, /https:\/\/example\.gov\.eg\/p/); assert.match(card, /نوفمبر 2026/)
  assert.doesNotMatch(card, /secret|private|ref=|\?ref/)
  assert.equal(buildServiceShareCard({}), '')
})
test('non-https links never leave the device', () => {
  assert.equal(publicUrl('http://x.eg'), ''); assert.equal(publicUrl('javascript:alert(1)'), '')
  assert.doesNotMatch(buildServiceShareCard({ name: 'x', link: 'http://x.eg' }), /http:/)
})
test('route share card', () => {
  const card = buildRouteShareCard({ title: 'مترو', from: 'حلوان', to: 'السادات', price: 8, sourceLabel: 'الأنفاق', sourceUrl: 'https://www.nat.gov.eg/' })
  assert.match(card, /لقيتلك مسار من حلوان لـ السادات في رفيق:/)
  assert.ok(card.includes('https://rafeeq-eg.pages.dev/'))
  assert.ok(!card.includes('المصدر') && !card.includes('الأنفاق') && !card.includes('nat.gov.eg') && !card.includes('الأجرة'))
  assert.equal(card.split('\n').length, 1)
})
test('wiring: wird shortcut, travel note, share buttons', () => {
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.match(w, /dar-alifta\.org\/ar\/articles\/details\/4085/); assert.match(w, /saveAudioResume/); assert.match(w, /markWirdRead/)
  // 9 Dec, the 17:11 video: the ward line left the home card, so the home no longer opens the Quran at the page the
  // reader stopped on. The wiring this test is for is unchanged and now lives only in the worship screen: the resume
  // is still saved and still read from the same place.
  const hub = fs.readFileSync('src/components/HomeHub.jsx', 'utf8')
  assert.equal(hub.includes('data-testid="wird-resume"'), false, 'the ward line came back to the home card')
  assert.match(w, /readWirdResume|saveWirdResume|markWirdRead/, 'the worship screen still reads and saves the resume')
  assert.match(fs.readFileSync('src/App.jsx', 'utf8'), /buildServiceShareCard/)
  assert.match(fs.readFileSync('src/components/Transit.jsx', 'utf8'), /buildRouteShareCard/)
})

test('Worship copy derives per-prayer count from daily target and progress banner is scoped locally', () => {
  const worship = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  const banner = fs.readFileSync('src/components/MushafOfflineBar.jsx', 'utf8')
  assert.match(worship, /Math\.ceil\(Math\.ceil\(604\/khatmahDays\)\/5\)/)
  assert.match(worship, /<MushafOfflineBar lang=\{lang\}\/>/)
  assert.doesNotMatch(app, /<MushafOfflineBar lang=\{lang\}\/>/)
  assert.match(banner, /setDismissed\(true\)/)
  assert.match(banner, /stopMushafRun\(\)/)
})

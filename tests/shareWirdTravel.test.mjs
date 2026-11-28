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
  assert.match(card, /من: حلوان/); assert.match(card, /8 ج/)
})
test('wiring: wird shortcut, travel note, share buttons', () => {
  const w = fs.readFileSync('src/components/Worship.jsx', 'utf8')
  assert.match(w, /dar-alifta\.org\/ar\/articles\/details\/4085/); assert.match(w, /saveAudioResume/); assert.match(w, /markWirdRead/)
  assert.match(fs.readFileSync('src/components/HomeHub.jsx', 'utf8'), /كمّل وردك/)
  assert.match(fs.readFileSync('src/App.jsx', 'utf8'), /buildServiceShareCard/)
  assert.match(fs.readFileSync('src/components/Transit.jsx', 'utf8'), /buildRouteShareCard/)
})

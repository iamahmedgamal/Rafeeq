import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'
import { normalizeOptions } from '../src/utils/serviceTemplate.js'

const app = readFileSync('src/App.jsx', 'utf8')
const card = BUILTIN.find(r => r.id === 'id-card')

// The reader is choosing between four prices that buy four different waiting times. Two chips reading «مستعجل» and
// «عاجل» with only an amount between them left the time, which is the whole difference, behind a tap.
test('the four national ID prices reach the screen with the delivery time each one buys', () => {
  const opts = normalizeOptions(card, null, card.fees)
  assert.equal(opts.length, 4)
  const rows = opts.map(o => `${o.label} ${o.fee} ${o.duration}`)
  for (const eta of ['15 يوم', '72 ساعة', '24 ساعة', 'نفس اليوم']) {
    assert.ok(rows.some(r => r.includes(eta)), 'a price reaches the screen without its delivery time: ' + eta)
  }
  assert.match(app, /\{o\.duration&&<span[^>]*>\{o\.duration\}<\/span>\}/, 'the option chip does not print the delivery time')
})

test('the read date under the paper list prints in words, like the sources fold', () => {
  const line = app.split('\n').find(l => l.includes('data-testid="service-docs-read"'))
  assert.ok(line, 'the paper list lost its read line')
  // The read day prints in words like every other date on the screen (9 Dec, Ahmed). The point of the assertion is
  // unchanged: the day is formatted, never a raw machine date.
  assert.match(line, /arDate\(n\.readDate\)/, 'the read date prints as yyyy-mm-dd while every other date on the screen prints in words')
})

test('every paper on the card names a page that can be opened, and the student certificate keeps the centre page', () => {
  for (const d of card.docs) {
    assert.match(String(d.citationUrl || ''), /^https:\/\/(cso\.moi\.gov\.eg|www\.khadamatmisr\.gov\.eg)\//, 'a paper with no openable official page: ' + d.text)
    assert.match(String(d.citationDate || ''), /^\d{4}-\d{2}-\d{2}$/, 'a paper with no read day: ' + d.text)
  }
  const cert = card.docs.find(d => /شهادة ميلاد/.test(d.text))
  assert.ok(cert && /طالب/.test(cert.if), 'the birth certificate is not a student-only paper any more')
  assert.equal(cert.citationUrl, 'https://www.khadamatmisr.gov.eg/node/63')
})

test('the note says the four forms are the ministry page, and that faster press categories are not shown', () => {
  assert.match(card.note, /أربع استمارات بأربع أسعار/)
  assert.match(card.note, /مش معروضة هنا/)
  assert.doesNotMatch(card.note, /(?:^|\D)(?:515|800)(?:\D|$)/, 'an unpublished press price is written into the note')
})

// The minimum age is verified independently; the condition belongs in the title and an informational note,
 // rather than an impossible selectable under-15 case or an unsupported fee/document change.
test('the first-issue age carries verified official sources and the 15+ title', () => {
  const first = VARIANTS['id-card'].find(v => v.id === 'first')
  assert.equal(first.name, 'بطاقة لأول مرة — 15 سنة فأكثر')
  assert.match(first.note, /15 سنة/)
  assert(first.sources.some(s => s.url.includes('cairo.gov.eg/')))
  assert(first.sources.some(s => s.url.includes('fra.gov.eg/')))
})

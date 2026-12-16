// The prayer card's background: what the dashboard may publish, and what the card shows on a given day.
//
// The rules that matter are the ones a user would notice: nothing set draws the flat card, a Ramadan row arrives on
// its own and leaves after Eid, a heavier image than the budget is refused before it is published, and an image that
// is not the card's size cannot slip through by carrying a .webp name.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  activePrayerCardBackground, backgroundApplies, dataUrlByteSize, PRAYER_CARD_HEIGHT, PRAYER_CARD_MAX_BYTES,
  PRAYER_CARD_PRESETS, PRAYER_CARD_WIDTH, prayerCardBackgrounds, prayerCardImageProblem, presetById, presetReady, webpSize
} from '../src/utils/prayerCardBackground.js'

// A WebP whose header declares the given size: what the validator reads. Nothing here is a picture, which is the point
// of the validator - it judges the bytes a phone would have to download, not the file name.
function webpBytes(width, height, extra = 0) {
  const bytes = Buffer.alloc(30 + extra)
  bytes.write('RIFF', 0, 'latin1')
  bytes.writeUInt32LE(22 + extra, 4)
  bytes.write('WEBP', 8, 'latin1')
  bytes.write('VP8L', 12, 'latin1')
  bytes.writeUInt32LE(10 + extra, 16)
  bytes.writeUInt8(0x2f, 20)
  bytes.writeUInt32LE(((width - 1) | ((height - 1) << 14)) >>> 0, 21)
  return bytes
}
const dataUrl = bytes => 'data:image/webp;base64,' + bytes.toString('base64')
const cardImage = () => dataUrl(webpBytes(PRAYER_CARD_WIDTH, PRAYER_CARD_HEIGHT, 20000))

// Muse, 16 December 2026: the card measures 361x150dp = 2.41:1 on the device, and the four photographs are the
// owner's own, cropped to that ratio from his originals. The old constant pair 1170x450 was 2.60:1 and wrong, so the
// presets are four ready JPEGs at 1200x498 and this test now pins the ratio itself.
const jpegSize = bytes => {
  let i = 2
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) { i++; continue }
    const marker = bytes[i + 1]
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] }
    }
    i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3])
  }
  return null
}

test('the four presets ship as the owner own photographs at the card real 2.41 ratio', () => {
  const ready = PRAYER_CARD_PRESETS.filter(row => row.ready)
  assert.equal(ready.length, 4, 'all four photographs the owner picked ship')
  assert.equal(presetReady('al-azhar-night'), true, 'the default is ready')
  for (const preset of PRAYER_CARD_PRESETS) {
    assert.match(preset.src, /^\/prayer-cards\/[a-z0-9-]+\.(jpg|webp|svg)$/, preset.id)
    const bytes = readFileSync(new URL('../public' + preset.src, import.meta.url))
    if (!preset.src.endsWith('.jpg')) continue
    const size = jpegSize(bytes)
    assert.deepEqual(size, { width: PRAYER_CARD_WIDTH, height: PRAYER_CARD_HEIGHT }, preset.id)
    const ratio = size.width / size.height
    assert.ok(Math.abs(ratio - 2.41) < 0.02, preset.id + ' is ' + ratio.toFixed(3) + ':1, not the card 2.41:1')
  }
  assert.ok(Math.abs(PRAYER_CARD_WIDTH / PRAYER_CARD_HEIGHT - 2.41) < 0.02, 'the card constants are the card ratio')
})

test('an uploaded image is accepted only at the card size and inside the budget', () => {
  const image = cardImage()
  assert.equal(prayerCardImageProblem(image), null)
  assert.equal(dataUrlByteSize(image), webpBytes(PRAYER_CARD_WIDTH, PRAYER_CARD_HEIGHT, 20000).length)
  // One byte over the ceiling is over the ceiling.
  assert.equal(prayerCardImageProblem(dataUrl(webpBytes(PRAYER_CARD_WIDTH, PRAYER_CARD_HEIGHT, PRAYER_CARD_MAX_BYTES))), 'weight')
  // A data URL that is not WebP is not an image this card can use.
  assert.equal(prayerCardImageProblem('data:image/jpeg;base64,/9j/4AAQ'), 'webp')
  assert.equal(prayerCardImageProblem('https://example.test/a.webp'), 'webp')
  // Base64 that decodes to something that is not a WebP container.
  assert.equal(prayerCardImageProblem('data:image/webp;base64,' + Buffer.from('not a webp at all, just bytes here').toString('base64')), 'webp')
})

test('the size is read from the file header, so a renamed photograph cannot pass as the card image', () => {
  // A 4x4 VP8L header is a real WebP and the wrong size, which is the case a prefix check would wave through.
  const width = 4 - 1, height = 4 - 1
  const bits = width | (height << 14)
  const header = Buffer.alloc(30)
  header.write('RIFF', 0, 'latin1')
  header.writeUInt32LE(22, 4)
  header.write('WEBP', 8, 'latin1')
  header.write('VP8L', 12, 'latin1')
  header.writeUInt32LE(10, 16)
  header.writeUInt8(0x2f, 20)
  header.writeUInt32LE(bits, 21)
  const url = 'data:image/webp;base64,' + header.toString('base64')
  assert.deepEqual(webpSize(header.toString('latin1')), { width: 4, height: 4 })
  assert.equal(prayerCardImageProblem(url), 'size')
})

test('nothing set is the flat card, and an empty document is valid', () => {
  assert.equal(activePrayerCardBackground(null, '2027-02-20'), null)
  assert.equal(activePrayerCardBackground(prayerCardBackgrounds({ schemaVersion: 1 }), '2027-02-20'), null)
  assert.deepEqual(prayerCardBackgrounds({ schemaVersion: 1 }), { schemaVersion: 1, default: null, scheduled: [] })
})

test('a Ramadan row arrives on its own and the standing background comes back after it', () => {
  const everyday = cardImage()
  const ramadan = dataUrl(webpBytes(PRAYER_CARD_WIDTH, PRAYER_CARD_HEIGHT, 21000))
  const config = prayerCardBackgrounds({
    schemaVersion: 1,
    default: { image: everyday },
    scheduled: [{ id: 'ramadan', name: 'رمضان', image: ramadan, from: '2027-02-18', to: '2027-03-20' }]
  })
  assert.equal(activePrayerCardBackground(config, '2027-02-17').src, everyday)
  assert.equal(activePrayerCardBackground(config, '2027-02-18').src, ramadan)
  assert.equal(activePrayerCardBackground(config, '2027-03-20').src, ramadan)
  assert.equal(activePrayerCardBackground(config, '2027-03-21').src, everyday)
  assert.equal(activePrayerCardBackground(config, '2027-02-20').source, 'upload')
})

test('an open-ended row runs from its start with no end', () => {
  const config = prayerCardBackgrounds({ schemaVersion: 1, scheduled: [{ id: 'from-now', name: 'من النهاردة', image: cardImage(), from: '2027-01-01' }] })
  assert.equal(backgroundApplies(config.scheduled[0], '2027-01-01'), true)
  assert.equal(backgroundApplies(config.scheduled[0], '2099-12-31'), true)
  assert.equal(backgroundApplies(config.scheduled[0], '2026-12-31'), false)
})

test('when two dated rows are live the newer one takes the card, whatever the list order', () => {
  const eid = dataUrl(webpBytes(PRAYER_CARD_WIDTH, PRAYER_CARD_HEIGHT, 22000))
  const ramadan = dataUrl(webpBytes(PRAYER_CARD_WIDTH, PRAYER_CARD_HEIGHT, 21000))
  const config = prayerCardBackgrounds({
    schemaVersion: 1,
    scheduled: [
      { id: 'eid', name: 'العيد', image: eid, from: '2027-03-18', to: '2027-03-24' },
      { id: 'ramadan', name: 'رمضان', image: ramadan, from: '2027-02-18', to: '2027-03-24' }
    ]
  })
  assert.equal(activePrayerCardBackground(config, '2027-03-20').id, 'eid')
  assert.equal(activePrayerCardBackground(config, '2027-03-01').id, 'ramadan')
})

test('an uploaded image reaches the card as its own source', () => {
  const image = cardImage()
  const config = prayerCardBackgrounds({ schemaVersion: 1, default: { image } })
  const active = activePrayerCardBackground(config, '2027-02-20')
  assert.equal(active.source, 'upload')
  assert.equal(active.src, image)
})

test('a row that names no image, two images, an unknown preset or a bad date is refused', () => {
  for (const row of [
    { id: 'a', name: 'x', from: '2027-01-01' },
    { id: 'a', name: 'x', preset: 'nile-dawn', image: cardImage(), from: '2027-01-01' },
    { id: 'a', name: 'x', preset: 'no-such-preset', from: '2027-01-01' },
    { id: 'a', name: 'x', image: cardImage(), from: '2027-13-01' },
    { id: 'a', name: 'x', image: cardImage(), from: '2027-03-01', to: '2027-02-01' },
    // A row with no dates is not scheduled, it is a second standing background, and the document has one of those.
    { id: 'a', name: 'x', image: cardImage() },
    { id: 'a', name: '', image: cardImage(), from: '2027-01-01' },
    { id: 'A BAD ID', name: 'x', image: cardImage(), from: '2027-01-01' }
  ]) assert.equal(prayerCardBackgrounds({ schemaVersion: 1, scheduled: [row] }), null, JSON.stringify(row).slice(0, 80))
})

test('the publisher fields on the head document are dropped, not refused', () => {
  // The app reads settings/prayerCard itself, which carries the version it was saved as beside the value. A validator
  // that refused those fields would make every published background unreadable on the device.
  const image = cardImage()
  const published = prayerCardBackgrounds({ schemaVersion: 1, default: { image }, version: 'fixture-current', publishedAt: '2026-12-13T09:00:00Z' })
  assert.deepEqual(published, { schemaVersion: 1, default: { image }, scheduled: [] })
})

test('duplicate ids, a wrong schema version and unknown fields are refused', () => {
  const row = { id: 'same', name: 'x', image: cardImage(), from: '2027-01-01' }
  assert.equal(prayerCardBackgrounds({ schemaVersion: 1, scheduled: [row, { ...row, name: 'y' }] }), null)
  assert.equal(prayerCardBackgrounds({ schemaVersion: 2 }), null)
  assert.equal(prayerCardBackgrounds({ schemaVersion: 1, extra: true }), null)
  assert.equal(prayerCardBackgrounds({ schemaVersion: 1, default: { preset: PRAYER_CARD_PRESETS[0].id, image: cardImage() } }), null)
})

test('the presets the dashboard offers are the ids the app can resolve', () => {
  for (const preset of PRAYER_CARD_PRESETS) assert.equal(presetById(preset.id).src, preset.src)
  assert.equal(presetById('nope'), null)
  assert.equal(presetReady('nope'), false)
})

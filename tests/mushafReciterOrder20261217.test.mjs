// Ahmed, 14 Dec 2026 (recorded in the native registry, MushafReciters.kt:9-11): the old recordings
// (Sudais above all) sound dated, so the reciter list runs modern voices first and the default is the
// first row. The web carried the older 10-Dec order, which put Husary first and Sudais sixteenth.
// The order below is the native registry's order, copied verbatim; a change on either side fails here
// until both are moved together.
import test from 'node:test'
import assert from 'node:assert/strict'
import { RECITERS, RECITER_BY_ID, surahAudioUrls } from '../src/data/worship.js'

const NATIVE_ORDER = [
  'ar.muaiqly', 'ar.sudais', 'ar.dussary', 'ar.alafasy', 'ar.shaatree', 'ar.ghamadi-40kbps',
  'ar.ahmed-ibn-ali-al-ajamy-128kbps-ketaballah-net', 'ar.abdullaah-3awwaad-al-juhaynee-128kbps',
  'ar.khaalid-abdullaah-al-qahtaanee-192kbps', 'ar.salah-al-budair-128kbps', 'ar.shuraym',
  'ar.fares-abbad-64kbps', 'ar.hani-rifai-192kbps', 'ar.abdullah-basfar-192kbps', 'ar.hudhaify-128kbps',
  'ar.muhsin-al-qasim-192kbps', 'ar.sahl-yassin-128kbps', 'ar.salaah-abdulrahman-bukhatir-128kbps',
  'ar.ali-jaber-64kbps', 'ar.muhammad-ayyoub-128kbps', 'ar.muhammad-jibreel-128kbps',
  'ar.mohammad-al-tablaway-128kbps', 'ar.muhammad-abdulkareem-128kbps', 'ar.aziz-alili-128kbps',
  'ar.khalefa-al-tunaiji-64kbps', 'ar.ayman-sowaid-64kbps', 'ar.yaser-salamah-128kbps',
  'ar.nabil-rifa3i-48kbps', 'ar.husary', 'ar.husary-128kbps-mujawwad', 'ar.husary-muallim-128kbps',
  'ar.minshawi', 'ar.minshawy-mujawwad-192kbps', 'ar.minshawy-teacher-128kbps', 'ar.abdulbasit',
  'ar.abdul-basit-mujawwad-128kbps', 'ar.mustafa-ismail-48kbps', 'ar.parhizgar-48kbps',
  'ar.karim-mansoori-40kbps',
]

test('the reciter list runs in the native registry order, modern voices first', () => {
  assert.deepEqual(RECITERS.map(r => r.id), NATIVE_ORDER)
})

test('the default reciter is the first row, so it is the same voice the app opens on', () => {
  assert.equal(RECITERS[0].id, 'ar.muaiqly')
  // A saved choice is read before this default anywhere a reciter is picked, so reordering the list
  // never moves a listener who already chose one.
  assert.ok(RECITER_BY_ID['ar.muaiqly'])
})

test('a surah plays from mp3quran first, then quranicaudio, the same pair and order as the app', () => {
  const urls = surahAudioUrls('ar.muaiqly', 1)
  assert.equal(urls.length, 2)
  assert.match(urls[0], /^https:\/\/cdn\.mp3quran\.net\//)
  assert.match(urls[1], /^https:\/\/download\.quranicaudio\.com\//)
  const husary = surahAudioUrls('ar.husary', 114)
  assert.match(husary[0], /^https:\/\/cdn\.mp3quran\.net\//)
  assert.match(husary[1], /^https:\/\/download\.quranicaudio\.com\//)
  assert.deepEqual(surahAudioUrls('ar.nonexistent', 1), [])
})

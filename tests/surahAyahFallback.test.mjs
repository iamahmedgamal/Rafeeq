import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RECITER_MIRRORS, RECITER_URLS, RECITERS, surahAyahQueue } from '../src/data/worship.js'

// 24 of the 32 reciters with a whole-surah set have one host for it. When that host refuses, the recitation used to
// end. The same reciter's ayah set is a second source on a different host, so the surah now continues ayah by ayah
// from its first ayah, and the screen says the source switched instead of pretending nothing happened.

const player = readFileSync(new URL('../src/utils/quranPlayer.js', import.meta.url), 'utf8')
const worship = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')

test('the switch happens: a surah becomes the same reciter\'s ayahs, from the first ayah', () => {
  const fatiha = surahAyahQueue(1, 'ar.sudais')
  assert.equal(fatiha.length, 7, 'الفاتحة is seven ayahs')
  assert.match(fatiha[0].url, /everyayah\.com\/data\/Abdurrahmaan_As-Sudais_192kbps\/001001\.mp3$/)
  assert.equal(fatiha[0].alternatives.length, 1, 'every ayah carries its second host, like the ayah queue')
  const baqara = surahAyahQueue(2, 'ar.sudais')
  assert.equal(baqara.length, 286)
  assert.match(baqara[285].url, /002286\.mp3$/)
  assert.equal(baqara[0].title, 'البقرة — آية 1')
})

test('the switch has a player path that reports when there is nothing to fall back to', () => {
  assert.match(player, /export async function playSurahByAyahs\(/)
  const body = player.slice(player.indexOf('export async function playSurahByAyahs('), player.indexOf('// queue: the tracks the service may continue through'))
  assert.match(body, /const queue = surahAyahQueue\(surahNum, reciterId\)/)
  assert.match(body, /if \(!queue\.length\) return false/, 'a reciter with no ayah set says so instead of playing nothing')
  assert.match(body, /queue: rest/)
  assert.match(body, /byAyahs: true/, 'the track knows it came from the ayah fallback')
  assert.deepEqual(surahAyahQueue(1, 'no-such-reciter'), [], 'no ayah set, no queue')
})

test('the switch does not happen when the surah plays', () => {
  const calls = [...worship.matchAll(/playSurahByAyahs\(/g)]
  assert.equal(calls.length, 2, 'the reader and the listen screen, nothing else')
  for (const hit of calls) {
    const before = worship.slice(Math.max(0, hit.index - 700), hit.index)
    assert.match(before, /if \(!ok\)|if\(!ok\)/, 'the fallback sits inside the failure branch, not on the happy path')
  }
  // The happy path still records the surah as what is playing, whether the file or the ayahs carried it.
  assert.match(worship, /playingModeRef\.current = 'surah'/)
})

test('the eight mp3quran mirrors are untouched by the fallback', () => {
  assert.ok(Object.keys(RECITER_MIRRORS).length >= 8)
  for (const id of Object.keys(RECITER_MIRRORS)) assert.ok(RECITER_URLS[id], `mirror for unknown reciter ${id}`)
  assert.ok(RECITERS.filter(r => RECITER_URLS[r.id]).length >= 8)
})

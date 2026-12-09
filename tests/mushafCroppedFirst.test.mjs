import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// «صور المصحف اتغيرت والنص واقف على الشمال بهامش كبير فاضي». The reader had a raw CDN page as the second choice for
// its image source, so before the cropped page arrived the screen showed one half of a printed spread: the Quran
// column off to one side and a wide empty margin beside it. It also made the loading spinner unreachable, because a
// source that is never empty never shows one. These assertions hold the reader to the cropped page alone until it
// actually fails.
const reader = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')

test('the reader shows the cropped page or a spinner, never a raw page while it loads', () => {
  assert.match(reader, /const activeImgSrc = blobUrl \|\| \(rawPage \? \(directCandidates\[imgCandidateIdx\] \|\| directCandidates\[0\]\) : null\)/,
    'the raw file may only be chosen once the cropped page has failed')
  assert.doesNotMatch(reader, /const activeImgSrc = blobUrl \|\| directCandidates/,
    'a raw CDN page as the second choice is the uncropped spread on screen')
  assert.match(reader, /loadingPage && !activeImgSrc/, 'the spinner has to be reachable')
})

test('the raw file is a last resort: the fallback is armed by the failure, not by opening a page', () => {
  assert.match(reader, /const \[rawPage, setRawPage\] = useState\(false\)/)
  assert.match(reader, /setRawPage\(false\)\s*\n\s*setTopSurah\(0\)/, 'opening a page clears the fallback')
  assert.match(reader, /setRawPage\(true\)\s*\n\s*setSvgFailed\(false\)/, 'only a failed cropped page arms it')
})

test('there is no direct candidate left: the page is the archive page or the reader says so', async () => {
  const cache = readFileSync(new URL('../src/utils/mushafCache.js', import.meta.url), 'utf8')
  assert.match(cache, /export function mushafDirectImageCandidates\(\) \{[\s\S]*?return \[\]\n\}/,
    'the reader no longer points its <img> at a CDN file at all')
  assert.match(cache, /files\.quran\.app\/hafs\/madani\/zips/,
    'the page comes from the same archive the reference app ships')
})

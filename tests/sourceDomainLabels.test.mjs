import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec (بند 12): a source printed as a bare name ("جنيه", "دليلك") is not a source. Every source line in
// the travel-and-money screens carries the domain the link goes to, the way the embassy card already does.
const gold = readFileSync(new URL('../src/components/LocalGold.jsx', import.meta.url), 'utf8')
const abroad = readFileSync(new URL('../src/components/Abroad.jsx', import.meta.url), 'utf8')

// 21 Dec 2026 (Ahmed): the gold card's link left the screen for the sources page, so this test asks the rule that still
// holds there - the card names the host as text, never a bare name, and the page carries the link.
test('the gold card names its host as text and the page carries the link', () => {
  assert.match(gold, /\{sourceHost\(LOCAL_GOLD_SOURCE\)\}/, 'the card prints the domain it read')
  assert.match(gold, /const sourceHost=url=>\{try\{return new URL\(url\)\.hostname/)
  assert.doesNotMatch(gold, /href=\{LOCAL_GOLD_SOURCE\}/, 'and no longer links it beside the quote')
})

test('the bank comparison link prints the host it goes to', () => {
  assert.match(abroad, /href="https:\/\/geneh\.app\/en\/rates"[^>]*>\{trEn\('كل البنوك على جنيه', lang\)\} · <bdi dir="ltr">geneh\.app<\/bdi>/)
})

test('no source line in the two screens is a bare name only', () => {
  // The exchange line still names the host it read from, now as text rather than as a link (21 Dec 2026: the link moved
  // to the sources page). The embassy line left the screen entirely on 9 Dec.
  assert.match(abroad, /\{sourceHost\(rates\.sourceUrl\) \|\| '—'\}/, 'the rate line prints the domain it read')
  assert.equal(abroad.includes('new URL(cur.url).hostname'), false, 'the embassy source line is gone, not shortened')
})

test('the provider line on the gold card names its host too', () => {
  assert.match(gold, /\{trEn\('آي صاغة عبر دليلك', lang\)\}\{sourceHost\(LOCAL_GOLD_SOURCE\)\?/)
})

test('the travel-and-money footer names a site for the sources that have one', () => {
  const data = readFileSync(new URL('../src/data/abroad.js', import.meta.url), 'utf8')
  assert.match(data, /المصريين بالخارج \(mfa\.gov\.eg\)/)
  assert.match(data, /AlAdhan API \(api\.aladhan\.com\)/)
})

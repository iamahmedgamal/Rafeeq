import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec (بند 12): a source printed as a bare name ("جنيه", "دليلك") is not a source. Every source line in
// the travel-and-money screens carries the domain the link goes to, the way the embassy card already does.
const gold = readFileSync(new URL('../src/components/LocalGold.jsx', import.meta.url), 'utf8')
const abroad = readFileSync(new URL('../src/components/Abroad.jsx', import.meta.url), 'utf8')

test('the gold source link prints the host and is 44px tall', () => {
  assert.match(gold, /className="inline-flex min-h-11 items-center text-xs text-slate-500 underline/)
  assert.match(gold, /\{sourceHost\(LOCAL_GOLD_SOURCE\)\}/)
  assert.match(gold, /const sourceHost=url=>\{try\{return new URL\(url\)\.hostname/)
})

test('the bank comparison link prints the host it goes to', () => {
  assert.match(abroad, /href="https:\/\/geneh\.app\/en\/rates"[^>]*>\{trEn\('كل البنوك على جنيه', lang\)\} · <bdi dir="ltr">geneh\.app<\/bdi>/)
})

test('no source link in the two screens is a bare name only', () => {
  // The exchange line builds its host from the URL it links to. The embassy line left the screen for the sources
  // page (Ahmed, 9 Dec), so there is no bare-name link left to guard there.
  assert.match(abroad, /\{sourceHost\(rates\.sourceUrl\)\?<> · <bdi dir="ltr">\{sourceHost\(rates\.sourceUrl\)\}<\/bdi><\/>\:null\}/)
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

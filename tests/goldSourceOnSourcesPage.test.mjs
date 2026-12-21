import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Ahmed, 21 Dec 2026: «كل رقم في التطبيق ليه مصدر ظاهر». The gold card prints dealer quotes, and the page that holds
// every source had no gold row - so the card carried its own link, which is the one thing the rule keeps off a row.
// The fix is the page, not an exemption: the row reads the same constant the card reads, so the two cannot drift
// apart, and the card keeps the host as text so the reader still knows where the number came from.
const page = fs.readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const card = fs.readFileSync(new URL('../src/components/LocalGold.jsx', import.meta.url), 'utf8')

test('the sources page carries a gold section that reads the gold card own source constant', () => {
  assert.match(page, /import \{ LOCAL_GOLD_SOURCE \} from '\.\.\/utils\/localGoldPreparation\.js'/, 'the page imports the constant the card reads')
  assert.match(page, /data-testid="sources-gold"/, 'the section exists')
  assert.match(page, /data-testid="sources-gold-row"/, 'the row exists')
  assert.match(page, /url: LOCAL_GOLD_SOURCE/, 'the row is built on the constant, never a retyped URL')
  assert.match(page, /href=\{r\.url\}/, 'the row links the page it was read from')
  assert.doesNotMatch(page, /https:\/\/getdaleelak\.com/, 'the URL is not typed out a second time')
})

test('the gold row says the price has no fixed read day instead of inventing one', () => {
  assert.match(page, /مفيش تاريخ قراءة ثابت/, 'the Arabic row says it')
  assert.match(page, /no fixed read day/, 'and so does the English one')
})

test('the gold card names its source and no longer links it', () => {
  assert.doesNotMatch(card, /href=\{LOCAL_GOLD_SOURCE\}/, 'the card does not print the source link beside the quote')
  assert.match(card, /sourceHost\(LOCAL_GOLD_SOURCE\)/, 'the card still names the host in text')
})

test('the gold row is counted by the page search, so it can never be found by nothing', () => {
  assert.match(page, /goldShown\.length === 0/, 'the empty sentence speaks for the gold row too')
  assert.match(page, /const goldShown = term \? GOLD_ROWS\.filter/, 'the search filters the gold rows')
})

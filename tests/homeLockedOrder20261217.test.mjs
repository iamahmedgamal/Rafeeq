import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
test('locked home order: search, prayer, strip, ask, expenses, vault, sections', () => {
  const marks = ['<SearchComponent', '<PrayerCardFace', 'data-testid="home-thin-line"', 'data-testid="home-ask-card"', 'data-testid="home-expenses-card"', 'data-testid="home-vault-card"', '<HomeSectionsHeader', 'data-testid="home-small-tiles"']
  const at = marks.map(m => src.indexOf(m))
  assert.ok(at.every((v, i) => v >= 0 && (i === 0 || v > at[i - 1])), at.join(','))
})
test('pinned lead cards leave tiles; remaining keep user/live order', () => {
  assert.match(src, /const rest=items\.filter\(c=>!pinned\.has\(c\.id\)\)/)
  assert.match(src, /applyLiveCards\(orderedCards,live,lang\)/)
  assert.match(src, /userOrderedCards/)
})
test('expenses is today number plus only; vault independent full card', () => {
  assert.match(src, /expToday/)
  assert.match(src, /aria-label=\{homeProfileText\(lang, "سجّل مصروف"\)\}>\+<\/button>/)
  assert.match(src, /data-testid="home-vault-card" onClick=\{\(\)=>openPortal\('vault'\)\}/)
})

test('lead row keeps products and bills line inside, before vault, out of tiles', () => {
  const lead = src.indexOf('data-testid="home-lead-cards"')
  const prod = src.indexOf('data-testid="home-products-card"')
  const bills = src.indexOf('data-testid="home-bills-line"')
  const vault = src.indexOf('data-testid="home-vault-card"')
  const tiles = src.indexOf('data-testid="home-small-tiles"')
  assert.ok(lead > 0 && prod > lead && bills > prod && vault > bills && tiles > vault, [lead,prod,bills,vault,tiles].join(','))
  assert.ok(src.includes("localStorage.getItem('rfq_bill_calc_last')"), 'bills line reads the calculator estimate')
})

test('bills keeps a tile entry when no bill calculation is saved', () => {
  // The bills line renders only with a saved estimate; pinning bills out of the tiles
  // unconditionally would leave it with no entry point at all in that state.
  assert.match(src, /billCard&&bill\?\['bills'\]:\[\]/)
  assert.match(src, /\{billCard&&bill&&<button[^>]*data-testid="home-bills-line"/)
})

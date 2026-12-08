import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const home = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const start = home.indexOf('data-testid="home-more-cards"')
const end = home.indexOf('aria-label="بيتك"')
const day = start >= 0 ? home.slice(start, end > start ? end : start + 3000) : ''

// The 8 Dec home patch moved this card out of the lead-card row to the block below the section tiles.
// The order is read from each part's own anchor rather than from a character distance between two of them: an icon
// wrapper around the title is a shape change, not a reordering, and a distance-based span broke on exactly that.
test('the day card says what it is below the section tiles', () => {
  const title = day.indexOf('cardTitle(day)')
  const desc = day.indexOf('cardDesc(day)')
  const button = day.indexOf('className="rf-tap mt-2')
  assert.ok(title >= 0, 'the day card renders its title')
  assert.ok(desc > title, 'the description comes after the title')
  assert.ok(button > desc, 'and the button comes after the description')
})

test('the description it renders is the card data, not a written-in sentence', () => {
  const desc = home.slice(home.indexOf('const cardDesc='), home.indexOf('const cardDesc=') + 400)
  assert.ok(desc.includes("c.id==='cards'"), 'the cards entry reads the card data')
  assert.ok(desc.includes('c.d'), 'the Arabic text comes from the card definition')
})

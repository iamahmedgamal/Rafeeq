import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const home = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

// This file used to pin the wide amber card below the tiles: its title, then its description, then its own
// «شوف البطاقة» button. Ahmed asked for that shape to go — the colour was wrong and the card is not the most
// important thing on the screen — so it is now one tile in the row that ends with سفر وفلوس. A row tile carries
// no description and no second button: the whole tile is the button. The substance this file defends is
// unchanged, so the assertions moved with it: the title and the icon come from the card's own data (so the card
// keeps the icon the other patch gave it), and one tap on the tile opens it.
const rowStart = home.indexOf('data-testid="home-small-tiles"')
const rowEnd = home.indexOf('data-testid="home-more-cards"')
const row = rowStart >= 0 ? home.slice(rowStart, rowEnd > rowStart ? rowEnd : rowStart + 3000) : ''

test('the day card is drawn as a tile of the row, from the card data', () => {
  assert.ok(home.includes('homeTilesWithDayCard(rest,day'), 'the day card reaches the tile row through the placement rule, not a hand-written line')
  assert.ok(row.length > 0, 'the tile row renders')
  assert.ok(row.includes('cardTitle(c)'), 'a tile takes its title from the card definition')
  assert.ok(row.includes('const Icon=c.I'), 'and its icon from the same definition, so the day card keeps the icon it had')
  assert.ok(row.includes('<Icon size={20}/>'), 'and draws it in the tile badge, not just reads it')
})

test('the whole tile is the button that opens the card', () => {
  assert.ok(row.includes('onClick={()=>openPortal(c.id)}'), 'one tap on the tile opens the card it names')
  assert.equal(row.includes('شوف البطاقة'), false, 'a row tile has no second button inside it')
})

test('the description it renders is the card data, not a written-in sentence', () => {
  const desc = home.slice(home.indexOf('const cardDesc='), home.indexOf('const cardDesc=') + 400)
  assert.ok(desc.includes("c.id==='cards'"), 'the cards entry reads the card data')
  assert.ok(desc.includes('c.d'), 'the Arabic text comes from the card definition')
})

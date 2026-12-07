// Home grid vs card table: a section the grid asks for but HOME_CARDS does not define is a screen
// nobody can reach (that is how الأهداف shipped mounted and unreachable). The reverse - a card no
// list asks for - is a card nobody can ever see, so both directions are checked here.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(p, 'utf8')

test('home cards: every id the grid asks for exists, and every card is asked for', () => {
  const app = read('src/App.jsx')
  const hub = read('src/components/HomeHub.jsx')
  const cards = [...app.matchAll(/\{id:'([a-z]+)'/g)].map(m => m[1])
  // The two fixed lists HomeHub renders when there is no published live config.
  const lists = [...hub.matchAll(/\[((?:\s*'[a-z]+',?)+)\s*\]/g)]
    .map(m => [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]))
    .filter(list => list.length >= 5)
  assert.ok(lists.length >= 2, 'expected the two fixed home section lists in HomeHub')
  const asked = [...new Set(lists.flat())]
  for (const id of asked) {
    assert.ok(cards.includes(id), `HomeHub asks for section '${id}' but HOME_CARDS in src/App.jsx has no card with that id, so nothing renders for it`)
  }
  for (const id of cards) {
    assert.ok(asked.includes(id), `HOME_CARDS defines card '${id}' but no HomeHub section list asks for it, so no user can ever see it`)
  }
})

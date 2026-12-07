import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { transform } from 'esbuild'

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// The governorate chips are tappable while the list is still collapsed, and the first row shown is the only row
// on screen. Pressing القاهرة set the filter and changed nothing visible, so it read as a chip that does nothing:
// the morning review pressed it, saw no response, expanded the list and counted the rows as if unfiltered. A chip
// now opens the list it filters.

test('pressing a governorate chip opens the list it filters', () => {
  const src = read('src/components/Places.jsx')
  assert.ok(src.includes('onClick={()=>{haptic(6);setGov(g);setShowAll(true)}}'), 'the governorate chip expands the list')
})

test('the other two filter chips open it too, for the same reason', () => {
  const src = read('src/components/Places.jsx')
  assert.ok(src.includes('onClick={()=>{haptic(6);setEveOnly(v=>!v);setShowAll(true)}}'), 'the evening chip expands the list')
  assert.ok(src.includes('onClick={()=>{haptic(6);setFavOnly(v=>!v);setShowAll(true)}}'), 'the favourites chip expands the list')
})

test('the chips are unchanged otherwise, and Places.jsx still parses', async () => {
  const src = read('src/components/Places.jsx')
  assert.ok(src.includes("(gov===g?'bg-nile text-white dark:bg-brand':'bg-white text-slate-600"), 'the active chip still shows its state')
  await transform(src, { loader: 'jsx' })
})

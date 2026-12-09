// Main, 10 Dec (item 14, verified branch): the verified sheet spent a paragraph on sourcing before saying anything
// useful. It now says the source and the review date in one line and puts the office's own note under «ليه؟».
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {placePinSourceLabel,placePinVerified} from '../src/utils/placeDiscovery.js'
const src=fs.readFileSync(new URL('../src/components/Places.jsx',import.meta.url),'utf8')

// Main, 10 Dec: the source is named by the body behind the host where that was checked, and by the host otherwise
// (office-0017). The line itself stays one line either way.
test('the source is named, not described in a paragraph', () => {
  assert.equal(placePinSourceLabel({coordinateSourceUrl:'https://www.openstreetmap.org/node/14320230654'}),'OpenStreetMap')
  assert.equal(placePinSourceLabel({coordinateSourceUrl:'http://insecure.example/x'}),'')
  assert.equal(placePinSourceLabel({}),'')
})

test('the verified line is the source and the review date', () => {
  const at=src.indexOf('data-testid="place-coordinate-note"')
  const line=src.slice(at,src.indexOf('</p>',at))
  assert.match(line,/placePinSourceLabel\(sheet\)/,'names the source')
  assert.match(line,/arDate\(sheet\.coordinateVerifiedAt\)/,'dates the review')
  assert.ok(line.length<260,'the line stays a line, not a paragraph')
  assert.ok(!/coordinateNote/.test(line),'the office note is not in the short line any more')
})

test('the office note moved under «ليه؟»', () => {
  const at=src.indexOf('data-testid="place-coordinate-why-verified"')
  assert.ok(at>0,'the verified branch has its own «ليه؟»')
  const block=src.slice(at,src.indexOf('</details>',at))
  assert.match(block,/coordinateNote/,'the note is inside the fold')
  assert.match(block,/ليه؟/,'and the fold is labelled')
})

test('a verified pin is still the one that shows this line', () => {
  assert.equal(placePinVerified({coordinatesVerified:true,lat:30.07,lng:31.28,coordinateSourceUrl:'https://www.openstreetmap.org/node/1',coordinateVerifiedAt:'2026-12-09'},Date.parse('2026-12-10T00:00:00Z')),true)
})

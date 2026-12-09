import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
test('both metro map entry paths reset previous pan, zoom and touch state',()=>{
 const source=readFileSync('src/components/Transit.jsx','utf8')
 // Both entry points now call one opener, so the reset is asserted once on the opener and the two call sites are
 // asserted to exist. The guarantee is the same: opening the map never inherits an old pan, zoom or touch state.
 const opens=[...source.matchAll(/onClick=\{openMetroMap\}/g)]
 assert.equal(opens.length,2)
 const opener=/const openMetroMap=\(\)=>\{([^\n]*)\}/.exec(source)
 assert.ok(opener,'openMetroMap is defined')
 assert.match(opener[1],/setMetroZoom\(1\)/)
 assert.match(opener[1],/setMetroPan\(\{x:0,y:0\}\)/)
 assert.match(opener[1],/setTouchState\(null\)/)
 assert.match(opener[1],/__rfqMetroTap=0/)
})
test('metro fullscreen controls retain a 44px minimum touch target',()=>{
 const source=readFileSync('src/components/Transit.jsx','utf8').split('{metroMapOpen&&createPortal')[1].split('onDoubleClick={toggleMetroZoom}')[0]
 assert.equal((source.match(/min-h-11 min-w-11/g)||[]).length,4)
})

// The map toggle row is the way into the metro map, and it was 24px tall: the whole row is the target, so the
// row carries the floor, not the small pill inside it.
test('the metro map toggle row keeps a 44px touch target', () => {
  const source = readFileSync('src/components/Transit.jsx', 'utf8')
  const row = /onClick=\{\(\)=>setMetroMapSlide\(v=>!v\)\} className="([^"]+)"/.exec(source)
  assert.ok(row, 'the map toggle row exists')
  assert.match(row[1], /\bmin-h-11\b/, 'the row is at least 44px tall so a finger can hit it')
})

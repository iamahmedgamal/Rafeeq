import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
test('both metro map entry paths reset previous pan, zoom and touch state',()=>{
 const source=readFileSync('src/components/Transit.jsx','utf8')
 const opens=[...source.matchAll(/onClick=\{\(\)=>\{([^}]*\{x:0,y:0\}[^;]*;[^}]*)setMetroMapOpen\(true\)\}\}/g)]
 assert.equal(opens.length,2)
 for(const [entry]of opens){assert.match(entry,/setMetroZoom\(1\)/);assert.match(entry,/setMetroPan\(\{x:0,y:0\}\)/);assert.match(entry,/setTouchState\(null\)/);assert.match(entry,/__rfqMetroTap=0/)}
})
test('metro fullscreen controls retain a 44px minimum touch target',()=>{
 const source=readFileSync('src/components/Transit.jsx','utf8').split('{metroMapOpen&&createPortal')[1].split('onDoubleClick={toggleMetroZoom}')[0]
 assert.equal((source.match(/min-h-11 min-w-11/g)||[]).length,4)
})

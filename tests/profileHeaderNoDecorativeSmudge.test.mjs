import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed: «شايف المربع الأخضر ده، إيه لازمته؟» (19:29). It was a radial mint gradient pinned to the
// top-right corner of the profile card at 14% opacity, landing as a soft green box behind the edit
// button. It carried nothing: no state, no meaning, no tap. The card's own background and a studio
// background image are what fill it.
const src=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')

test('the gradient that landed behind the edit button is gone',()=>{
  assert.ok(!src.includes('radial-gradient(circle at 85% 0%'),'the decorative overlay is removed')
})

test('the card still draws a studio background when the member picked one',()=>{
  assert.match(src,/studioBackground&&<img src=\{studioBackground\.image\}/)
})

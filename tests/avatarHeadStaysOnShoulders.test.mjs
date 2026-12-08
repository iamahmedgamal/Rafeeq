import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed, on his own profile avatar (19:07), saw his head come out of his body. The head motion
// class sat on a group holding only the head, while the body carried its own separate breathing
// animation. Every head motion that translates therefore moved the head off the shoulders: m-pop
// drops it 8 viewBox units (a fifth of the avatar) and m-hop lifts it 3. The animals never had this
// problem because their motion class wraps the whole face and body together. The figure now moves as
// one piece.
const src=readFileSync(new URL('../src/components/AnimatedGlyphs.jsx',import.meta.url),'utf8')
const human=src.slice(src.indexOf('function Human('),src.indexOf('const HUMANS ='))

test('the head motion wraps the whole figure, body included',()=>{
  const figure=human.indexOf('<g className={`rfa-m-${m}`}>')
  const body=human.indexOf('className="rfa-breathe"')
  assert.ok(figure>0,'the motion class is on the figure')
  assert.ok(body>figure,'the body sits inside the group that moves')
})

test('no head-only group carries a translating motion class any more',()=>{
  const afterBody=human.slice(human.indexOf('className="rfa-breathe"'))
  const headStart=afterBody.indexOf('{halo &&')
  assert.ok(headStart>0,'the head group is still there')
  const headGroup=afterBody.slice(0,headStart)
  assert.ok(!/rfa-m-\$\{m\}/.test(headGroup),'the head group is plain, so the head cannot leave the body')
})

test('the motions that translate are still the ones the fix has to survive',()=>{
  const css=readFileSync(new URL('../src/index.css',import.meta.url),'utf8')
  assert.ok(css.includes('@keyframes m-pop{0%,10%{transform:translateY(8px)}'),'m-pop still translates by 8 units')
  assert.ok(css.includes('@keyframes m-hop{0%,40%,100%{transform:translateY(0) scale(1,1)}10%{transform:translateY(0) scale(1.04,.94)}22%{transform:translateY(-3px) scale(.97,1.04)}'),'m-hop still translates by 3 units')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 83 (19:39): «في حاجات أفاتارات موجودة، ولكن هي ما فيهاش حركة». The loop stays a Pro perk — that
// was the whole point of the twelve-card budget — but a free avatar had no arrival at all, so a grid of
// them read as a wall of stickers. It now gets one entrance: 260 ms, opacity and scale, no loop.
const svg=readFileSync(new URL('../src/components/AvatarSvg.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/index.css',import.meta.url),'utf8')

test('a free avatar carries the entrance, a pro avatar does not',()=>{
  // A frozen avatar (a feed) gets no entrance at all; a moving one still gets its single arrival.
  // The requirement changed on 9 Dec: the picker asks for the arrival itself, so the gate is now
  // `entrance || (!still && !av.proOnly)`. Still keeps the feed motionless; the picker passes `entrance`.
  assert.match(svg,/const arrive = entrance \|\| \(!still && !av\.proOnly\) \? 'rf-av-in' : ''/)
  assert.match(svg,/className=\{`\$\{dim\} relative shrink-0 rounded-full \$\{animCls\} \$\{frameCls\} \$\{arrive\}\$\{stillCls\}`\}/)
})

test('the entrance runs once and never loops',()=>{
  assert.ok(css.includes('.rf-av-in{animation:rf-av-in 260ms'),'one 260 ms run')
  const rule=css.slice(css.indexOf('.rf-av-in{'),css.indexOf('}',css.indexOf('.rf-av-in{'))+1)
  assert.ok(!rule.includes('infinite'),'no loop on a free avatar')
})

test('the grid is present on the first frame and settles, rather than blooming out of nothing',()=>{
  // A rendered review at 390 with 45 avatars: at frame zero the sheet showed an empty grid and the
  // avatars appeared out of it, which reads as still loading on a slow phone. The start is now .35
  // and .94, so the avatars are already there and settle. The 260 ms is unchanged.
  assert.ok(css.includes('@keyframes rf-av-in{from{opacity:.35;transform:scale(.94)}to{opacity:1;transform:scale(1)}}'),'starts visible at .35 and .94')
  assert.ok(!css.includes('from{opacity:0;transform:scale'),'nothing starts from nothing')
})

test('reduce-motion keeps the fade from the same starting point and drops the scale',()=>{
  assert.ok(css.includes('@media (prefers-reduced-motion:reduce){.rf-av-in{animation:rf-av-in-fade 200ms linear both}'))
  assert.ok(css.includes('@keyframes rf-av-in-fade{from{opacity:.35}to{opacity:1}}'),'the fade starts where the entrance starts')
})

test('the pro loop is untouched, so the paid motion is still paid',()=>{
  assert.ok(css.includes('.rfa .rfa-m-pop{transform-origin:50% 100%;animation:m-pop 3.6s ease-in-out infinite}'))
  assert.ok(css.includes('.rfa.rfa-still{animation:none!important}'),'a frozen avatar still freezes')
})

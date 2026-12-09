// 9 Dec: a free avatar sat completely still while a Pro one looped («حاجات أفاتارات موجودة، ولكن هي ما فيهاش حركة»).
// The free one now gets a cheap loop - one element, one keyframe, transform only - and Pro keeps the full one.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const svg = fs.readFileSync(new URL('../src/components/AvatarSvg.jsx', import.meta.url), 'utf8')

test('the free pulse is one transform-only keyframe', () => {
  const start = css.indexOf('@keyframes rf-av-free-pulse')
  const kf = css.slice(start, start + 120)
  assert.match(kf, /transform:scale\(1\.035\)/, 'the loop is a scale')
  assert.doesNotMatch(kf, /filter|box-shadow|background-position/, 'a free loop must not repaint')
  const rule = css.slice(css.indexOf('.rf-av-free-pulse{'), css.indexOf('}', css.indexOf('.rf-av-free-pulse{')) + 1)
  assert.match(rule, /animation:rf-av-free-pulse 4\.4s ease-in-out infinite/)
})

test('only a free, unfrozen avatar pulses', () => {
  assert.match(svg, /\(still\|\|av\.proOnly\?'':' rf-av-free-pulse'\)/)
})

test('reduce-motion still turns it off', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\* \{ transition: none !important; animation: none !important; \}/)
})

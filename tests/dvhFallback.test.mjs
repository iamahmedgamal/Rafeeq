import { fileURLToPath as nativeFilePath } from 'node:url'
// 10 ديسمبر 2026: على WebView 91 (Chrome 91) وحدات dvh مش موجودة، فكل كلاس Tailwind زي
// max-h-[50dvh] بيتترمي بالكامل والارتفاع بيضيع. الحل في CSS واحدة: @supports not (max-height: 1dvh)
// بتعيد نفس الكلاسات بقيم vh. الاختبار ده بيقفل الباب على أي كلاس dvh جديد يتضاف من غير سطر هناك.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = nativeFilePath(new URL('../src/', import.meta.url))
const walk = dir => readdirSync(dir).flatMap(name => {
  const p = join(dir, name)
  return statSync(p).isDirectory() ? walk(p) : [p]
})

const files = walk(root).filter(f => /\.(js|jsx)$/.test(f))
const tokens = new Set()
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/[A-Za-z0-9:_-]*\[[^\]\s"'`]*dvh[^\]\s"'`]*\]/g)) tokens.add(m[0])
}

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const blockStart = css.indexOf('@supports not (max-height: 1dvh)')
let block = ''
if (blockStart > -1) {
  // the block holds nested declarations, so walk its braces instead of stopping at the first `}`
  let depth = 0, i = css.indexOf('{', blockStart)
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) { block = css.slice(blockStart, i + 1); break }
  }
}

// Tailwind escapes the bracket/paren characters in arbitrary-value class names.
const esc = s => s.replace(/[[\]()%.]/g, c => '\\' + c)
const prop = { h: 'height', 'min-h': 'min-height', 'max-h': 'max-height' }
const squash = s => s.replace(/\s+/g, '')

test('every dvh class in the app has a vh fallback inside @supports', () => {
  assert.ok(blockStart > -1, 'the @supports not (max-height: 1dvh) block exists in src/index.css')
  assert.ok(tokens.size >= 9, 'the scan found the dvh classes (' + tokens.size + ')')
  const missing = []
  for (const token of tokens) {
    const m = /^((?:min-|max-)?h)-\[(.+)\]$/.exec(token)
    assert.ok(m, 'unexpected dvh class shape: ' + token)
    const [, prefix, value] = m
    const selector = 'html .' + esc(token)
    const decl = prop[prefix] + ':' + value.replace(/dvh/g, 'vh')
    if (!block.includes(selector) || !squash(block).includes(squash(decl))) {
      missing.push(token + ' → expected `' + selector + ' { ' + decl + ' }`')
    }
  }
  assert.deepEqual(missing, [], 'dvh classes without a vh fallback:\n' + missing.join('\n'))
})

test('the fallback never leaks into a browser that understands dvh', () => {
  assert.match(block, /^@supports not \(max-height: 1dvh\)/, 'the block is gated on dvh being unsupported')
  assert.ok(!/!important/.test(block), 'no !important: the html prefix wins on specificity alone')
  assert.ok(blockStart > css.indexOf('@tailwind utilities'), 'the block sits after Tailwind utilities in the cascade')
})

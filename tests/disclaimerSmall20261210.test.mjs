// Ahmed, 9 Dec, item 2: «الديسكليمرز تتصغّر».
// Rule from main: a long disclaimer reads at 11px with tight leading in muted grey, still legible in both themes.
// A warning that touches money, safety or appointments keeps its size.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')

const line = () => { const at = src.indexOf('data-testid="assistant-ai-disclaimer"'); return src.slice(at, src.indexOf('</p>', at)) }

test('the AI disclaimer takes the small step', () => {
  const l = line()
  assert.match(l, /text-\[11px\]/, '11px')
  assert.match(l, /leading-\[15px\]/, 'tight leading')
  assert.match(l, /text-slate-500 dark:text-slate-400/, 'muted in both themes')
  assert.ok(!/text-xs\b/.test(l), 'and it is not still the body size')
})

test('the sentence itself is unchanged', () => {
  assert.match(line(), /إجابات المساعد الذكي مولّدة بالذكاء الاصطناعي/)
  assert.match(line(), /مش بديل عن طبيب أو محامي/)
})

test('the screen keeps a test id so the rule can be measured later', () => {
  assert.match(src, /data-testid="assistant-ai-disclaimer"/)
})

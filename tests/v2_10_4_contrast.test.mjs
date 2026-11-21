import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8')

// Measured on the rendered 390px app: these light-theme text colours were 2.4 to 4.4 against their backgrounds (WCAG AA needs 4.5).
test('readable small text no longer uses the low-contrast greys found in the rendered audit', () => {
  const banned = [
    ['src/App.jsx', 'pb-2 text-center text-[11px] text-slate-400"'],
    ['src/components/NotificationHealth.jsx', 'text-[10px] font-normal text-slate-400'],
    ['src/components/NotificationHealth.jsx', 'mt-2 text-center text-[11px] text-slate-400'],
    ['src/components/Transit.jsx', 'className="text-xs text-slate-500 px-2"'],
    ['src/components/Transit.jsx', "'':'text-slate-400 font-semibold'"],
    ['src/components/Transit.jsx', 'mt-4 text-center text-[10px] leading-5 text-slate-400'],
    ['src/components/Family.jsx', 'className="text-xs text-slate-500 px-2"'],
    ['src/components/Schools.jsx', 'mt-4 text-center text-[10px] leading-5 text-slate-400'],
    ['src/components/Worship.jsx', "'bg-cream text-slate-400 dark:bg-night'"],
  ]
  for (const [file, text] of banned) assert.ok(!read(file).includes(text), file + ': ' + text)
})

test('dark theme keeps a lighter grey for the same texts', () => {
  assert.ok(read('src/App.jsx').includes('text-slate-600 dark:text-slate-400" dir="ltr"'))
  assert.ok(read('src/components/Worship.jsx').includes('bg-cream text-slate-600 dark:bg-night dark:text-slate-400'))
})

test('metro route steps animate in sequence and turn the animation off for reduced motion', () => {
  const css = read('src/index.css')
  assert.match(css, /\.rf-route-step\s*\{\s*animation: rf-route-in/)
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.rf-route-step \{ animation: none; opacity: 1; transform: none; \} \}/)
  assert.ok(read('src/components/Transit.jsx').includes('className="rf-route-step flex items-stretch gap-3"'))
})

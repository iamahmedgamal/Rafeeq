// Muse review abfedec0 item 27: a rate/report screen with no sender printed «تم» on a report nothing received.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../src/components/RateReport.jsx', import.meta.url), 'utf8')

test('a report with nowhere to go is not reported as sent', () => {
  assert.match(src, /if \(typeof onSubmitReport !== 'function'\) \{ setState\('failed'\); return \}/)
  assert.doesNotMatch(src, /onSubmitReport\?\.\(/, 'the optional call is what let it answer "sent" with no sender')
  // The check runs before the sending state, so the screen never shows progress for a send that cannot happen.
  assert.ok(src.indexOf("setState('failed'); return") < src.indexOf("setState('sending')"))
})

// Item 35: the Pro sheet had no Escape and no focus trap - the keyboard stayed on the page behind it.
test('the Pro sheet uses the app’s modal contract', () => {
  const pro = fs.readFileSync(new URL('../src/components/ProUpsell.jsx', import.meta.url), 'utf8')
  assert.match(pro, /import \{ useModal \} from '\.\.\/utils\/useModal'/)
  assert.match(pro, /const panel = useModal\(PRO_UPSELL_ENABLED && open && !isPro, \(\) => setOpen\(false\)\)/)
  assert.match(pro, /<div ref=\{panel\} tabIndex=\{-1\}/)
  // The hook runs before the early return, or it would be a conditional hook.
  assert.ok(pro.indexOf('const panel = useModal(') < pro.indexOf('if (!PRO_UPSELL_ENABLED || !open || isPro) return null'))
})

// Item 24: a failed office read had no retry anyone could see - closing and reopening the panel was the only way.
test('a failed office read carries its own retry', () => {
  const src = fs.readFileSync(new URL('../src/components/OfficesDirectory.jsx', import.meta.url), 'utf8')
  assert.match(src, /onClick=\{\(\) => loadSlice\(false\)\}/)
  assert.match(src, /trEn\('جرّب تاني', lang\)/)
})

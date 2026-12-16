// A dead release read printed «المصدر رجّع بيانات غير متوقعة» and left the editor with no next step.
// The releases screen now names the action and where to look when the server answer is not a manifest.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminGrowth.jsx', import.meta.url), 'utf8')
test('the release screen tells the editor what to do when the answer is not a manifest', () => {
  assert.match(src, /manifestState === 'invalid' \? at\('الخادم مش بيرجّع بيانات إصدار\. اضغط تحديث، ولو فضلت راجع لين البناء\.'\)/)
  // The generic message survives only as the fallback inside the helper, never as what the screen prints.
  assert.equal((src.match(/sourceMessage\(manifestState\)/g) || []).length, 1, 'the generic message is the helper fallback only')
  assert.equal((src.match(/manifestMessage/g) || []).length, 3, 'the helper plus both release notices that print it')
})

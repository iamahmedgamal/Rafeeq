import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminAutomation.jsx', import.meta.url), 'utf8')
test('the run-log count prints a number only after the log was read', () => {
  assert.match(src, /\{historyState==='ready'&&<p className="text-xs text-slate-500 dark:text-slate-300" title=/)
  assert.match(src, /at\('محمّل \{n\} تشغيل',\{n:runs\.length\}\)/)
  assert.match(src, /تعذر تحميل دفعة السجل\. اللي اتحمّل قبل كده محفوظ/)
})

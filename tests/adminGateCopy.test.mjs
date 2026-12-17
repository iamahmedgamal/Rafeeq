// The sign-in card printed the button's own words again underneath it, and the tab carried the marketing title, so a
// panel open among ten tabs could not be found. Both are copy, and both are checked here so neither drifts back.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the sign-in card does not repeat the button in the line under it', () => {
  assert.ok(!admin.includes('دخول آمن عن طريق حساب Google'), 'the gate repeats the button words again')
  assert.ok(admin.includes('جوجل بتراجع هويتك، ومفيش كلمة سر بتوصلنا أو بتتخزن عندنا'), 'the line under the button adds no information')
})

test('the dashboard names itself in the browser tab and puts the old title back', () => {
  assert.ok(admin.includes("document.title=at('لوحة رفيق — الإدارة')"), 'the dashboard does not set its own tab title')
  assert.ok(admin.includes('return()=>{document.title=before}'), 'the old title is not restored on the way out')
})

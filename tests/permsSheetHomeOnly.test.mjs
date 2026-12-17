import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's sixth annex, item 62: the first-run permissions sheet opened over whatever screen the app was on. It is
// the home screen's sheet now.
const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the permissions sheet only renders on the home screen', () => {
  assert.match(src, /\{ok&&!themeIntro&&permsIntro&&tab==='home'&&<FirstRunPermissions onClose=\{closePermsIntro\} lang=\{lang\}\/>\}/)
  assert.ok(!/\{ok&&!themeIntro&&permsIntro&&<FirstRunPermissions/.test(src), 'the sheet still renders on any tab')
})

test('reopening permissions from Account goes home first, where the sheet renders', () => {
  assert.ok(src.includes("onOpenPermissions={()=>{setTab('home');ls.set('rfq_last_tab','home');setPermsIntro(true)}}"))
})

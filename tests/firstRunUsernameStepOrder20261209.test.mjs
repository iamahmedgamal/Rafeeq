import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const sheet = fs.readFileSync(new URL('../src/components/FirstRunPermissions.jsx', import.meta.url), 'utf8')

// The first-run sheet and the username modal are both `fixed inset-0` siblings. Equal z-index means
// the later one in the DOM paints on top, and the sheet is later, so a username step opened while the
// sheet is up is invisible. These tests hold the three things that keep it visible.
test('the username step paints above the first-run sheet', () => {
  const modal = app.slice(app.indexOf('{needUname&&<div className="fixed inset-0'))
  const cls = modal.slice(0, 120)
  assert.ok(cls.includes('z-[60]'), 'the username modal must sit above the z-50 sheet')
  assert.ok(!cls.includes('z-50 '), 'it must not share the sheet\'s stacking level')
})

test('the username step is held while the first-run sheet is open, and opens when it closes', () => {
  assert.ok(app.includes('if(permsSheetOpenRef.current)setUnamePending(u)'), 'it waits instead of opening underneath')
  assert.ok(app.includes('permsSheetOpenRef.current=!!(ok&&!themeIntro&&permsIntro&&tab===\'home\')'), 'the ref follows the sheet the app actually renders')
  const flush = app.slice(app.indexOf('const [unamePending,setUnamePending]'))
  assert.ok(flush.includes('setNeedUname(unamePending)'), 'the held step is opened once the sheet is gone')
})

test('back closes the sheet the person can see, not the modal underneath it', () => {
  const back = app.slice(app.indexOf('const handleBack='), app.indexOf('const handleBack=') + 600)
  const sheetAt = back.indexOf('m.permsIntro')
  const unameAt = back.indexOf('m.needUname')
  assert.ok(sheetAt > -1 && unameAt > -1, 'both branches are still in the back handler')
  assert.ok(sheetAt < unameAt, 'the sheet branch must come first, because the sheet is painted on top')
})

test('a sign-in failure inside the sheet is scrolled into view instead of sitting below the fold', () => {
  assert.ok(sheet.includes('acctErrRef'), 'the alert needs a ref')
  assert.ok(sheet.includes("scrollIntoView({ block: 'nearest' })"), 'and must be brought into view when it appears')
  assert.ok(sheet.includes('ref={acctErrRef} role="alert"'), 'the ref must be on the alert itself')
})

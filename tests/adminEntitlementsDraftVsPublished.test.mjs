import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The Free/Pro limits screen showed eleven numbers that read as the settings users are on, with nothing
// saying they were an on-device draft until someone published them. The live-control screen names the same
// distinction in words; this screen now does too, and only once the server version has actually been read.
const source=readFileSync(new URL('../src/admin/AdminLiveSettings.jsx',import.meta.url),'utf8')

test('the limits screen says the numbers are a draft and the server copy is what runs',()=>{
  const line=source.split('\n').find(row=>row.includes('مسودة على الجهاز. اللي شغال للمستخدمين'))
  assert.ok(line,'the line exists')
  assert.match(line,/kind==='entitlements'/,'it belongs to the limits screen only')
  assert.match(line,/version!==null/,'it waits for the server version instead of claiming it before the read settles')
  assert.match(line,/بيتغيّر لما تنشر بس/,'it says publishing is what changes it')
})

test('the live-control screen keeps the loading line unchanged',()=>{
  assert.match(source,/بتحديث نسخة السيرفر… النشر هيتفتح بعد ما النسخة توصل\./,'the shared line is still there')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const users = readFileSync(new URL('../src/admin/AdminUsers.jsx', import.meta.url), 'utf8')
const loop = admin.slice(admin.indexOf('const readUserRecords=async()'), admin.indexOf("useEffect(()=>{if(selectedTab==='users'"))

// The per-person record read runs in chunks of 30: community profile and subscription, by id. It used to wrap the whole
// loop in one try, so the first chunk that failed threw away the chunks that had already answered and left every
// remaining person unread - and paging 709 people in turned 2 chunks into 24. The two cases below are the guarantee
// that replaced it.
test('one failed chunk leaves the rest of the list readable', () => {
  assert.ok(loop.includes('let answered=0,failed=0,lastError=null'), 'the loop counts what answered and what failed')
  const inner = loop.slice(loop.indexOf('for(let i=0;i<need.length;i+=30)'))
  assert.ok(inner.includes('}catch(e){'), 'each chunk has its own catch')
  assert.ok(inner.includes('failed+=1'), 'a failed chunk is counted, not thrown out of the loop')
  assert.ok(!/^\s*\}catch\(e\)\{\s*dataSnapshot\.current=\{\.\.\.dataSnapshot\.current,recordsError/m.test(loop), 'no catch around the whole loop sets recordsError and stops it')
  assert.ok(loop.includes('answered+=1'), 'a chunk that answers is counted before it is written')
})

test('a failed chunk is not a failed read', () => {
  assert.ok(loop.includes('if(failed&&!answered)'), 'the failure state is reserved for a read with no answers at all')
  const failureBranch = loop.slice(loop.indexOf('if(failed&&!answered)'), loop.indexOf('recordBusy.current=false'))
  assert.ok(failureBranch.includes('recordsError:sourceFailure(lastError)'), 'that branch names the last error')
  assert.ok(!/else if\(failed\)\{\s*dataSnapshot\.current=\{\.\.\.dataSnapshot\.current,recordsError:sourceFailure/.test(failureBranch), 'a partial read does not overwrite the screen with a failure')
  // Pro is read from the subscription record, so the Pro filter is only as complete as the rows behind it: one row
  // still unread is a person the filtered list would leave out, so the filter waits until the page is read.
  assert.ok(users.includes("const proFilterUnavailable = seg === 'pro' && unreadRecords > 0"), 'the filter waits while any shown row is unread')
  assert.ok(!users.includes('pro-partial-note'), 'no note claims the filter ran over a partly read page')
})

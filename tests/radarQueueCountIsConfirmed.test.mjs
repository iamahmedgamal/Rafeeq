// «دخل N منهم طابور المراجعة» is a number an admin decides on. It came from a counter that went up on a
// write that only reached this device's queue, so a lost write still printed a staged row. The counter now
// moves only after the server's own copy of the document exists, and anything else is reported as not
// confirmed instead of being counted as staged.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/AdminRadar.jsx', import.meta.url), 'utf8')

test('a queued row is confirmed on the server before it is counted', () => {
  assert.match(src, /const created = await addDoc\(collection\(db, 'radarQueue'\)/)
  assert.match(src, /const savedRow = await getDocFromServer\(doc\(db, 'radarQueue', created\.id\)\)/)
  assert.match(src, /if \(!savedRow\.exists\(\)\) \{ unconfirmed\+\+; continue \}/)
  // the counter must sit after the confirmation, never before it
  const confirm = src.indexOf('savedRow.exists()')
  const bump = src.indexOf('added++', confirm)
  assert.ok(confirm > -1 && bump > confirm, 'the counter moves only after the read back')
})

test('the screen says how many did not land, and never calls that run «already there»', () => {
  assert.match(src, /staged\.unconfirmed && !staged\.added/)
  assert.match(src, /ما اتأكدوش على السيرفر/)
})

// Main, 10 Dec (item 14): the unverified sheet showed the office number twice, a plain chip and a labelled
// «اتصل بالمكتب» button. One phone affordance per sheet: the verified pin keeps the chip, the unverified one gets
// the button, and the button carries the digits so the number stays readable.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src=fs.readFileSync(new URL('../src/components/Places.jsx',import.meta.url),'utf8')

test('the plain number chip is drawn for a verified pin only', () => {
  const at=src.indexOf('dir="ltr"><Phone size={14}/>{sheet.phone}</a>}')
  assert.ok(at>0,'the chip is still there')
  const before=src.slice(Math.max(0,at-400),at)
  assert.match(before,/telHref\(sheet\.phone\)&&placePinVerified\(sheet\)&&<a /,'the chip is gated on placePinVerified')
})

test('the unverified sheet still has one call button, and it shows the number', () => {
  const at=src.indexOf('data-testid="place-call-office"')
  assert.ok(at>0,'the call button is still there')
  const tag=src.slice(at,src.indexOf('</a>',at))
  assert.match(tag,/href=\{telHref\(sheet\.phone\)\}/,'it dials the office')
  assert.match(tag,/اتصل بالمكتب/,'it says what it does')
  assert.match(tag,/dir="ltr"[^>]*>\{sheet\.phone\}<\/span>/,'the digits are inside the button, not lost with the chip')
})

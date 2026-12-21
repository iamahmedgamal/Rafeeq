import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { isCodeLike } from '../scripts/generate-app-products.mjs'

// 21 December 2026: a code showed up as a product name under the Arabic one («3316993OH», and a row whose name was
// the barcode itself), because the generator copied the row's name field as it found it and used the name as the
// English fallback. The native app reached the same rule (ProductLogic.isCodeLike); these examples pin both directions
// so the two sides cannot drift.
test('a code is a code and a name is a name', () => {
  for (const code of ['3316993OH', '6221033000711', '6111246722176', '6000231', 'ss2322440@gmail.com']) {
    assert.equal(isCodeLike(code), true, `${code} is a code`)
  }
  for (const name of ['V8', '7up', 'u5', 'B12', '750ml', 'Chipsy Forno', 'Bonjorno', '6000231 500g', '', null, undefined]) {
    assert.equal(isCodeLike(name), false, `${JSON.stringify(name)} is a name or nothing, never a code`)
  }
})

test('the shipped catalogue carries no code in the name field', () => {
  const products = JSON.parse(fs.readFileSync(new URL('../public/data/products.json', import.meta.url), 'utf8'))
  const offenders = products.items.filter(item => isCodeLike(item.name) || isCodeLike(item.nameEn)).map(item => item.gtin)
  assert.deepEqual(offenders, [], 'products whose name is a code: ' + offenders.join(', '))
})

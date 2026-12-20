import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// «ده مش معناه إنه مش مقاطعة.» sat under a product with no verdict. A sentence that undoes the verdict next to it
// leaves the person knowing nothing, which is the one thing the owner ruled out. Two states, two sentences, and the
// product stays visible in both (Ahmed, 20 Dec 2026).

const read = rel => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
// Comments may quote the sentence that was removed - explaining why it went is worth keeping. The check is on the copy
// that renders.
const readCode = rel => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
const sheet = read('src/components/ProductSheet.jsx')
const directory = read('src/components/ProductsDirectory.jsx')

test('the sentence that cancelled the verdict is gone from the source', () => {
  const files = ['src/components/ProductSheet.jsx', 'src/components/ProductsDirectory.jsx', 'src/utils/productsSearchAssistantI18n.js']
  for (const file of files) {
    const src = readCode(file)
    assert.ok(!src.includes('ده مش معناه إنه مش مقاطعة'), `${file} still carries the old sentence`)
    assert.ok(!src.includes('This does not mean it is not boycotted'), `${file} still carries its English`)
  }
})

test('a known brand outside the reference says so, in the sheet and in the list', () => {
  for (const [name, src] of [['ProductSheet', sheet], ['ProductsDirectory', directory]]) {
    assert.match(src, /العلامة دي مش في مرجع المقاطعة اللي بنتبعه\./, `${name}: the brand sentence`)
    assert.match(src, /This brand is not in the boycott reference we follow\./, `${name}: its English`)
  }
})

test('a product with no verified brand says that instead, and not the same thing', () => {
  for (const [name, src] of [['ProductSheet', sheet], ['ProductsDirectory', directory]]) {
    assert.match(src, /معندناش براند متحقق للمنتج ده، فمقدرناش نقيّمه\./, `${name}: the no-brand sentence`)
    assert.match(src, /We have no verified brand for this product, so we could not assess it\./, `${name}: its English`)
  }
})

test('the sheet picks the sentence from the brand, not from a single shared string', () => {
  assert.match(sheet, /row\.brand\s*\n?\s*\? tr\('العلامة دي مش في مرجع المقاطعة اللي بنتبعه\.'/)
  // The list keeps the two cases apart as well, and the row is never hidden: no early return, no filter on brand.
  assert.match(directory, /!scanView&&row\.brand&&classification==='unknown'/)
  assert.match(directory, /!scanView&&!row\.brand&&<p/)
})

test('«غير مؤكد» does not come back as the product verdict wording', () => {
  for (const [name, src] of [['ProductSheet', sheet], ['ProductsDirectory', directory]]) {
    assert.ok(!src.includes('غير مؤكد'), `${name} labels the verdict «غير مؤكد» again`)
    assert.ok(!src.includes('غير متحققة'), `${name} labels the brand «غير متحققة» again`)
  }
})

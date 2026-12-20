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
const dictionary = read('src/utils/productsSearchAssistantI18n.js')

test('the sentence that cancelled the verdict is gone from the source', () => {
  const files = ['src/components/ProductSheet.jsx', 'src/components/ProductsDirectory.jsx', 'src/utils/productsSearchAssistantI18n.js']
  for (const file of files) {
    const src = readCode(file)
    assert.ok(!src.includes('ده مش معناه إنه مش مقاطعة'), `${file} still carries the old sentence`)
    assert.ok(!src.includes('This does not mean it is not boycotted'), `${file} still carries its English`)
  }
})

// Re-pinned 2026-12-20 (owner ruling): a brand outside the reference shows no verdict badge and no sentence at all, in
// the sheet and in the list. Any line about the reference puts a verdict back where there is none, so this now asserts
// the sentence is gone from both, and from the shared dictionary that fed it.
test('a known brand outside the reference says nothing, in the sheet and in the list', () => {
  for (const [name, src] of [['ProductSheet', readCode('src/components/ProductSheet.jsx')], ['ProductsDirectory', readCode('src/components/ProductsDirectory.jsx')]]) {
    assert.ok(!src.includes('العلامة دي مش في مرجع المقاطعة اللي بنتبعه.'), `${name}: the brand sentence is back`)
    assert.ok(!src.includes('This brand is not in the boycott reference we follow.'), `${name}: its English is back`)
  }
  assert.ok(!dictionary.includes('العلامة دي مش في مرجع المقاطعة اللي بنتبعه.'), 'the dictionary carries the sentence again')
})

test('a product with no verified brand says that instead, and not the same thing', () => {
  for (const [name, src] of [['ProductSheet', sheet], ['ProductsDirectory', directory]]) {
    assert.match(src, /معندناش براند متحقق للمنتج ده، فمقدرناش نقيّمه\./, `${name}: the no-brand sentence`)
    assert.match(src, /We have no verified brand for this product, so we could not assess it\./, `${name}: its English`)
  }
})

test('the sheet picks the sentence from the brand, not from a single shared string', () => {
  // The brand case prints nothing now; the no-brand case still prints its own sentence, so the two stay apart.
  assert.match(sheet, /!brandRuled && !row\.brand && <p/)
  // The list keeps the no-brand case and says nothing for the brand case, and the row is never hidden: no early return,
  // no filter on brand.
  assert.ok(!readCode('src/components/ProductsDirectory.jsx').includes('العلامة دي مش في مرجع المقاطعة اللي بنتبعه.'))
  assert.match(directory, /!scanView&&!row\.brand&&<p/)
})

test('«غير مؤكد» does not come back as the product verdict wording', () => {
  for (const [name, src] of [['ProductSheet', sheet], ['ProductsDirectory', directory]]) {
    assert.ok(!src.includes('غير مؤكد'), `${name} labels the verdict «غير مؤكد» again`)
    assert.ok(!src.includes('غير متحققة'), `${name} labels the brand «غير متحققة» again`)
  }
})

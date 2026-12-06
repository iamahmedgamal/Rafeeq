import test from 'node:test'
import assert from 'node:assert/strict'
import { productSearchText } from '../src/utils/products.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'

const resolve = (text) => canonicalBrandKey(productSearchText(text))

test('«البركة» is Al Baraka Bank, not Baraka water: the strip cannot hand a bank name to a water brand', () => {
  const bank = resolve('البركة')
  const water = resolve('بركة')
  assert.equal(bank, 'albarakabankegypt')
  assert.equal(water, 'barakawater')
  assert.notEqual(bank, water)
})

test('«ألعاب» is the word for toys, not a brand: it resolves to neither toy row', () => {
  const hit = resolve('ألعاب')
  assert.notEqual(hit, 'tomy')
  assert.notEqual(hit, 'hape')
})

test('a leading «ال» still strips where nothing else claims the bare form: «الكادبوري» finds Cadbury', () => {
  assert.equal(resolve('الكادبوري'), 'cadburydairymilk')
  assert.equal(resolve('كادبوري'), 'cadburydairymilk')
})

test('the strip still works inside a longer product name: «شوكولاتة الجلاكسي» keeps «جلاكسي», not «الجلاكسي»', () => {
  assert.equal(productSearchText('شوكولاتة الجلاكسي'), 'شوكولاته جلاكسي')
  assert.equal(productSearchText('بسكويت الشيبسي'), 'بسكويت شيبسي')
})

test('the strip never fires mid-word: «بالجلاكسي» keeps its letters', () => {
  // «ال» only comes off at a word start. Inside a word the letters belong to the word, and stripping
  // them there would turn one string into a different brand's name.
  assert.equal(productSearchText('شوكولاتة بالجلاكسي'), 'شوكولاته بالجلاكسي')
  assert.ok(productSearchText('بالجلاكسي').includes('بالجلاكسي'))
})

test('the strip does not fire when what remains is too short to be a name', () => {
  // «اليد» minus «ال» is two letters, which is not a name anyone types. A two-letter stub would
  // match half the table, so the guard keeps the article and the row stays reachable by its own word.
  assert.equal(productSearchText('اليد'), 'اليد')
})

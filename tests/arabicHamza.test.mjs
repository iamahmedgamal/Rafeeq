import test from 'node:test'
import assert from 'node:assert/strict'
import { fixHamza, HAMZA_DICTIONARY } from '../src/utils/arabicHamza.js'

// 10 Dec 2026 (Ahmed): the display layer repairs the hamza that the directory data dropped, and it does it from a
// reviewed dictionary. A rule over «الا» would rewrite the large family of words that are already correct, so the
// dictionary is the only source and an unknown word must come out untouched.
test('a reviewed word takes its hamza back', () => {
  assert.equal(fixHamza('الادارة'), 'الإدارة')
  assert.equal(fixHamza('الانشطة'), 'الأنشطة')
  assert.equal(fixHamza('الاسكندرية'), 'الإسكندرية')
})

test('words that are already correct are never rewritten', () => {
  for (const word of ['الاجتماعي', 'الاستلام', 'الاتحاد', 'الاختبار', 'الاعتماد', 'الاستثمار', 'الابتدائي', 'الاشتراك']) {
    assert.equal(fixHamza(word), word, word + ' must stay as it is')
    assert.equal(HAMZA_DICTIONARY[word], undefined, word + ' must not be in the dictionary')
  }
})

test('a prefix survives the fix, and a word glued to punctuation keeps the punctuation', () => {
  assert.equal(fixHamza('والادارة'), 'والإدارة')
  assert.equal(fixHamza('بالانشطة'), 'بالأنشطة')
  assert.equal(fixHamza('الادارة،'), 'الإدارة،')
  assert.equal(fixHamza('الادارة.'), 'الإدارة.')
})

test('an unknown word comes out exactly as it went in', () => {
  const text = 'كلمة مش في القاموس'
  assert.equal(fixHamza(text), text)
  assert.equal(fixHamza(''), '')
  assert.equal(fixHamza(null), null)
})

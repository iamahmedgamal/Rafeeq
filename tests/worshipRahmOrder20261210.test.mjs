// البخاري 6369: «اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن…» — الترتيب في البخاري
// «الْجُبْنِ وَالْبُخْلِ». النص كان مقلوباً؛ اتصلح من غير أي تغيير تاني.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/data/worship.js', import.meta.url), 'utf8')
const row = src.split('\n').find(line => line.includes("id: 'r_hamm'")) || ''

test('r_hamm follows al-Bukhari 6369 word order', () => {
  assert.ok(row, 'the row is still there')
  assert.match(row, /وَالْجُبْنِ وَالْبُخْلِ/, 'the order is البخاري’s')
  assert.ok(!/وَالْبُخْلِ وَالْجُبْنِ/.test(row), 'the reversed order is gone')
})

test('nothing else in the row moved', () => {
  assert.match(row, /id: 'r_hamm'/)
  assert.match(row, /ref: 'تفريج الهم — رواه البخاري'/)
  assert.match(row, /count: 1/)
  assert.match(row, /الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ،/)
  assert.match(row, /وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ\./)
})

import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'
const src=fs.readFileSync(new URL('../src/components/ui/StateViews.jsx',import.meta.url),'utf8')
test('state cards share one radius family and Egyptian defaults',()=>{
  assert.equal(/rounded-3xl/.test(src),false)
  assert.match(src,/مفيش نت دلوقتي/)
  assert.equal(/أنت تعمل الآن|جاري التحميل\.\.\./.test(src),false)
})

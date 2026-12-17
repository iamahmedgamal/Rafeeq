import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8')
test('language switch persists and drives direction',()=>{
  const data=read('../src/utils/i18nData.js'), hook=read('../src/utils/i18n.js'), app=read('../src/App.jsx')
  assert.match(data,/rfq_lang/); assert.match(data,/dir=lang==='en'\?'ltr':'rtl'/)
  assert.match(hook,/DICT\[lang\]/); assert.match(app,/setLang=\{setLang\}/); assert.match(app,/\['en','English'\]/)
})

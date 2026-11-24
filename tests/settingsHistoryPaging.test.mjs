import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminLiveSettings.jsx',import.meta.url),'utf8'),reader=fs.readFileSync(new URL('../src/admin/settingsVersionPages.js',import.meta.url),'utf8')
test('live and entitlement version history continues independently of current draft',()=>{
 assert.ok(reader.includes("orderBy('publishedAt','desc'),orderBy(documentId(),'desc')"))
 assert.ok(reader.includes('limit(SETTINGS_VERSION_PAGE+1)'))
 assert.ok(reader.includes('startAfter(after)'))
 assert.ok(source.includes('readSettingsVersionPage(kind,append?historyCursor:null)'))
 assert.ok(source.includes('if(request!==epoch.current)return'))
 assert.ok(source.includes('النتائج السابقة والمؤشر محفوظين'))
 assert.ok(source.includes('تحميل 15 إصدار إضافي'))
})
test('card and profile studios page history without replacing draft and ignore superseded reads',()=>{
 for(const file of ['AdminCardsStudio.jsx','AdminProfileAssets.jsx']){
  const source=fs.readFileSync(new URL('../src/admin/'+file,import.meta.url),'utf8')
  assert.ok(source.includes('append?historyCursor:null'))
  assert.ok(source.includes('if(epoch!==historyEpoch.current)return'))
  assert.ok(source.includes('historyEpoch.current++'))
  assert.ok(source.includes('النتائج السابقة والمؤشر محفوظين'))
  assert.ok(source.includes('تحميل 15 إصدار إضافي'))
 }
})

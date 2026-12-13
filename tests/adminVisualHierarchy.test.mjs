import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../src/admin/'+name,import.meta.url),'utf8')
test('user directory keeps auth, quota and partial result boundaries visible beside expandable detail',()=>{
 const auth=read('AuthDirectory.jsx'),search=read('DirectorySearch.jsx')
 for(const text of ['للمالك فقط','تأكيد Google حديث','100 حساب','كل قراءة تستهلك','مفيش تحميل تلقائي'])assert.ok(auth.includes(text),text)
 for(const text of ['DIRECTORY_SCAN_BLOCK','DIRECTORY_SCAN_PAGE','مش حسابات Auth','النتائج جزئية','حصة Firebase','مفيش متابعة تلقائية'])assert.ok(search.includes(text),text)
 assert.ok(auth.includes('<details'));assert.ok(search.includes('<details'))
 assert.ok(auth.includes('رابط الاستكمال صالح 10 دقايق'))
 assert.ok(search.includes('الإضافات أو التغييرات أثناء المسح'))
})
test('long dashboard section names wrap without changing navigation or hiding full labels',()=>{
 const nav=read('AdminNavigation.jsx')
 assert.ok(nav.includes('whitespace-normal break-words text-start leading-5'))
 assert.ok(nav.includes('aria-label={l}'));assert.ok(nav.includes('aria-current='));assert.match(nav,/onClick=\{\(\)\s*=>\s*go\(k\)\}/)
})
test('content editor preserves compatibility and source boundaries when detailed intro is collapsed',()=>{
 const content=read('AdminAppContent.jsx')
 assert.ok(content.includes('الإضافات تحتاج نسخة تطبيق تدعمها.'))
 assert.ok(content.includes('المحتوى المتاح وحدود التعديل'))
 assert.ok(content.includes('مش كل بيانات التطبيق.'))
})

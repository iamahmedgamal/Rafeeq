import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
import{privacyIdentity,privacySections,deletionAttemptMessage,DELETION_EMAIL}from'../src/privacyCopy.js'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('approved short policy has identical prose in app source and standalone page without personal name or review notes',()=>{const html=read('public/privacy.html');assert.ok(html.includes(privacyIdentity));for(const section of privacySections){assert.ok(html.includes(section.title));for(const p of section.paragraphs)assert.ok(html.replace(/<[^>]*>/g,'').includes(p))}for(const p of ['Ahmed Gamal','أحمد جمال','غير منشورة','الموافقة هنا'])assert.ok(!html.includes(p));assert.ok(read('src/App.jsx').includes('privacySections.map'));assert.ok(deletionAttemptMessage.startsWith('انتهت محاولة الحذف.'));assert.ok(!read('src/App.jsx').includes('تم حذف حسابك وكل بياناتك نهائياً'))})
test('standalone policy and deletion pages share bundled Alexandria and app identity, provider/deletion caveats preserved',()=>{for(const page of ['privacy.html','delete-account.html'])assert.ok(read('public/'+page).includes('/privacy-style.css'));const css=read('public/privacy-style.css');assert.ok(css.includes('font-family:Alexandria'));assert.equal((css.match(/unicode-range:/g)||[]).length,4);assert.equal((css.match(/data:font\/woff2;base64,/g)||[]).length,4);const policy=JSON.stringify(privacySections);for(const x of['AlAdhan','Open-Meteo','Nominatim','Google Gemini','قياس استخدام المساعد','لو استمرت مع أعضاء آخرين','بيانات الأسرة والأدوية والخزنة مستثناة'])assert.ok(policy.includes(x))})

test('the deletion address is one exported constant and every deletion paragraph is built from it',()=>{
  const src=read('src/privacyCopy.js')
  assert.match(src,/export const DELETION_EMAIL='rafeeqapp\.eg@gmail\.com'/)
  // the raw address appears once, in the constant, never loose inside a paragraph
  assert.equal((src.match(/rafeeqapp\.eg@gmail\.com/g)||[]).length,1)
  assert.equal(DELETION_EMAIL,'rafeeqapp.eg@gmail.com')
  let seen=0
  for(const section of privacySections)for(const paragraph of section.paragraphs){
    if(!paragraph.includes('اطلب الحذف'))continue
    seen++
    assert.ok(paragraph.includes(DELETION_EMAIL),'deletion paragraph carries the constant value')
  }
  assert.ok(seen>=1)
})

// No network, no Firebase reads: render the exact bundled references, not fresh verification.
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { serviceVisible } from '../src/utils/playContent.js'
import { hostOf, serviceOfficialLinks } from '../src/utils/officialLinks.js'
const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const sourceRows = (rows) => rows.map(row=>{
  const links=serviceOfficialLinks(row)
  const urls=[...new Set([row.sourceUrl,row.link,...(Array.isArray(row.extraSources)?row.extraSources:[])].filter(u=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password}catch{return false}}))]
  return {id:row.id,name:row.name,urls,hasPublicReference:!!(links.authority||links.portal)}
})
function render(play){
  const rows=sourceRows(BUILTIN.filter(row=>serviceVisible(row,!play)))
  const article=rows.map(row=>`<article><h2>${esc(row.name)}</h2>${row.urls.length?`<ul>${row.urls.map(u=>`<li><a href="${esc(u)}" rel="noopener noreferrer" target="_blank"><bdi dir="ltr">${esc(hostOf(u))}</bdi> — فتح المرجع</a></li>`).join('')}</ul>`:'<p>لا يوجد رابط مباشر في البيانات المدمجة؛ راجع الجهة المختصة.</p>'}</article>`).join('\n')
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مصادر المعلومات الحكومية | رفيق</title><link rel="stylesheet" href="/privacy-style.css"><style>article{border-top:1px solid #dce6e3;padding:1rem 0;overflow-wrap:anywhere}li{margin:.5rem 0}h2{font-size:1rem}</style></head><body><main><nav><a href="/">رفيق</a><a href="/${play?'privacy-play':'privacy'}.html">الخصوصية</a></nav><h1>مصادر المعلومات الحكومية</h1><p class="identity">رفيق تطبيق مستقل وغير حكومي، ولا يمثل أي جهة حكومية ولا ينفذ المعاملات نيابة عن المستخدم. المعلومات استرشادية.</p><p>هذه قائمة مراجع البيانات المدمجة في نسخة ${play?'Google Play':'الموقع الكاملة'}، وليست إثباتًا لصلاحية الروابط أو حداثة الرسوم. قد تتغير الروابط والمعلومات. راجع الجهة الرسمية قبل أي إجراء. السجلات المضافة عن بعد قد تحتوي مراجع أخرى تظهر داخل التطبيق.</p><p>بوابات مرجعية: <a href="https://digital.gov.eg/">مصر الرقمية</a> · <a href="https://psm.gov.eg/">دليل الخدمات العامة</a> · <a href="https://moi.gov.eg/">وزارة الداخلية</a></p>${article}</main></body></html>`
}
for(const play of [false,true])fs.writeFileSync(`public/official-sources${play?'-play':''}.html`,render(play))

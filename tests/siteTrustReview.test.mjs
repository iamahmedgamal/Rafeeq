import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { verifiedGuideFees } from '../src/site/settings.js'

test('static guides require independent dated HTTPS fee evidence, not a service-wide date', () => {
  const fee={label:'Synthetic fee',price:50,verified:true,sourceUrl:'https://example.test/fee',sourceDate:'2026-11-22'}
  assert.deepEqual(verifiedGuideFees({fees:[fee]}),[fee])
  for(const patch of [{verified:false},{verified:undefined},{sourceUrl:'http://example.test'},{sourceUrl:'javascript:alert(1)'},{sourceDate:'2026-02-30'},{sourceDate:''},{price:Infinity},{price:-1},{price:''}])assert.deepEqual(verifiedGuideFees({checkedAt:'2026-11-22',fees:[{...fee,...patch}]}),[])
  assert.deepEqual(verifiedGuideFees(null),[])
})

test('all generated service guides withhold legacy fees and separate reference dates from field verification', () => {
  for(const service of BUILTIN.filter(s=>s?.id&&s.name)){
    const html=fs.readFileSync(new URL(`../public/services/${service.id}/index.html`,import.meta.url),'utf8')
    assert.ok(html.includes('مرجع أولي، مش تأكيد حالي'),service.id)
    assert.ok(!html.includes('آخر مراجعة:'),service.id)
    if(!verifiedGuideFees(service).length)assert.ok(html.includes('غير مؤكدة في هذه الصفحة'),service.id)
    for(const fee of service.fees||[])if(!verifiedGuideFees(service).includes(fee))assert.ok(!html.includes(`<li>${fee.label}: ${fee.price}</li>`),service.id)
    const ld=html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1]
    assert.ok(ld,service.id);assert.equal(JSON.parse(ld)['@type'],'WebPage')
  }
})

test('static privacy and deletion pages describe existing administrative record exceptions', () => {
  for(const file of ['privacy.html','delete-account.html']){
    const html=fs.readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
    assert.ok(html.includes('سجلات التدقيق وقياس استخدام المساعد'),file)
    assert.ok(html.includes('قد يكون الحذف جزئيًا أو يحتاج متابعة'),file)
  }
  const deletion=fs.readFileSync(new URL('../public/delete-account.html',import.meta.url),'utf8')
  assert.ok(!deletion.includes('جميع بياناتك السحابية'))
  const privacy=fs.readFileSync(new URL('../public/privacy.html',import.meta.url),'utf8')
  assert.ok(privacy.includes('معرف مجهول لإحصاءات زيارة الموقع'))
})

test('public help and transit copy do not promise universal encryption, fastest routing or current fares', () => {
  const help=fs.readFileSync(new URL('../public/help/index.html',import.meta.url),'utf8')
  assert.ok(help.includes('التشفير مرتبط بتفعيل قفل الخزنة'))
  const transit=fs.readFileSync(new URL('../public/transit/index.html',import.meta.url),'utf8')
  assert.ok(!transit.includes('أسرع مسار'))
  assert.ok(transit.includes('مش كلها متحققة أو لحظية'))
})

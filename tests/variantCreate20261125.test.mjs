import test from 'node:test'
import assert from 'node:assert/strict'
import {validateAppContentPublication,mergeVariantOverrides,normalizeAppContent,removeContentItem} from '../src/utils/appContent.js'
import {validateEditableAppContent} from '../server/_appContentPublication.js'
import {VARIANTS} from '../src/data/variants.js'
const row=(patch={})=>({kind:'variantCreate',serviceId:'id-card',variantId:'custom-test-one',patch:{name:'حالة اختبار',docs:['ورقة اختبار'],steps:['خطوة اختبار'],note:'بيانات اصطناعية لا تستخدم في طلب حقيقي',...patch},sourceUrl:'https://example.test/source',sourceDate:'2026-11-25'})
const doc=items=>({schemaVersion:1,items})
test('new variant is scoped to existing service and reserved noncolliding identity with complete sourced content',()=>{
 assert.ok(validateEditableAppContent(doc([row()])))
 for(const change of [{serviceId:'missing'},{variantId:'renew'},{variantId:'__proto__'},{variantId:'custom-Upper'},{sourceDate:'2099-01-01'},{sourceUrl:'https://user:pass@example.test'},{patch:{...row().patch,fees:[]}},{patch:{name:'Missing required fields'}}])assert.equal(validateEditableAppContent(doc([{...row(),...change}])),null)
 assert.equal(validateAppContentPublication(doc([row(),row()])),null)
})
test('new variant reader preserves base identities and never inherits fees or claims online success',()=>{
 const before=JSON.stringify(VARIANTS),out=mergeVariantOverrides(VARIANTS,[row()])
 assert.equal(JSON.stringify(VARIANTS),before)
 assert.deepEqual(out['id-card'].slice(0,-1),VARIANTS['id-card'])
 const v=out['id-card'].at(-1);assert.equal(v.id,'custom-test-one');assert.equal(v.fees[0].state,'unconfirmed');assert.equal(v.fees[0].price,'غير مؤكد');assert.ok(v.online.includes('غير مؤكدة'));assert.ok(v.documentKeys[0].startsWith('custom-'));assert.equal(v.contentSource.url,row().sourceUrl)
 assert.deepEqual(mergeVariantOverrides(out,[row()]),out)
 assert.equal(mergeVariantOverrides(VARIANTS,[{...row(),serviceId:'missing'}]),VARIANTS)
})
test('edited document text does not inherit old checklist ticks and removal restores exact builtin fallback',()=>{
 const a=mergeVariantOverrides(VARIANTS,[row()]),b=mergeVariantOverrides(VARIANTS,[row({docs:['ورقة مختلفة']})])
 assert.notEqual(a['id-card'].at(-1).documentKeys[0],b['id-card'].at(-1).documentKeys[0])
 assert.equal(mergeVariantOverrides(VARIANTS,[]),VARIANTS)
 assert.deepEqual(normalizeAppContent({schemaVersion:1,items:[{...row(),kind:'unknownFuture'}]}),doc([]))
})
test('removed custom trip cannot silently become parent fees or a complete document checklist',async()=>{const fs=await import('node:fs');const app=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');const papers=fs.readFileSync(new URL('../src/utils/tripPapers.js',import.meta.url),'utf8');assert.ok(papers.includes("startsWith('custom-')"),'الحالة المشالة بتتعلّم من مكان واحد');assert.match(papers,/removedVariant:\s*true/);assert.ok(app.includes('لا يعني ذلك اكتمال الأوراق'));assert.ok(app.includes('missingTripDocs(rows,docHave)'),'الشاشة بتقرا من نفس القاعدة')})

test('first custom variant may be added to builtin service without preexisting cases',()=>{const item={...row(),serviceId:'tax-card'};assert.ok(validateEditableAppContent(doc([item])));assert.equal(VARIANTS['tax-card'],undefined);const out=mergeVariantOverrides(VARIANTS,[item]);assert.equal(out['tax-card'][0].id,item.variantId);assert.equal(out['tax-card'][0].fees[0].state,'unconfirmed');assert.equal(VARIANTS['tax-card'],undefined)})

test('custom case logistics require paired creation and cascade removal preserves unrelated rows',()=>{
 const creation={...row(),serviceId:'tax-card'},logistics={kind:'variantLogistics',serviceId:creation.serviceId,variantId:creation.variantId,patch:{online:'إجراء اصطناعي',duration:'غير مؤكدة',fees:[{label:'غير معلوم',price:'غير مؤكد',state:'unconfirmed'}]},sourceUrl:'https://example.test/logistics',sourceDate:'2026-11-25'}
 assert.equal(validateEditableAppContent(doc([logistics])),null);assert.ok(validateEditableAppContent(doc([creation,logistics])))
 const out=mergeVariantOverrides(VARIANTS,[creation,logistics]);assert.equal(out['tax-card'][0].online,logistics.patch.online);assert.equal(out['tax-card'][0].contentSource.url,creation.sourceUrl);assert.equal(out['tax-card'][0].logisticsSource.url,logistics.sourceUrl)
 assert.deepEqual(removeContentItem([creation,logistics],creation),[]);assert.deepEqual(removeContentItem([creation,logistics],logistics),[creation]);assert.equal(validateEditableAppContent(doc([{...logistics,sourceDate:'2099-01-01'},creation])),null)
})

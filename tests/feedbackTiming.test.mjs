import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {feedbackDue,feedbackIntervalDays} from '../src/utils/feedbackTiming.js'
test('feedback timing keeps3day default and follows explicit interval without permanent suppression',()=>{
 for(const n of [undefined,NaN,Infinity,'bad',0,-1])assert.equal(feedbackIntervalDays(n),3)
 const base={last:1000,visits:2,now:1000+3*86400000};assert.equal(feedbackDue(base),true);assert.equal(feedbackDue({...base,enabled:false}),false);assert.equal(feedbackDue({...base,interval:7}),false);assert.equal(feedbackDue({...base,visits:1}),false)
 const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');assert.doesNotMatch(app,/rfq_fb_never/);assert.match(app,/setRateOpen\(false\);setSupportChoiceOpen\(true\)/)
})
test('support choices retain exact existing destinations and no reward or payment-success claim',()=>{
 const source=readFileSync(new URL('../src/components/SupportChoiceDialog.jsx',import.meta.url),'utf8');// destinations come from the two-link settings/supportLinks projection through the shared resolver
 assert.match(source,/settings','supportLinks/);assert.doesNotMatch(source,/settings','pricing/);assert.match(source,/href=\{instapayUrlFor\(links\)\}/);assert.match(source,/href=\{paypalUrlFor\(links\)\}/);assert.match(source,/useModal\(open&&!externalModalRef,onClose\)/);assert.match(source,/فتح الرابط مش معناه إن الدفع تم/);assert.match(source,/من غير اشتراك رفيق Pro أو نقاط أو شارة أو مزايا/)
})

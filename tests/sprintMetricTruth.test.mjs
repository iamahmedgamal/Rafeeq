import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {serviceReviewStatus} from '../src/admin/serviceReviewStatus.js'
import {countSince,DAY} from '../src/admin/analytics.js'
const text=path=>fs.readFileSync(new URL('../src/'+path,import.meta.url),'utf8')
test('B4 promo code and redemption failure are not confirmed zero, export needs verified sample',()=>{
 const s=text('AdminPromos.jsx')
 assert.ok(!s.includes('await getDocs('))
 for(const key of ['codesLoad','redemptionsLoad'])assert.ok(s.includes(key+"==='ready'"))
 assert.ok(s.includes("disabled={codesLoad!=='ready'||!filteredCodes.length||updatingCode||promoBusy||!!flagReview||!!promoReview}"))
 assert.ok(s.includes('revision!==loadRevision.current'))
 assert.ok(s.includes('البحث والتصدير في المحمّل فقط'));assert.ok(s.includes('السجل المحمّل مش عدد كل التفعيلات'))
})
test('B4 audience refresh invalidates retained samples and token acceptance is not delivery or unique devices',()=>{
 const s=text('AdminAudience.jsx')
 assert.ok(s.includes('setTickets([]);setTokens({});loadHistory(false);loadAudience(audienceScopeRef.current,false)'));assert.ok(s.includes("mode!=='all'&&audienceError"));assert.ok(s.includes('if(audienceBusy)'))
 assert.ok(s.includes('revision!==loadRevision.current'))
 assert.ok(s.includes('مش تأكيد وصول أو عدد أجهزة فريدة'))
 assert.ok(!s.includes('Push مفعّل'))
 assert.ok(s.includes('days(u.lastSeen,metricNow)'))
})
test('B4 old generic verification dates do not mark fees as freshly reviewed',()=>{
 const r=serviceReviewStatus({verifiedAt:'2026-11-23',checkedAt:'2026-11-23',checkedFields:['docs'],sourceUrl:'https://example.test'},Date.parse('2026-11-23T10:00:00+02:00'))
 assert.equal(r.state,'partial');assert.ok(!r.checkedFields.includes('fees'))
 const s=text('AdminPrices.jsx');assert.ok(!s.includes('getServiceGovernance'))
 assert.ok(s.includes("review.checkedFields.includes('fees')"));assert.ok(s.includes('الرسوم غير مؤكدة'))
})
test('B4 landing visits exclude invalid and future timestamps instead of counting all matching event names',()=>{
 const now=Date.parse('2026-11-23T10:00:00+02:00'),rows=[{ts:new Date(now)},{ts:new Date(now+1000)},{ts:'bad'},{ts:new Date(now-91*DAY)}]
 assert.equal(countSince(rows,r=>r.ts,90*DAY,now),1)
 // The anchor that pointed at the overview's download-click row went with the row on 12 Dec 2026 (honest empty
 // states). countSince itself is still the guard this test is about, and its behaviour above is unchanged.
})
test('B4 referral refresh and profile-source failure cannot expose retained profile counters as current',()=>{
 const s=text('admin/AdminGrowth.jsx')
 assert.ok(s.includes('referralMetrics(d.profilesLoaded?d.cProfs:[], ledger)'))
 assert.ok(s.includes("if(!append){setLedger(null);ledgerCursor.current=null;setLedgerMore(false)}setLedgerState('loading')"))
})

test('B4 Auth metric response rejects malformed counts rather than plausible NaN/negative metrics',async()=>{
 const {validAuthMetricSummary}=await import('../src/admin/metricDefinitions.js')
 const summary={total:2,byProvider:{'google.com':1,password:1},providerMode:'linked-memberships',linkedMultiple:0,verified:1,disabled:0,new7:0,new30:1,active30:1,truncated:false}
 assert.equal(validAuthMetricSummary(summary),true)
 for(const patch of [{total:-1},{byProvider:[]},{byProvider:{'google.com':3}},{byProvider:{'google.com':'1'}},{linkedMultiple:3},{active30:NaN}])assert.equal(validAuthMetricSummary({...summary,...patch}),false)
})
test('B4 AI response validates outcome/latency denominators, reasons, window and as-of',async()=>{
 const{validAiUsageSummary,summarizeAiWindow}=await import('../src/admin/aiUsageMetrics.js')
 const summary={...summarizeAiWindow([]),sampleLimit:10000,partial:false}
 assert.equal(validAiUsageSummary(summary),true)
 for(const patch of [{total:-1},{asOf:'bad'},{windowDays:30},{fallback:1},{reasons:[]},{avgMs:0}])assert.equal(validAiUsageSummary({...summary,...patch}),false)
})

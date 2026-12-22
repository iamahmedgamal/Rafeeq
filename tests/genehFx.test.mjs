import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { GENEH_DISPLAY_MAX_AGE, normalizeGenehFx, payloadDiagnosis, validGenehSnapshot } from '../src/utils/genehFx.js'
const now=Date.UTC(2026,10,22,22)
const fixture=()=>['USD','EUR','SAR','AED','GBP','KWD'].map(currency=>({currency,unit:1,updated_at:new Date(now).toISOString(),cbe:{buy:54.3634,sell:54.5026,updated_at:new Date(now-3600000).toISOString()},banks:[{bank:'misr',buy:54.37,sell:54.47,unit:1,updated_at:new Date(now-3600000).toISOString()}]}))
test('Geneh preserves official CBE sell and observation time, never provider response time or midpoint',()=>{const value=normalizeGenehFx(fixture(),now);assert.equal(value.rates.USD,54.5026);assert.equal(value.updatedAt,new Date(now-3600000).toISOString());assert.equal(value.rateType,'cbe-sell');assert.equal(validGenehSnapshot(value,now),true);assert.equal(value.bankRates.USD[0].sell,54.47)})
test('Geneh rejects missing sides, currencies, units, bad dates and source older than4days',()=>{for(const mutate of [r=>r.pop(),r=>{r[0].cbe.sell=0},r=>{r[0].cbe.buy=60},r=>{r[0].unit=100},r=>{delete r[0].cbe.updated_at},r=>{r[0].cbe.updated_at=new Date(now+3600000).toISOString()},r=>{r[0].cbe.updated_at=new Date(now-97*3600000).toISOString()}]){const rows=fixture();mutate(rows);assert.equal(normalizeGenehFx(rows,now),null)}})
test('Geneh UI retains original wording, no old mandatory Home credit or global closure claim',()=>{const home=fs.readFileSync(new URL('../src/components/HomeHub.jsx',import.meta.url),'utf8'),detail=fs.readFileSync(new URL('../src/components/Abroad.jsx',import.meta.url),'utf8');// The home still says what the number is: one dollar against the pound, in that order, from the app's own
// label. The markup around it became a chip, so this asserts the wording and the hook rather than the
// exact JSX and a padding class.
// The home displays the rate as its own row below the card, in one unbroken unit, with the same label.
assert.ok(/const homeRate=[^\n]*exchangeRateLabel\(fx\.rates\.USD\)/.test(home));assert.ok(home.includes('دولار'));
assert.ok(home.includes('= {LRI}{homeRate}{PDI} ج.م'));
assert.ok(home.includes('data-testid="home-rate-row"'));
assert.ok(/home-rate-row[\s\S]{0,200}openPortal\('abroad',\{section:'currency'\}\)/.test(home));
assert.ok(home.includes('data-testid="home-thin-line"'));assert.ok(!home.includes('Rates by'));assert.ok(!detail.includes('السوق مقفول'));assert.ok(detail.includes('rateSourceNote(rates)')&&fs.readFileSync(new URL('../src/utils/rateSourceNote.js',import.meta.url),'utf8').includes('سعر بيع البنك المركزي'));// 21 Dec 2026 (Ahmed): the rate line names the feed it was read from and no longer links it - the link lives on
// the one sources page. So the guarantee kept here is that the domain is still printed next to «المصدر», inside a
// bdi so it keeps its LTR order, and that the line carries no anchor of its own.
assert.ok(/المصدر:[\s\S]{0,120}<bdi dir="ltr">\{sourceHost\(rates\.sourceUrl\)/.test(detail),'the rate line must name the feed it was read from');
assert.ok(!/<a[^>]*href=\{rates\.sourceUrl\}/.test(detail),'the rate line must not link the feed again - the sources page holds the link');assert.ok(detail.includes('orderedRates(rates.rates)')&&detail.includes('exchangeRateLabel(v)'),'exchange rates must be displayed');assert.ok(detail.includes("id={`travel-tab-${id}`}")&&detail.includes("onClick={()=>setSection(id)}")&&detail.includes("'currency'"),'the currency tab must open the rates panel')})

test('a Thursday payload is still the last published rate on Saturday, and the fresh window says which',()=>{
  // The central bank publishes Sunday to Thursday. On a Saturday the newest rate is 50 hours old, and the 48-hour
  // rule is the definition of «today's rate», not the decision to throw the only rate we have away.
  const thursday=now-50*3600*1000
  const rows=fixture().map(row=>({...row,cbe:{...row.cbe,updated_at:new Date(thursday).toISOString()}}))
  assert.equal(normalizeGenehFx(rows,now),null,'not today’s rate')
  const stored=normalizeGenehFx(rows,now,GENEH_DISPLAY_MAX_AGE)
  assert.ok(stored,'but it is the last published rate')
  assert.equal(stored.rates.USD,54.5026)
  assert.equal(validGenehSnapshot(stored,now),false,'and it is not labelled fresh')
})

test('a rejected payload says what was wrong with it instead of «invalid»',()=>{
  const rows=fixture()
  rows.pop()
  const short=payloadDiagnosis(rows,now)
  assert.equal(short.rows,5)
  assert.equal(short.missing,'KWD')
  const old=payloadDiagnosis(fixture().map(row=>({...row,cbe:{...row.cbe,updated_at:new Date(now-97*3600*1000).toISOString()}})),now)
  assert.equal(old.cbeAgeHoursMax,97)
  assert.equal(old.missing,'')
  const broken=payloadDiagnosis(fixture().map(row=>({...row,cbe:{...row.cbe,sell:0}})),now)
  assert.equal(broken.hasSides,false)
})

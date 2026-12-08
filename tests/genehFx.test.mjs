import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { normalizeGenehFx, validGenehSnapshot } from '../src/utils/genehFx.js'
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
assert.ok(home.includes('data-testid="home-prayer-strip"'));assert.ok(!home.includes('Rates by'));assert.ok(!detail.includes('السوق مقفول'));assert.ok(detail.includes('rateSourceNote(rates)')&&fs.readFileSync(new URL('../src/utils/rateSourceNote.js',import.meta.url),'utf8').includes('سعر بيع البنك المركزي'));assert.ok(/<a[^>]*>\{trEn\('جنيه', lang\)\}\{sourceHost\(rates\.sourceUrl\)\?<> · <bdi dir="ltr">\{sourceHost\(rates\.sourceUrl\)\}<\/bdi>/.test(detail),'the Geneh source link must show its domain inside the link');assert.ok(detail.includes('orderedRates(rates.rates)')&&detail.includes('exchangeRateLabel(v)'),'exchange rates must be displayed');assert.ok(detail.includes("id={`travel-tab-${id}`}")&&detail.includes("onClick={()=>setSection(id)}")&&detail.includes("'currency'"),'the currency tab must open the rates panel')})

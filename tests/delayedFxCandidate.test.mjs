import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDelayedFx, DELAYED_FX_SYMBOLS } from '../src/utils/delayedFxCandidate.js'
const now = Date.UTC(2026,10,22,20)
function fixture() {
  const observed = new Date(now-30*60000).toISOString()
  return { result:'success',base:'USD',market_session:'open',timestamp:new Date(now).toISOString(),data_updated_at:observed,effective_at:Object.fromEntries(DELAYED_FX_SYMBOLS.map(code=>[code,observed])),sources:Object.fromEntries(DELAYED_FX_SYMBOLS.map(code=>[code,'live'])),stale:Object.fromEntries(DELAYED_FX_SYMBOLS.map(code=>[code,false])),unavailable:[],derived_symbols:[],rates:{EGP:53.808,EUR:0.91177,SAR:3.75,AED:3.6725,GBP:0.76402,KWD:0.31175} }
}
test('delayed candidate keeps actual observation timestamps and full precision',()=>{
 const data=fixture(),out=normalizeDelayedFx(data,now)
 assert.equal(out.rates.USD,53.808)
 assert.equal(out.rates.EUR,data.rates.EGP/data.rates.EUR)
 assert.equal(out.updatedAt,data.data_updated_at)
 assert.notEqual(out.updatedAt,data.timestamp)
 assert.equal(out.providerDelayMs,900000)
 assert.equal(out.attribution,'Rates by Exchangerate.dev')
 assert.equal(out.effectiveAt.USD,data.effective_at.EGP)
})
test('delayed candidate preserves oldest observation in calculated cross',()=>{
 const data=fixture();data.effective_at.KWD=new Date(now-45*60000).toISOString();data.data_updated_at=data.effective_at.KWD
 const out=normalizeDelayedFx(data,now)
 assert.equal(out.effectiveAt.KWD,data.effective_at.KWD)
 assert.equal(out.updatedAt,data.effective_at.KWD)
})
test('delayed candidate rejects missing,malformed,stale and misleading metadata',()=>{
 const edits=[j=>{j.base='EUR'},j=>{j.result='error'},j=>{j.market_session='unknown'},j=>{delete j.effective_at.EGP},j=>{j.data_updated_at=j.timestamp},j=>{j.stale.EGP=true},j=>{j.unavailable=['KWD']},j=>{delete j.unavailable},j=>{j.rates.EGP='53.8'},j=>{j.rates.EUR=0},j=>{j.sources.AED='unknown'},j=>{delete j.derived_symbols},j=>{j.effective_at.GBP=new Date(now+600000).toISOString()}]
 for(const edit of edits){const j=fixture();edit(j);assert.equal(normalizeDelayedFx(j,now),null)}
})
test('delayed candidate does not waive age limits for closed markets or new HTTP response',()=>{
 const data=fixture();data.market_session='weekend'
 assert.equal(normalizeDelayedFx(data,now).marketSession,'weekend')
 const later=now+5*86400000;data.timestamp=new Date(later).toISOString()
 assert.equal(normalizeDelayedFx(data,later),null)
})

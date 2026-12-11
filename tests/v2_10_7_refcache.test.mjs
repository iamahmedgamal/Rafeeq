import test from 'node:test'
import assert from 'node:assert/strict'

const mem = new Map()
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }
const C = await import('../src/utils/refCache.js')
const snapOf = rows => ({ empty: !rows.length, docs: rows.map(r => ({ id: r.id, data: () => { const { id, ...rest } = r; return rest } })) })
const reset = () => { mem.clear(); C.__resetRefCacheForTests() }

test('fresh cache means zero network reads; stale refetches once', async () => {
  reset(); let reads = 0; let t = 1000
  const fetcher = async () => { reads++; return snapOf([{ id: 'a', fees: [{ label: 'x', price: '1' }] }]) }
  const now = () => t
  assert.equal((await C.loadRefCollection('services', { fetcher, now })).length, 1)
  t += C.REF_TTL_MS.services - 1
  await C.loadRefCollection('services', { fetcher, now }); await C.loadRefCollection('services', { fetcher, now })
  assert.equal(reads, 1)
  t += 2
  await C.loadRefCollection('services', { fetcher, now })
  assert.equal(reads, 2)
})

test('concurrent loads share one read', async () => {
  reset(); let reads = 0
  const fetcher = async () => { reads++; await new Promise(r => setTimeout(r, 10)); return snapOf([{ id: 'a' }]) }
  const out = await Promise.all([1, 2, 3, 4].map(() => C.loadRefCollection('transitData', { fetcher })))
  assert.equal(reads, 1); assert.ok(out.every(o => o.length === 1))
})

test('quota error: serves stale cache, backs off, then retries after the backoff', async () => {
  reset(); let reads = 0; let t = 0; const now = () => t
  const ok = async () => { reads++; return snapOf([{ id: 'a', v: 1 }]) }
  await C.loadRefCollection('intercityData', { fetcher: ok, now })
  t += C.REF_TTL_MS.services + 5
  const bad = async () => { reads++; throw Object.assign(new Error('Quota exceeded'), { code: 'resource-exhausted' }) }
  const r1 = await C.loadRefCollection('intercityData', { fetcher: bad, now })
  assert.equal(r1[0].v, 1)                       // stale cache, not a crash
  const before = reads
  await C.loadRefCollection('intercityData', { fetcher: bad, now }); t += 1000
  await C.loadRefCollection('intercityData', { fetcher: bad, now })
  assert.equal(reads, before)                    // no retry inside the backoff
  t += C.REF_BACKOFF_MS
  await C.loadRefCollection('intercityData', { fetcher: bad, now })
  assert.equal(reads, before + 1)
})

test('quota error with no cache returns null so callers keep built-in data', async () => {
  reset()
  const bad = async () => { throw new Error('Quota exceeded') }
  assert.equal(await C.loadRefCollection('services', { fetcher: bad }), null)
})

test('invalid or corrupt data is rejected and never cached', async () => {
  reset()
  assert.equal(await C.loadRefCollection('services', { fetcher: async () => ({ empty: false, docs: [{ id: '', data: () => ({}) }] }) }), null)
  assert.equal(C.readRefCache('services'), null)
  mem.set('rfq_refcache_v1:services', '{not json'); assert.equal(C.readRefCache('services'), null)
  mem.set('rfq_refcache_v1:services', JSON.stringify({ at: Date.now(), docs: [{ id: 'x' }, { id: 'x' }] })); assert.equal(C.readRefCache('services'), null)
})

test('only the four public reference collections are cacheable; private ones never', async () => {
  reset()
  for (const n of ['tickets', 'messages', 'families', 'communityPosts', 'communityProfiles', 'users']) {
    let reads = 0
    assert.equal(await C.loadRefCollection(n, { fetcher: async () => { reads++; return snapOf([{ id: 'a' }]) } }), null)
    assert.equal(reads, 0); assert.equal(C.readRefCache(n), null)
  }
})

test('admin invalidation clears cache and backoff; Timestamps are stored as plain numbers', async () => {
  reset()
  const ts = { toMillis: () => 12345, seconds: 1, nanoseconds: 0 }
  await C.loadRefCollection('familyGuides', { fetcher: async () => snapOf([{ id: 'g', updatedAt: ts }]) })
  assert.equal(C.readRefCache('familyGuides').docs[0].updatedAt, 12345)
  C.invalidateRefCache('familyGuides'); assert.equal(C.readRefCache('familyGuides'), null)
})

test('price-bearing collections use a shorter TTL than stable guides', () => {
  assert.ok(C.REF_TTL_MS.services <= 24 * 3600e3 && C.REF_TTL_MS.transitData <= 24 * 3600e3 && C.REF_TTL_MS.intercityData <= 24 * 3600e3)
  assert.ok(C.REF_TTL_MS.familyGuides > C.REF_TTL_MS.services)
})

test('status reports builtin, fresh, stale and failed; manual refresh is deduped and throttled', async () => {
  reset(); let reads = 0; let t = 1000
  const now = () => t
  const fetcher = async () => { reads++; return snapOf([{ id: 'a' }]) }
  assert.equal(C.getRefStatus('services', t).state, 'builtin')
  await C.loadRefCollection('services', { fetcher, now })
  assert.equal(C.getRefStatus('services', t).state, 'fresh')
  assert.equal(C.getRefStatus('services', t).at, 1000)
  const [r1, r2] = await Promise.all([C.refreshRefCollection('services', { fetcher, now }), C.refreshRefCollection('services', { fetcher, now })])
  assert.equal(reads, 2); assert.ok(r1.ok !== r2.ok || r2.throttled || r1.throttled)
  t += 60000
  const r3 = await C.refreshRefCollection('services', { fetcher, now }); assert.equal(r3.throttled, true); assert.equal(reads, 2)
  t += C.REF_MANUAL_MIN_MS
  await C.refreshRefCollection('services', { fetcher, now }); assert.equal(reads, 3)
  t += C.REF_TTL_MS.services + 1
  assert.equal(C.getRefStatus('services', t).state, 'stale')
  assert.equal((await C.refreshRefCollection('tickets', { fetcher, now })).throttled, true)
})

test('manual refresh error keeps stale copy, marks failed, applies backoff', async () => {
  reset(); let t = 1000; const now = () => t; let reads = 0
  await C.loadRefCollection('transitData', { fetcher: async () => snapOf([{ id: 'a' }]), now })
  t += C.REF_MANUAL_MIN_MS + 1
  const bad = async () => { reads++; throw new Error('resource-exhausted') }
  const r = await C.refreshRefCollection('transitData', { fetcher: bad, now })
  assert.equal(r.ok, false); assert.equal(r.docs[0].id, 'a')
  assert.equal(C.getRefStatus('transitData', t).failed, true)
  t += C.REF_MANUAL_MIN_MS + 1
  await C.refreshRefCollection('transitData', { fetcher: bad, now }); assert.equal(reads, 1)   // inside 15 min backoff
})

test('SOURCE INSPECTION ONLY (not end-to-end proof): admin write paths call invalidateRefCache; clear behavior itself is unit-tested', async () => {
  const fs = await import('node:fs')
  const need = { 'src/AdminPrices.jsx': 1, 'src/admin/AdminTransitRecords.jsx': 1, 'src/AdminRadar.jsx': 3, 'src/Admin.jsx': 1 }
  // 10 Dec: an admin save drops the cache through afterRefChange, which invalidates and then queues the publish, so
  // the call counted here is either of the two names. That afterRefChange really invalidates is pinned below.
  for (const [f, n] of Object.entries(need)) assert.ok((fs.readFileSync(f, 'utf8').match(/invalidateRefCache\(|afterRefChange\(/g) || []).length >= n, f)
  assert.ok(fs.readFileSync('src/admin/packAutoPublish.js', 'utf8').includes('invalidateRefCache('), 'afterRefChange has to drop the dashboard cache, not only queue a publish')
  reset(); await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a' }]) })
  C.invalidateRefCache('services'); assert.equal(C.getRefStatus('services').state, 'builtin')
})

test('embassy checks reference real missions, official-looking URLs and honest statuses', async () => {
  const { EMBASSIES } = await import('../src/data/abroad.js')
  const { EMBASSY_CHECKS } = await import('../src/data/embassyChecks.js')
  const cities = new Set(EMBASSIES.map(e => e.cityEn))
  for (const [c, v] of Object.entries(EMBASSY_CHECKS)) {
    assert.ok(cities.has(c), c); assert.ok(['matched', 'partial', 'conflict', 'unconfirmed'].includes(v.status)); assert.match(v.source, /^https?:\/\//)
    if (v.status !== 'matched') assert.ok(v.note, c); if (v.status === 'matched') assert.ok(v.supported, c)
  }
  assert.equal(Object.keys(EMBASSY_CHECKS).length, EMBASSIES.length)
  assert.equal(EMBASSIES.find(e => e.cityEn === 'Milan').phone, '+390229516360')
})

test('corrected embassy phones match the fetched sources', async () => {
  const { EMBASSIES } = await import('../src/data/abroad.js')
  const ph = c => EMBASSIES.find(e => e.cityEn === c).phone
  assert.equal(ph('Doha'), '+97444832424'); assert.equal(ph('Riyadh'), '+966114807304'); assert.equal(ph('Amman'), '+96265605175')
})

test('every mission whose address was changed or is unresolved has the map suppressed', async () => {
  const { EMBASSY_CHECKS } = await import('../src/data/embassyChecks.js')
  for (const c of ['Amman', 'Muscat', 'Abu Dhabi', 'New York', 'Kuwait City']) assert.equal(EMBASSY_CHECKS[c].hideMap, true, c)
  assert.equal(EMBASSY_CHECKS['Kuwait City'].hoursUnverified, true)
})

test('visa guides: every claim cites a declared source, costs are explicit, unknown stays unknown', async () => {
  const { VISA_GUIDES } = await import('../src/data/visaGuides.js')
  for (const g of VISA_GUIDES) {
    assert.match(g.readAt, /^\d{4}-\d{2}-\d{2}$/)
    const ids = new Set(g.sources.map(s => s.id)); assert.equal(ids.size, g.sources.length)
    for (const s of g.sources) assert.match(s.url, /^https:\/\//)
    for (const t of g.types) {
      const refs = [t.eligibility, ...t.documents, ...t.steps, ...t.where, ...t.costs, t.medical]
      for (const r of refs) for (const id of r.src || []) assert.ok(ids.has(id), `${g.id}/${t.id}/${id}`)
      for (const c of t.costs) assert.ok(c.unknown === true || (c.amount && (c.src || []).length), `${g.id}/${t.id} cost needs a source`)
    }
    assert.ok(!g.medicalCenters || (g.medicalCenters.length > 20 && g.medicalCenters.every(m => m.name && m.address)))
  }
})

test('services: seed rows carry no verifiedAt; only rows with a fetched owning page have checkedAt plus sourceUrl', async () => {
  const { BUILTIN } = await import('../src/data/services.js')
  for (const s of BUILTIN) {
    assert.equal(s.verifiedAt, undefined, `${s.id} must not stamp verifiedAt on seed data`)
    if (s.checkedAt) assert.ok(/^https:\/\//.test(s.sourceUrl) && s.checkedFields?.length, `${s.id} checkedAt needs sourceUrl and checkedFields`)
  }
  for (const id of ['passport', 'id-card', 'birth-cert', 'criminal-record', 'driving', 'driving-renew', 'lost-driving-license', 'id-lost', 'ration-card', 'ration-card-service', 'marriage-cert', 'death-cert', 'passport-renew', 'traffic-fines', 'tax-card', 'gafi-company']) assert.ok(BUILTIN.find(s => s.id === id).checkedAt)
})

test('services: checkedAt is page-read only; fee rows with a published figure carry the unconfirmed-current caveat', async () => {
  const { BUILTIN } = await import('../src/data/services.js')
  for (const id of ['passport', 'criminal-record']) {
    const s = BUILTIN.find(x => x.id === id)
    assert.ok(s.unresolvedFields.includes('fees') || s.unresolvedFields.includes('current-tariff'))
    for (const f of s.fees) assert.ok(f.state==='undated'||/غير مؤكد|لم نحسم|لم تُحسم/.test(f.label), `${id} fee row needs caveat: ${f.label}`)
  }
  for (const s of BUILTIN) if (s.checkedAt) assert.ok(Array.isArray(s.checkedFields) && Array.isArray(s.unresolvedFields))
})

// ---- structured fee state + route-specific variants ----
import { feeIsUnconfirmed as _feeUnc } from '../src/utils/fees.js'
import { VARIANTS as _VARS } from '../src/data/variants.js'
import { BUILTIN as _BUILTIN } from '../src/data/services.js'

test('feeIsUnconfirmed: only an explicit current state is confirmed; missing state is legacy unknown', () => {
  assert.equal(_feeUnc(null), true)
  assert.equal(_feeUnc({ label: 'x', price: '100', state: 'current' }), false)
  for (const st of ['undated', 'unconfirmed', 'legacy', 'conflict']) assert.equal(_feeUnc({ label: 'x', price: '100', state: st }), true)
  assert.equal(_feeUnc({ label: 'x', price: '100' }), true)
})

import { feeEstimate as _est, tripFeeTotals as _trip } from '../src/utils/fees.js'
test('feeEstimate: dependency and base fees must all be current to produce a total', () => {
  const cur = (price) => ({ label: 'f', price, state: 'current' })
  const e1 = _est(cur('100'), [cur('45-50')])
  assert.equal(e1.unconfirmed, false); assert.deepEqual(e1.total, { min: 145, max: 150 })
  const e2 = _est(cur('100'), [{ label: 'f', price: '45' }])          // dependency without state
  assert.equal(e2.unconfirmed, true); assert.equal(e2.total, null)
  const e3 = _est({ label: 'f', price: '100' }, [])                     // base without state
  assert.equal(e3.unconfirmed, true); assert.equal(e3.total, null)
  const e4 = _est(cur('100'), [{ label: 'f', price: '45', state: 'undated' }])
  assert.equal(e4.total, null)
  const e5 = _est(cur('100'), [])
  assert.deepEqual(e5.total, { min: 100, max: 100 })
})

test('tripFeeTotals: only current numeric fees add up, the rest are counted as unspecified', () => {
  const num = (p) => { const n = parseInt(String(p).replace(/[^\d]/g, ''), 10); return isNaN(n) ? null : n }
  const r = _trip([{ price: '100', state: 'current' }, { price: '50' }, { price: '30', state: 'undated' }, { price: 'تعارض', state: 'conflict' }, undefined, { price: 'مجاناً', state: 'current' }], num)
  assert.deepEqual(r, { total: 100, unknown: 5 })
})

test('every seed fee with an uncertainty marker also carries a structured state', () => {
  for (const s of _BUILTIN) for (const f of s.fees || []) {
    if (/غير مؤكد|بدون تاريخ|لم نحسم|تعارض/.test(`${f.label} ${f.price}`)) assert.ok(f.state && f.state !== 'current', `${s.id}: ${f.label}`)
  }
})

test('criminal record variants are route-specific, never one mixed checklist', () => {
  const v = _VARS['criminal-record']
  const office = v.find(x => x.id === 'work'), online = v.find(x => x.id === 'work-online')
  assert.ok(office && online)
  assert.ok(!online.docs.some(d => /شهادة الميلاد|صورة 4/.test(d)))
  assert.ok(office.docs.some(d => /الرقم القومي/.test(d)))
  assert.ok(!office.docs.some(d => /16 سنة/.test(d)))
  assert.ok(!office.steps.concat(online.steps).some(d => /72 ساعة/.test(d) && /24 ساعة/.test(d)))
})

test('ENR cross-check record is scoped to one route and date', async () => {
  const { ENR_CROSS_CHECKS } = await import('../src/data/enrSampleFares.js')
  assert.equal(ENR_CROSS_CHECKS.length, 3)
  for (const c of ENR_CROSS_CHECKS) {
    assert.ok(c.route && c.tripDate && c.readOn && c.source.startsWith('https://obs.enr.gov.eg/'))
    assert.ok(c.matched <= c.compared)
  }
})

test('criminal record office and online variants carry only their own fee rows', () => {
  const v = _VARS['criminal-record']
  const office = v.find(x => x.id === 'work'), online = v.find(x => x.id === 'work-online')
  assert.ok(office.fees.length && online.fees.length)
  assert.ok(!office.fees.some(f => /الإنترنت/.test(f.label)))
  assert.ok(!online.fees.some(f => /قسم الشرطة|الورقية/.test(f.label)))
  for (const f of [...office.fees, ...online.fees]) assert.ok(f.state && f.state !== 'current')
})

test('id-lost, death copy and driving lost/damaged variants are scoped, separate and flagged', () => {
  for (const id of ['lost', 'stolen', 'damaged']) {
    const v = _VARS['id-lost'].find(x => x.id === id)
    assert.ok(v.note && /غير محسوم|غير مؤرخة|لم نتحقق/.test(v.note), `id-lost ${id} needs visible source or uncertainty scope`)
  }
  const stolen = _VARS['id-lost'].find(x => x.id === 'stolen')
  assert.match(stolen.note, /لم نتحقق من خدمة مستقلة للمسروق/)
  const dl = _VARS.driving.filter(x => ['lost', 'damaged'].includes(x.id))
  assert.equal(dl.length, 2)
  const dtx = d => (typeof d === 'string' ? d : String((d && d.text) || ''))
  assert.ok(dl.find(x => x.id === 'damaged').docs.some(d => /الرخصة التالفة/.test(dtx(d))))
  assert.ok(!dl.find(x => x.id === 'lost').docs.some(d => /التالفة/.test(dtx(d))))
  // 9 ديسمبر 2026: the bare lines on both cases now carry the ministry page each one was read on. The old shape (a line
  // with no source at all) is what the reader could not check, so it is guarded against rather than kept.
  for (const v of dl) for (const d of v.docs) {
    assert.ok(d && typeof d === 'object', `driving ${v.id}: a paper line is back to a bare string with no source`)
    assert.match(d.citationUrl || '', /^https:\/\/traffic\.moi\.gov\.eg\/Arabic\/Pages\/terms-drivinglicense-replacement-of-(lost|damaged)\.aspx$/, `driving ${v.id}: the line does not open the ministry page it was read on`)
    assert.match(d.citationDate || '', /^\d{4}-\d{2}-\d{2}$/, `driving ${v.id}: the line carries no read date`)
  }
  const dc = _VARS['death-cert'].find(x => x.id === 'copy')
  assert.ok(dc.docs.some(d => /أقارب الدرجة الأولى/.test(d)))
})
test('marriage-cert row names separate read Family Prosecution routes and retains personal/cost limits', () => {
  const r = _BUILTIN.find(s => s.id === 'marriage-cert')
  assert.match(r.online, /نيابة الأسرة/); assert.match(r.online, /مسلمين/)
  assert.ok(r.docs.some(d => /يتحقق النظام/.test(d)))
  assert.ok(r.checkedFields.includes('published-divorce-extract') && r.checkedFields.includes('published-nonmuslim-marriage-extract'))
  assert.ok(r.unresolvedFields.includes('case-eligibility') && r.unresolvedFields.includes('current-tariff'))
})

test('checked rows with a descriptive source carry an explicit office, so provenance is never shown as destination', () => {
  for (const s of _BUILTIN.filter(x => x.checkedAt && !(x.unresolvedFields || []).includes('office'))) assert.ok(s.office, `${s.id} needs an office`)
})

test('variant mask: a live edit on a field the selected variant also overrides is reported, untouched fields are not', async () => {
  const { maskedVariantFields } = await import('../src/utils/variantMask.js')
  const builtin = { id: 'x', docs: ['a'], steps: ['s'], fees: [{ label: 'f', price: '1' }] }
  const variant = { id: 'v', docs: ['b'], steps: ['t'] }
  assert.deepEqual(maskedVariantFields({ ...builtin }, builtin, variant), [])
  assert.deepEqual(maskedVariantFields({ ...builtin, docs: ['edited'] }, builtin, variant), ['docs'])
  assert.deepEqual(maskedVariantFields({ ...builtin, fees: [{ label: 'f', price: '9' }] }, builtin, variant), [])
  assert.deepEqual(maskedVariantFields({ ...builtin, docs: ['e'] }, builtin, null), [])
})

test('work-stub variants follow the labour-office portal pages, not an employer-issued process', () => {
  const v = _VARS['work-stub']
  assert.equal(v.length, 2)
  for (const x of v) {
    const text = [x.name, ...x.docs, ...x.steps, x.note || ''].join(' ')
    assert.ok(!/الموارد البشرية|إثبات جهة العمل|مستند من جهة العمل|وقّعه/.test(text), x.id)
    assert.ok(x.steps.some(s => /بوابة مصر الرقمية/.test(s)), x.id)
  }
  assert.ok(v.find(x => x.id === 'copy').note && /غير مؤكد|ما اتأكدناش/.test(v.find(x => x.id === 'copy').note))
})

test('vitamin A is a labelled supplement, never at 9 months, and legacy v_va1 / v_ob meaning is not reused (2.10.7)', async () => {
  const { FAMILY_VACCINES } = await import('../src/data/family.js')
  const st = m => FAMILY_VACCINES.find(x => x.months === m)
  const all = FAMILY_VACCINES.flatMap(s => [...s.mandatory, ...s.optional])
  assert.ok(!st(9).mandatory.some(v => /فيتامين/.test(v.name)))
  assert.ok(!all.some(v => v.id === 'v_va1'))
  for (const [m, id] of [[6, 'v_va6'], [12, 'v_va12'], [18, 'v_va18']]) assert.ok(st(m).mandatory.some(v => v.id === id && /مش تطعيم/.test(v.name)))
  assert.ok(!all.some(v => /الحمى الشوكية نمط B|Hib/.test(v.name)))
  const ids = all.map(v => v.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('legacy vaccine ids keep their original text and are not reused (2.10.7)', async () => {
  const { FAMILY_VACCINES, LEGACY_VACCINE_RECORDS } = await import('../src/data/family.js')
  const all = FAMILY_VACCINES.flatMap(s => [...s.mandatory, ...s.optional]).map(v => v.id)
  for (const id of ['v_va1', 'v_ob']) {
    assert.ok(LEGACY_VACCINE_RECORDS[id].name && LEGACY_VACCINE_RECORDS[id].note)
    assert.ok(!all.includes(id))
  }
  assert.match(LEGACY_VACCINE_RECORDS.v_ob.name, /فيتامين/)
})

test('optional vaccine slots carry sourced placements and supplements are flagged (2.10.7)', async () => {
  const { FAMILY_VACCINES } = await import('../src/data/family.js')
  for (const st of FAMILY_VACCINES) for (const v of st.optional) assert.ok(!v.unverified, v.id)
  const sup = FAMILY_VACCINES.flatMap(s => s.mandatory).filter(v => /مش تطعيم/.test(v.name))
  assert.ok(sup.length >= 3)
  for (const v of sup) assert.equal(v.supplement, true, v.id)
})

test('supplements are excluded from the home card overdue vaccine summary', async () => {
  const fs = await import('node:fs')
  const home = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  assert.match(home, /nextVaccineStage\(FAMILY_VACCINES/)
  assert.match(home, /!item\.supplement&&isVerifiedVaccine\(item\)/)
  const {nextVaccineStage}=await import('../src/utils/familyDates.js')
  const stages=[{months:0,label:'عند الولادة',mandatory:[{id:'vit',supplement:true,verified:true},{id:'vax',verified:true}]}]
  const result=nextVaccineStage(stages,'2020-01-01',stage=>stage.mandatory.filter(item=>!item.supplement).some(item=>true),Date.now())
  assert.equal(result.stage.label,'عند الولادة')
})

test('held public read times out without discarding saved copy, late resolution cannot overwrite',async()=>{
 reset();let t=1000;const now=()=>t
 await C.loadRefCollection('services',{now,fetcher:async()=>snapOf([{id:'saved',v:1}])})
 t+=C.REF_TTL_MS.services+1
 let finish;const held=new Promise(resolve=>{finish=resolve})
 const out=await C.loadRefCollection('services',{now,timeoutMs:5,fetcher:()=>held})
 assert.equal(out[0].id,'saved');assert.equal(C.getRefStatus('services',t).failed,true)
 finish(snapOf([{id:'late'}]));await new Promise(resolve=>setTimeout(resolve,0))
 assert.equal(C.readRefCache('services',t).docs[0].id,'saved')
 t+=C.REF_BACKOFF_MS+1
 assert.equal((await C.loadRefCollection('services',{now,fetcher:async()=>snapOf([{id:'fresh'}])}))[0].id,'fresh')
})
test('invalidation fences an old pending read while a newer read owns the cache',async()=>{
 reset();let finish;const held=new Promise(resolve=>{finish=resolve})
 const old=C.loadRefCollection('services',{fetcher:()=>held})
 C.invalidateRefCache('services')
 assert.equal((await C.loadRefCollection('services',{fetcher:async()=>snapOf([{id:'new'}])}))[0].id,'new')
 finish(snapOf([{id:'old'}]));assert.equal(await old,null)
 assert.equal(C.readRefCache('services').docs[0].id,'new')
})

test('empty read keeps the last good copy and pauses re-reading; no copy means null', async () => {
  reset()
  let now = 1000
  let reads = 0
  const nowFn = () => now
  await C.loadRefCollection('services', { fetcher: async () => snapOf([{ id: 'a' }]), now: nowFn })
  now += 25 * 3600e3 // stale
  const empty = async () => { reads++; return snapOf([]) }
  const first = await C.loadRefCollection('services', { fetcher: empty, now: nowFn })
  assert.deepEqual(first.map(d => d.id), ['a'])
  assert.equal(C.readRefCache('services', now)?.docs.length, 1)
  await C.loadRefCollection('services', { fetcher: empty, now: nowFn })
  assert.equal(reads, 1) // paused inside the backoff window
  reset()
  assert.equal(await C.loadRefCollection('transitData', { fetcher: async () => snapOf([]), now: nowFn }), null)
})

test('the default Firestore read is bounded by the cache document cap', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../src/utils/refCache.js', import.meta.url), 'utf8')
  assert.ok(/query\(collection\(db, name\), limit\(MAX_DOCS\)\)/.test(src))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeReport,csv,parsePlayReport,parseVitalsReport,PACKAGE_ID } from '../src/admin/playAnalyticsData.js'
import { analyticsConfig,downloadAnalytics,cachedAnalytics } from '../server/_playAnalytics.js'
const P=PACKAGE_ID
const installHeader='Date,Package Name,Country,Current Device Installs,Installs on active devices,Daily Device Installs,Daily Device Uninstalls,Daily User Installs'
const install=installHeader+'\r\n2026-12-04,'+P+',EG,80,40,0,1,2\r\n2026-12-06,'+P+',EG,85,45,4,0,3\r\n2026-12-06,'+P+',US,8,4,1,0,1\r\n2026-12-06,other.app,EG,9,9,9,9,9'
test('CSV handles quotes, doubled quotes, CRLF and multiline, and rejects malformed rows',()=>{
 assert.deepEqual(csv('A,B\r\n"x,y","a""b\nc"').rows,[{a:'x,y',b:'a"b\nc'}])
 for(const s of ['A,B\n"x,y','A,B\na','A,A\n1,2','A,B\n"x"a,y'])assert.throws(()=>csv(s))
})
test('BOM UTF-16LE and UTF-8 decoded losslessly',()=>{
 assert.equal(decodeReport(Buffer.concat([Buffer.from([255,254]),Buffer.from('A,اختبار','utf16le')])),'A,اختبار')
 assert.equal(decodeReport(Buffer.from('A,اختبار')),'A,اختبار')
})
test('installs preserve explicit zero and missing date without generating global totals',()=>{
 const r=parsePlayReport(install);assert.equal(r.kind,'installs');assert.equal(r.through,'2026-12-06');assert.equal(r.skipped,1)
 assert.equal(r.rows[0].metrics.installs,0);assert.equal(r.rows[0].metrics.active,40)
 assert.deepEqual(r.rows.map(x=>x.scope),['country: EG','country: EG','country: US'])
 assert.ok(!r.rows.some(x=>x.date==='2026-12-05'))
})
test('missing ratings stay null and store percentages are exact reported ratios',()=>{
 const ratings=parsePlayReport('Date,Package Name,Country,Daily Average Rating,Total Average Rating\n2026-12-05,'+P+',EG,,4.50')
 assert.equal(ratings.rows[0].metrics.dailyRating,null);assert.equal(ratings.rows[0].metrics.totalRating,4.5)
 const store=parsePlayReport('Date,Package name,Country,Store listing acquisitions,Store listing visitors,Store listing conversion rate\n2026-12-06,'+P+',EG,10,100,0.1')
 assert.equal(store.rows[0].metrics.conversion,0.1)
})
test('no cross-app leakage, duplicate rows, invalid dates, ratios or traffic search term scopes',()=>{
 assert.equal(parsePlayReport(installHeader+'\n2026-12-04,other,EG,80,40,0,1,2').rows.length,0)
 assert.throws(()=>parsePlayReport(install+'\n2026-12-04,'+P+',EG,80,40,0,1,2'))
 assert.throws(()=>parsePlayReport(install.replace('2026-12-04','2026-02-30')))
 assert.throws(()=>parsePlayReport('Date,Package Name,Traffic source,Search term,Store listing acquisitions,Store listing visitors,Store listing conversion rate\n2026-12-06,'+P+',Google Play search,PII,10,100,0.1'))
 assert.throws(()=>parsePlayReport('Date,Package Name,Country,Store listing acquisitions,Store listing visitors,Store listing conversion rate\n2026-12-06,'+P+',EG,10,100,10'))
})
test('sales and earnings separate currencies, exclude unrelated apps, preserve signed refund and ledger values',()=>{
 const s=parsePlayReport('Order Number,Package ID,Order Charged Date,Financial Status,Currency of Sale,Charged Amount,Postcode of Buyer\nSYNTH,'+P+',2026-12-02,charged,USD,"1,234.56",SYNTH\nSYNTH,'+P+',2026-12-02,partial refund,USD,4.56,SYNTH\nSYNTH,'+P+',2026-12-02,charged,EGP,20,SYNTH\nSYNTH,other,2026-12-02,charged,USD,999,SYNTH')
 assert.deepEqual(s.rows.map(r=>[r.scope,r.metrics.sales]),[['EGP',20],['USD',1230]])
 assert.ok(!JSON.stringify(s).includes('SYNTH'))
 const e=parsePlayReport('Description,Package ID,Transaction Date,Transaction Type,Merchant Currency,Amount (Merchant Currency)\nSYNTH,'+P+',"Dec 2, 2026",Charge,EGP,100\nSYNTH,'+P+',"Dec 2, 2026",Google fee,EGP,-15\nSYNTH,'+P+',"Dec 2, 2026",Charge refund,EGP,-10\nSYNTH,,"Dec 2, 2026",Adjustment,EGP,100')
 assert.equal(e.rows[0].metrics.earnings,75);assert.equal(e.unattributed,1)
})
test('unknown financial statuses refuse whole report, not optimistic totals',()=>{
 assert.throws(()=>parsePlayReport('Package ID,Order Charged Date,Financial Status,Currency of Sale,Charged Amount\n'+P+',2026-12-02,unknown,USD,1'))
})
test('vit al API rows respect date, explicit zero, missing ratio, duplicate and pagination',()=>{
 const row={startTime:{year:2026,month:12,day:2},aggregationPeriod:'DAILY',metrics:[{metric:'userPerceivedCrashRate',decimalValue:{value:'0'}}]}
 const r=parseVitalsReport({rows:[row,{...row,startTime:{...row.startTime,day:3},metrics:[]}]},{kind:'crash',scope:'versionCode: 495'})
 assert.equal(r.rows[0].metrics.crash,0);assert.equal(r.rows[1].metrics.crash,null)
 assert.throws(()=>parseVitalsReport({rows:[row,row]},{kind:'crash'}));assert.throws(()=>parseVitalsReport({rows:[row],nextPageToken:'partial'},{kind:'crash'}))
})
test('config refuses arbitrary external paths and package, no configured key means no request',async()=>{
 assert.equal(analyticsConfig({}),null);assert.deepEqual(await cachedAnalytics('',{}),{configured:false,reports:[],failed:[]})
 const sa=JSON.stringify({client_email:'example@test.iam.gserviceaccount.com',private_key:'unused'})
 assert.throws(()=>analyticsConfig({PLAY_ANALYTICS_SERVICE_ACCOUNT:sa,PLAY_ANALYTICS_REPORT_OBJECTS:'["https://example.invalid"]'}))
 assert.throws(()=>analyticsConfig({PLAY_ANALYTICS_SERVICE_ACCOUNT:sa,PLAY_ANALYTICS_BUCKET:'pubsite_prod_rev_123',PLAY_ANALYTICS_REPORT_OBJECTS:'["stats/installs/installs_other.app_202612_country.csv"]'}))
})
test('mock GCS and Vitals requests are package-bound, filter version, preserve partial failure and never expose token',async()=>{
 const cfg={bucket:'pubsite_prod_rev_123',objects:['stats/installs/installs_eg.rafeeq.app_202612_country.csv'],vitals:true}
 const seen=[]
 const fetcher=async(url,opts)=>{seen.push([url,opts]);if(url.includes('storage.googleapis.com'))return new Response(install)
  if(url.includes('anrRateMetricSet'))return new Response('fail',{status:503})
  const metric=JSON.parse(opts.body).metrics[0]
  return new Response(JSON.stringify({rows:[{startTime:{year:2026,month:12,day:2},metrics:[{metric,decimalValue:{value:'0.02'}}]}]}))}
 const result=await downloadAnalytics(cfg,{version:'495',accessToken:'SECRET-FAKE',fetcher})
 assert.equal(result.reports.length,3);assert.equal(result.failed.length,1)
 assert.ok(result.reports.some(r=>r.kind==='startup'&&r.rows[0].metrics.startup===.02))
 assert.ok(seen.filter(x=>x[0].includes(':query')).every(x=>JSON.parse(x[1].body).filter==='versionCode = 495'))
 assert.ok(!JSON.stringify(result).includes('SECRET-FAKE'))
 await assert.rejects(()=>downloadAnalytics(cfg,{version:'1 OR 2',accessToken:'SECRET-FAKE',fetcher}))
})

test('bounded financial ZIP validates checksum, ignores no raw data and rejects invalid archive',async()=>{
 const {financialCsvFromZip}=await import('../server/_playAnalytics.js')
 const name=Buffer.from('sales.csv'),raw=Buffer.from('Package ID,Order Charged Date,Financial Status,Currency of Sale,Charged Amount\n'+P+',2026-12-02,charged,USD,0.03')
 let crc=0xffffffff;for(const b of raw){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0
 const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);local.writeUInt32LE(crc,14);local.writeUInt32LE(raw.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26)
 const central=Buffer.alloc(46);central.writeUInt32LE(0x02014b50,0);central.writeUInt32LE(crc,16);central.writeUInt32LE(raw.length,20);central.writeUInt32LE(raw.length,24);central.writeUInt16LE(name.length,28)
 const e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(central.length+name.length,12);e.writeUInt32LE(local.length+name.length+raw.length,16)
 const fixture=Buffer.concat([local,name,raw,central,name,e]);assert.equal(financialCsvFromZip(fixture),raw.toString())
 assert.equal(parsePlayReport(financialCsvFromZip(fixture)).rows[0].metrics.sales,0.03)
 const corrupt=Buffer.from(fixture);corrupt[local.length+name.length+5]^=1;assert.throws(()=>financialCsvFromZip(corrupt))
 assert.throws(()=>financialCsvFromZip(Buffer.from('not zip')))
})

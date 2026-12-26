import { createSign } from 'node:crypto'
import { inflateRawSync } from 'node:zlib'
import { PACKAGE_ID, MAX_FILE, decodeReport, parsePlayReport, parseVitalsReport } from '../src/admin/playAnalyticsData.js'
const ENDPOINT='https://playdeveloperreporting.googleapis.com/v1beta1/apps/'+PACKAGE_ID+'/'
const VITALS=[['crash','crashRateMetricSet','userPerceivedCrashRate'],['anr','anrRateMetricSet','userPerceivedAnrRate'],['startup','slowStartRateMetricSet','slowStartRate']]
const CACHE_MS=15*60*1000
const cache=new Map()
let inFlight=new Map()
const eCode=code=>Object.assign(new Error(code),{code})
export function analyticsConfig(env=process.env){
 if(!env.PLAY_ANALYTICS_SERVICE_ACCOUNT)return null
 let sa,objects
 try{sa=JSON.parse(env.PLAY_ANALYTICS_SERVICE_ACCOUNT);objects=JSON.parse(env.PLAY_ANALYTICS_REPORT_OBJECTS||'[]')}catch{throw eCode('config_invalid')}
 const bucket=env.PLAY_ANALYTICS_BUCKET||''
 if(typeof sa.client_email!=='string'||!sa.client_email.endsWith('.gserviceaccount.com')||typeof sa.private_key!=='string'||!Array.isArray(objects)||objects.length>6||new Set(objects).size!==objects.length)throw eCode('config_invalid')
 // Only explicit package-bound statistics CSVs and account finance ZIPs; finance rows are filtered to this app. No client-supplied object, credential or URL.
 if(objects.length&&(!/^pubsite_prod_rev_[A-Za-z0-9_-]+$/.test(bucket)||objects.some(x=>typeof x!=='string'||!( /^stats\/(?:installs\/installs|ratings\/ratings|store_performance\/store_performance)_eg\.rafeeq\.app_\d{6}_(?:country|app_version)\.csv$/.test(x)||/^(?:sales\/salesreport|earnings\/earnings)_\d{6}\.zip$/.test(x)))))throw eCode('config_invalid')
 return {sa,bucket,objects,vitals:env.PLAY_ANALYTICS_VITALS==='1'}
}
const fixedFetch=(fetcher,url,options={})=>fetcher(url,{...options,signal:AbortSignal.timeout(8000),redirect:'error'})
async function token(config,fetcher){
 const now=Math.floor(Date.now()/1000),base64=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
 const scopes=[...(config.objects.length?['https://www.googleapis.com/auth/devstorage.read_only']:[]),...(config.vitals?['https://www.googleapis.com/auth/playdeveloperreporting']:[])]
 if(!scopes.length)throw eCode('config_invalid')
 const encoded=base64({alg:'RS256',typ:'JWT'})+'.'+base64({iss:config.sa.client_email,scope:scopes.join(' '),aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+600})
 const sign=createSign('RSA-SHA256').update(encoded).sign(config.sa.private_key).toString('base64url')
 const response=await fixedFetch(fetcher,'https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:encoded+'.'+sign})})
 if(!response.ok)throw eCode('token_failed')
 const j=await response.json();if(typeof j.access_token!=='string')throw eCode('token_failed');return j.access_token
}
async function csvBytes(response){
 if(!response.ok)throw eCode('report_unavailable')
 if(Number(response.headers.get('content-length')||0)>MAX_FILE)throw eCode('report_too_large')
 const reader=response.body.getReader(),chunks=[];let n=0
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>MAX_FILE){await reader.cancel();throw eCode('report_too_large')}chunks.push(value)}
 return Buffer.concat(chunks)
}
// ZIP finance exports are account-wide. Process one bounded CSV entirely in memory;
// never write, return or log raw buyer/order records. Unsupported archives fail closed.
export function financialCsvFromZip(input){
 const b=Buffer.from(input);if(b.length<22||b.length>MAX_FILE)throw eCode('report_invalid')
 let end=-1
 for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(b.readUInt32LE(i)===0x06054b50&&i+22+b.readUInt16LE(i+20)===b.length){end=i;break}
 if(end<0||b.readUInt16LE(end+4)||b.readUInt16LE(end+6))throw eCode('report_invalid')
 const count=b.readUInt16LE(end+10),size=b.readUInt32LE(end+12),offset=b.readUInt32LE(end+16)
 if(count!==1||offset+size!==end||size<46||b.readUInt32LE(offset)!==0x02014b50)throw eCode('report_invalid')
 const flags=b.readUInt16LE(offset+8),method=b.readUInt16LE(offset+10),compressed=b.readUInt32LE(offset+20),uncompressed=b.readUInt32LE(offset+24)
 const n=b.readUInt16LE(offset+28),extra=b.readUInt16LE(offset+30),comment=b.readUInt16LE(offset+32),local=b.readUInt32LE(offset+42)
 if(flags&1||![0,8].includes(method)||!uncompressed||uncompressed>MAX_FILE||compressed>MAX_FILE||46+n+extra+comment!==size||local+30>offset)throw eCode('report_invalid')
 const filename=b.subarray(offset+46,offset+46+n).toString('utf8')
 if(!/^[A-Za-z0-9_.-]+\.csv$/i.test(filename)||b.readUInt32LE(local)!==0x04034b50||b.readUInt16LE(local+8)!==method||b.readUInt16LE(local+6)!==flags)throw eCode('report_invalid')
 const localNameLen=b.readUInt16LE(local+26),start=local+30+localNameLen+b.readUInt16LE(local+28)
 if(start+compressed>offset||b.subarray(local+30,local+30+localNameLen).toString('utf8')!==filename)throw eCode('report_invalid')
 const raw=method===8?inflateRawSync(b.subarray(start,start+compressed),{maxOutputLength:MAX_FILE}):b.subarray(start,start+compressed)
 if(raw.length!==uncompressed)throw eCode('report_invalid')
 // Verify central directory CRC32, not just the uncompressed size.
 let crc=0xffffffff;for(const byte of raw){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 if(((crc^0xffffffff)>>>0)!==b.readUInt32LE(offset+16))throw eCode('report_invalid')
 return decodeReport(raw)
}
function dayObject(day){const [year,month,d]=day.split('-').map(Number);return {year,month,day:d,timeZone:{id:'America/Los_Angeles'}}}
function shift(day,n){return new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)}
const laToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
export async function downloadAnalytics(config,{version='',fetcher=fetch,accessToken}={}){
 if(version&&!/^\d{1,10}$/.test(version))throw eCode('invalid_version')
 const bearer=accessToken||await token(config,fetcher),headers={Authorization:'Bearer '+bearer}
 const loadedAt=new Date().toISOString(),tasks=[]
 for(const object of config.objects)tasks.push({name:object,run:async()=>{
  const url='https://storage.googleapis.com/download/storage/v1/b/'+encodeURIComponent(config.bucket)+'/o/'+encodeURIComponent(object)+'?alt=media'
  const bytes=await csvBytes(await fixedFetch(fetcher,url,{headers}));const report=parsePlayReport(object.endsWith('.zip')?financialCsvFromZip(bytes):decodeReport(bytes),{source:object.split('/').at(-1)+' · Play GCS',loadedAt});if(report.rows.length>5000)throw eCode('report_too_large');return report
 }})
 if(config.vitals)for(const [kind,metricSet,metric] of VITALS)tasks.push({name:kind,run:async()=>{
  // Request only daily dates ending yesterday in Google Play's timezone. No data after latest returned date inferred.
  const end=laToday(),start=shift(end,-30),body={timelineSpec:{aggregationPeriod:'DAILY',startTime:dayObject(start),endTime:dayObject(end)},metrics:[metric],pageSize:31,...(version?{filter:'versionCode = '+version}:{})}
  const response=await fixedFetch(fetcher,ENDPOINT+metricSet+':query',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!response.ok)throw eCode('vitals_unavailable');return parseVitalsReport(await response.json(),{kind,scope:version?'versionCode: '+version:'all reported',loadedAt})
 }})
 const result=await Promise.allSettled(tasks.map(t=>t.run()))
 const reports=[],failed=[]
 result.forEach((r,i)=>{if(r.status==='fulfilled')reports.push(r.value);else failed.push({source:tasks[i].name.split('/').at(-1),code:'source_unavailable'})})
 return {reports,failed,loadedAt,configured:true}
}
export async function cachedAnalytics(version='',env=process.env){
 if(version&&!/^\d{1,10}$/.test(version))throw eCode('invalid_version')
 const config=analyticsConfig(env)
 if(!config)return {configured:false,reports:[],failed:[]}
 // Bounded per-instance cache. No Firestore collections, auto refresh, listeners or credentials in responses.
 const k=version||'all',now=Date.now(),old=cache.get(k)
 if(old&&now-old.time<CACHE_MS)return {...old.value,cached:true}
 if(inFlight.has(k))return inFlight.get(k)
 if(inFlight.size>=2)throw eCode('busy')
 const task=downloadAnalytics(config,{version}).then(value=>{if(value.reports.length){cache.set(k,{time:Date.now(),value});if(cache.size>8)cache.delete(cache.keys().next().value)}return {...value,cached:false}}).finally(()=>inFlight.delete(k))
 inFlight.set(k,task);return task
}

// Aggregated Google Play reports only. Never persist raw transaction, reviewer or user data.
export const PACKAGE_ID='eg.rafeeq.app'
export const MAX_FILE=8*1024*1024
export const MAX_ROWS=30000
const own=(o,k)=>Object.hasOwn(o,k)
export const METRICS={
 installs:{ar:'تثبيتات الأجهزة اليومية',en:'Daily device installs',unit:'count'}, uninstalls:{ar:'إزالات الأجهزة اليومية',en:'Daily device uninstalls',unit:'count'}, active:{ar:'التثبيتات على الأجهزة النشطة',en:'Installs on active devices',unit:'count'}, users:{ar:'تثبيتات المستخدمين اليومية',en:'Daily user installs',unit:'count'},
 acquisitions:{ar:'الاكتساب من صفحة المتجر',en:'Store listing acquisitions',unit:'count'}, visitors:{ar:'زوار صفحة المتجر',en:'Store listing visitors',unit:'count'}, conversion:{ar:'معدل التحويل اليومي',en:'Daily conversion rate',unit:'ratio'},
 dailyRating:{ar:'متوسط التقييم اليومي',en:'Daily average rating',unit:'stars'}, totalRating:{ar:'متوسط التقييم الإجمالي',en:'Total average rating',unit:'stars'},
 sales:{ar:'صافي المبيعات التقديرية بعد المرتجعات (قبل الرسوم والضرائب المقتطعة)',en:'Estimated net sales after refunds (before deductions)',unit:'money'},
 earnings:{ar:'إجمالي قيود الأرباح المنسوبة للتطبيق',en:'App-attributed earnings ledger sum',unit:'money'},
 crash:{ar:'معدل الأعطال المحسوسة للمستخدم',en:'User-perceived crash rate',unit:'ratio'}, anr:{ar:'معدل عدم الاستجابة المحسوسة',en:'User-perceived ANR rate',unit:'ratio'}, startup:{ar:'معدل بدء التشغيل البطيء',en:'Slow startup rate',unit:'ratio'},
}
export const REPORTS={
 installs:{required:['date','package name','daily device installs','daily device uninstalls','installs on active devices'],metrics:{installs:'daily device installs',uninstalls:'daily device uninstalls',active:'installs on active devices',users:'daily user installs'},dimensions:['country','app version code','carrier','device','language','android os version']},
 store:{required:['date','package name','store listing acquisitions','store listing visitors','store listing conversion rate'],metrics:{acquisitions:'store listing acquisitions',visitors:'store listing visitors',conversion:'store listing conversion rate'},dimensions:['country','country/region']},
 ratings:{required:['date','package name','daily average rating','total average rating'],metrics:{dailyRating:'daily average rating',totalRating:'total average rating'},dimensions:['country','app version code','carrier','device','language','android os version']},
 sales:{required:['package id','order charged date','financial status','currency of sale','charged amount']},
 earnings:{required:['package id','transaction date','transaction type','merchant currency','amount (merchant currency)']},
}
const invalid=()=>{throw new Error('invalid_report')}
export function decodeReport(buffer){
 const b=new Uint8Array(buffer);if(b.length>MAX_FILE)invalid()
 const enc=b[0]===0xff&&b[1]===0xfe?'utf-16le':b[0]===0xfe&&b[1]===0xff?'utf-16be':'utf-8'
 const s=new TextDecoder(enc,{fatal:true}).decode(b);if(s.includes('\0'))invalid();return s
}
export function csv(text){
 if(typeof text!=='string'||text.length>MAX_FILE)invalid()
 let row=[],field='',quoted=false,closed=false,all=[]
 const push=()=>{row.push(field);field='';closed=false;if(row.length>128)invalid()}
 const end=()=>{push();if(row.some(x=>x!==''))all.push(row);row=[];if(all.length>MAX_ROWS+1)invalid()}
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c}
  else if(c===',')push()
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;end()}
  else if(c==='"'&&!field&&!closed)quoted=true
  else {if(c==='"'||closed)invalid();field+=c}
 }
 if(quoted)invalid(); if(row.length||field||closed)end()
 if(!all.length)invalid()
 const header=all.shift().map(x=>x.replace(/^\uFEFF/,'').trim().toLowerCase())
 if(header.some(x=>!x)||new Set(header).size!==header.length||all.some(r=>r.length!==header.length))invalid()
 return {header,rows:all.map(row=>Object.fromEntries(header.map((h,i)=>[h,row[i].trim()])))}
}
function date(v,earnings=false){
 const s=String(v||'')
 let iso=s
 if(earnings){const m=/^([A-Za-z]{3}) (\d{1,2}), (\d{4})$/.exec(s);if(m){const month=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m[1])+1;if(!month)invalid();iso=m[3]+'-'+String(month).padStart(2,'0')+'-'+m[2].padStart(2,'0')}}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))invalid();const t=Date.parse(iso+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==iso)invalid();return iso
}
function value(v,unit){
 if(v===undefined||v===''||['-','—','N/A','NA','null'].includes(v))return null
 if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v))invalid()
 const n=Number(String(v).replaceAll(',',''));if(!Number.isFinite(n)||Math.abs(n)>1e12)invalid()
 if(unit==='count'&&(!Number.isSafeInteger(n)||n<0)||unit==='ratio'&&(n<0||n>1)||unit==='stars'&&(n<1||n>5))invalid()
 return n
}
const currency=s=>{if(!/^[A-Z]{3}$/.test(s))invalid();return s}
function moneyUnits(s){if(value(s,'money')===null)invalid();const v=String(s).replaceAll(',',''),[whole,fraction='']=v.replace(/^-/,'').split('.');if(fraction.length>6)invalid();const scaled=BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'));if(scaled>BigInt(Number.MAX_SAFE_INTEGER))invalid();return v.startsWith('-')?-scaled:scaled}
const safeScope=s=>{if(s.length>100||/[\r\n]/.test(s))invalid();return s}
export function parsePlayReport(text,{source='manual CSV',loadedAt=new Date().toISOString()}={}){
 const {header,rows}=csv(text), kinds=Object.entries(REPORTS).filter(([,s])=>s.required.every(k=>header.includes(k)))
 if(kinds.length!==1)invalid()
 const [kind,schema]=kinds[0];if(kind==='store'&&['traffic source','search term','utm source','utm campaign'].some(k=>header.includes(k)))invalid();const financial=kind==='sales'||kind==='earnings',found=new Map(),totals=new Map()
 let skipped=0,unattributed=0,matching=0
 for(const row of rows){
  const pkg=row[financial?'package id':'package name']
  if(pkg!==PACKAGE_ID){skipped++;if(financial&&!pkg)unattributed++;continue}
  matching++
  if(financial){
   const isSales=kind==='sales',day=date(row[isSales?'order charged date':'transaction date'],!isSales),cur=currency(row[isSales?'currency of sale':'merchant currency'])
   const status=row[isSales?'financial status':'transaction type'].toLowerCase()
   let v=moneyUnits(row[isSales?'charged amount':'amount (merchant currency)'])
   if(isSales){if(status==='charged'){if(v<0n)invalid()}else if(['refund','refunded','partial refund'].includes(status))v=- (v<0n?-v:v);else invalid()}
   if(!isSales&&!['charge','google fee','tax','charge refund','google fee refund','charge rebill','tax rebill','google fee rebill','adjustment','chargeback','chargeback fee'].includes(status))invalid()
   const key=day+'|'+cur;totals.set(key,(totals.get(key)||0n)+v)
  }else{
   const day=date(row.date)
   const dims=schema.dimensions.filter(k=>own(row,k)&&row[k])
   // Never add suppressed/broken-down groups into a fabricated worldwide total.
   const scope=dims.length?safeScope(dims.map(k=>k+': '+row[k]).join(' / ')):'all reported'
   const key=day+'|'+scope
   if(found.has(key))invalid()
   const metrics=Object.fromEntries(Object.entries(schema.metrics).map(([metric,col])=>[metric,value(row[col],METRICS[metric].unit)]))
   found.set(key,{date:day,scope,metrics})
  }
 }
 if(financial)for(const [key,v] of totals){const [day,scope]=key.split('|');if(v>BigInt(Number.MAX_SAFE_INTEGER)||v< -BigInt(Number.MAX_SAFE_INTEGER))invalid();found.set(key,{date:day,scope,metrics:{[kind]:Number(v)/1e6}})}
 const clean=[...found.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.scope.localeCompare(b.scope))
 const dates=clean.map(r=>r.date)
 return {kind,source,loadedAt,through:dates.at(-1)||null,firstDate:dates[0]||null,rows:clean,matching,skipped,unattributed}
}
export function parseVitalsReport(payload,{kind,scope='all reported',source='Play Developer Reporting API',loadedAt=new Date().toISOString()}={}){
 const name={crash:'userPerceivedCrashRate',anr:'userPerceivedAnrRate',startup:'slowStartRate'}[kind]
 if(!name||!Array.isArray(payload?.rows)||payload.rows.length>MAX_ROWS||payload.nextPageToken)invalid()
 const seen=new Set(),rows=[]
 for(const r of payload.rows){
  const t=r.startTime;if(!t||r.aggregationPeriod&&r.aggregationPeriod!=='DAILY')invalid()
  const day=date([String(t.year).padStart(4,'0'),String(t.month).padStart(2,'0'),String(t.day).padStart(2,'0')].join('-'))
  if(seen.has(day))invalid();seen.add(day)
  const v=r.metrics?.find(m=>m.metric===name)?.decimalValue?.value
  rows.push({date:day,scope:safeScope(scope),metrics:{[kind]:value(v,'ratio')}})
 }
 rows.sort((a,b)=>a.date.localeCompare(b.date))
 return {kind,source,loadedAt,through:rows.at(-1)?.date||null,firstDate:rows[0]?.date||null,rows,matching:rows.length,skipped:0,unattributed:0}
}

import {dailyGoldBrief} from '../src/utils/dailyPriceBrief.js'
// Preparation only: no production caller or scheduler. Dependencies isolate all external effects.
// Reservation is before transport. Ambiguous delivery consumes the daily slot, never auto-resend.
export async function dispatchDailyGold({enabled=false,snapshot,now=Date.now(),list,claim,readCurrent,send,record,maxRecipients=300,maxDurationMs=40000}){
 if(!enabled)return {state:'disabled',attempted:0,sent:0}
 const brief=dailyGoldBrief(snapshot,now)
 if(!brief)return {state:'no_fresh_price',attempted:0,sent:0}
 const started=Date.now()
 const rows=await list(Math.min(300,Math.max(0,maxRecipients))),seen=new Set(),report={state:'complete',attempted:0,sent:0,skipped:0,unconfirmed:0}
 for(const row of rows.slice(0,Math.min(300,maxRecipients))){
  if(Date.now()-started>=maxDurationMs){report.state='time_limited';break}
  if(!row?.uid||!row.token||row.dailyGoldOptIn!==true||seen.has(row.token)){report.skipped++;continue}
  seen.add(row.token)
  if(!await claim(row.uid,brief.day)){report.skipped++;continue}
  const current=await readCurrent(row.uid)
  if(current?.dailyGoldOptIn!==true||current.token!==row.token){report.skipped++;continue}
  report.attempted++
  let state='unconfirmed'
  try{const result=await send(row.token,brief);if(result?.ok){report.sent++;state='accepted'}else report.unconfirmed++}catch{report.unconfirmed++}
  await record(row.uid,brief.day,{state,observedAt:brief.observedAt}).catch(()=>{})
 }
 return report
}

export async function handleDailyGoldCron(req,res){
 const {dailyGoldEnabled,priceStorage}=await import('./_priceSubscriptions.js')
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='GET')return res.status(405).json({error:'method'})
 if(!process.env.CRON_SECRET||req.headers?.authorization!==`Bearer ${process.env.CRON_SECRET}`)return res.status(401).json({error:'auth'})
 if(!dailyGoldEnabled())return res.status(200).json({state:'disabled',attempted:0,sent:0})
 try{
  const {getSharedGold}=await import('./_localGold.js'),{fromFsDoc,getGoogleAccessToken,fcmMessage}=await import('./_firebaseAdmin.js')
  const gold=await getSharedGold();if(gold.stale||!gold.snapshot)return res.status(200).json({state:'no_fresh_price',attempted:0,sent:0})
  const store=await priceStorage(),access=await getGoogleAccessToken(store.sa,['https://www.googleapis.com/auth/firebase.messaging'])
  // Bounded pilot. No unbounded audience scan or deployment activation is implied.
  let truncated=false
  const report=await dispatchDailyGold({enabled:true,snapshot:gold.snapshot,list:async()=>{
   const r=await fetch(store.base+':runQuery',{method:'POST',headers:store.headers,signal:AbortSignal.timeout(6000),body:JSON.stringify({structuredQuery:{from:[{collectionId:'fcmTokens'}],where:{fieldFilter:{field:{fieldPath:'dailyGoldOptIn'},op:'EQUAL',value:{booleanValue:true}}},limit:301}})})
   if(!r.ok)throw Error('audience');const docs=(await r.json()).filter(row=>row.document).map(row=>({...fromFsDoc(row.document),uid:row.document.name.split('/').pop()}));truncated=docs.length>300;return docs
  },claim:async(uid,day)=>store.commit('internalPriceDeliveries/'+encodeURIComponent(uid+'_'+day),{state:'reserved',day,reservedAt:new Date().toISOString()},{exists:false}),readCurrent:async uid=>(await store.read('fcmTokens/'+encodeURIComponent(uid)))?.state,send:async(token,brief)=>{
   const message=fcmMessage(token,brief.title,brief.body,brief.data);message.message.android.ttl='3600s';message.message.webpush.headers.TTL='3600'
   return fetch(`https://fcm.googleapis.com/v1/projects/${store.sa.project_id}/messages:send`,{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(message),signal:AbortSignal.timeout(6000)})
  },record:async(uid,day,fields)=>store.commit('internalPriceDeliveries/'+encodeURIComponent(uid+'_'+day),fields,{exists:true})})
  return res.status(200).json({...report,truncated})
 }catch{return res.status(503).json({error:'daily_gold_unavailable'})}
}

import {dailyGoldBrief} from '../src/utils/dailyPriceBrief.js'
import { secretMatches } from '../server/_cronSecret.js'
// Preparation only: no production caller or scheduler. Dependencies isolate all external effects.
// Reservation is before transport. Ambiguous delivery consumes the daily slot, never auto-resend.
export const DAILY_GOLD_CAP=300
export async function dispatchDailyGold({enabled=false,snapshot,now=Date.now(),list,claim,readCurrent,send,record,maxRecipients=DAILY_GOLD_CAP,maxDurationMs=40000}){
 if(!enabled)return {state:'disabled',attempted:0,sent:0}
 const brief=dailyGoldBrief(snapshot,now)
 if(!brief)return {state:'no_fresh_price',attempted:0,sent:0}
 const started=Date.now()
 const rows=await list(Math.min(DAILY_GOLD_CAP,Math.max(0,maxRecipients))),seen=new Set(),report={state:'complete',attempted:0,sent:0,skipped:0,unconfirmed:0,processed:0}
 for(const row of rows.slice(0,Math.min(DAILY_GOLD_CAP,maxRecipients))){
  if(Date.now()-started>=maxDurationMs){report.state='time_limited';break}
  report.processed++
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

// Rotation: the audience is read in document-name order, at most cap+1 docs per run (the extra doc only detects "more remain").
// A one-document cursor remembers where the last run stopped, so users past the cap are served on later days instead of never.
// Read budget stays cap+1 audience reads, plus one cursor read and at most one cursor write per run.
export function audienceQuery({cursorName='',limit=DAILY_GOLD_CAP+1}={}){
 const q={from:[{collectionId:'fcmTokens'}],where:{fieldFilter:{field:{fieldPath:'dailyGoldOptIn'},op:'EQUAL',value:{booleanValue:true}}},orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit}
 if(cursorName)q.startAt={values:[{referenceValue:cursorName}],before:false}
 return {structuredQuery:q}
}
// Returns the cursor to store after a run, or null to leave it unchanged.
export function nextCursorName({listed,report,cap=DAILY_GOLD_CAP}){
 if(!Array.isArray(listed)||!report)return null
 const window=listed.slice(0,cap),processed=Math.min(Number(report.processed)||0,window.length)
 const more=listed.length>cap||processed<window.length
 if(!more)return ''
 if(processed<=0)return null
 return window[processed-1]?.docName||null
}

export async function handleDailyGoldCron(req,res){
 const {dailyGoldEnabled,priceStorage}=await import('./_priceSubscriptions.js')
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='GET')return res.status(405).json({error:'method'})
 if(!secretMatches(req.headers?.authorization,process.env.CRON_SECRET))return res.status(401).json({error:'auth'})
 if(!dailyGoldEnabled())return res.status(200).json({state:'disabled',attempted:0,sent:0})
 try{
  const {getSharedGold}=await import('./_localGold.js'),{fromFsDoc,getGoogleAccessToken,fcmMessage}=await import('./_firebaseAdmin.js')
  const gold=await getSharedGold();if(gold.stale||!gold.snapshot)return res.status(200).json({state:'no_fresh_price',attempted:0,sent:0})
  const store=await priceStorage(),access=await getGoogleAccessToken(store.sa,['https://www.googleapis.com/auth/firebase.messaging'])
  const cursorPath='internalFx/dailyGoldCursor'
  const cursorRow=await store.read(cursorPath).catch(()=>null)
  const cursorExists=Boolean(cursorRow)
  let listed=[],truncated=false
  const query=async(cursorName)=>{
   const r=await fetch(store.base+':runQuery',{method:'POST',headers:store.headers,signal:AbortSignal.timeout(6000),body:JSON.stringify(audienceQuery({cursorName}))})
   if(!r.ok)throw Error('audience')
   return (await r.json()).filter(row=>row.document).map(row=>({...fromFsDoc(row.document),uid:row.document.name.split('/').pop(),docName:row.document.name}))
  }
  const report=await dispatchDailyGold({enabled:true,snapshot:gold.snapshot,list:async()=>{
   const cursorName=typeof cursorRow?.state?.lastDocName==='string'?cursorRow.state.lastDocName:''
   let docs=await query(cursorName)
   if(!docs.length&&cursorName)docs=await query('')
   listed=docs;truncated=docs.length>DAILY_GOLD_CAP;return docs
  },claim:async(uid,day)=>store.commit('internalPriceDeliveries/'+encodeURIComponent(uid+'_'+day),{state:'reserved',day,reservedAt:new Date().toISOString()},{exists:false}),readCurrent:async uid=>(await store.read('fcmTokens/'+encodeURIComponent(uid)))?.state,send:async(token,brief)=>{
   const message=fcmMessage(token,brief.title,brief.body,brief.data);message.message.android.ttl='3600s';message.message.webpush.headers.TTL='3600'
   return fetch(`https://fcm.googleapis.com/v1/projects/${store.sa.project_id}/messages:send`,{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(message),signal:AbortSignal.timeout(6000)})
  },record:async(uid,day,fields)=>store.commit('internalPriceDeliveries/'+encodeURIComponent(uid+'_'+day),fields,{exists:true})})
  const next=nextCursorName({listed,report})
  const current=typeof cursorRow?.state?.lastDocName==='string'?cursorRow.state.lastDocName:''
  if(next!==null&&(next!==current||!cursorExists)){
   await store.commit(cursorPath,{lastDocName:next,updatedAt:new Date().toISOString()},cursorExists?{exists:true}:{exists:false}).catch(()=>{})
  }
  // truncated:true means more opted-in users remain; they are served on the next runs, in rotation, not skipped forever.
  return res.status(200).json({...report,truncated,rotating:truncated||Boolean(current)})
 }catch{return res.status(503).json({error:'daily_gold_unavailable', code:'daily_gold_unavailable'})}
}

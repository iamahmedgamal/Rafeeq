import {fromFsDoc,getGoogleAccessToken,getServiceAccount,partialUpdateWrite,verifyUserToken} from './_firebaseAdmin.js'
export const dailyGoldEnabled=()=>process.env.RAFEEQ_DAILY_GOLD_ENABLED==='true'
export async function priceStorage(){
 const sa=getServiceAccount();if(!sa)throw Error('configuration')
 const token=await getGoogleAccessToken(sa,['https://www.googleapis.com/auth/datastore']),root=`projects/${sa.project_id}/databases/(default)/documents`,base='https://firestore.googleapis.com/v1/'+root,headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
 const read=async path=>{const r=await fetch(base+'/'+path,{headers,signal:AbortSignal.timeout(6000)});if(r.status===404)return null;if(!r.ok)throw Error('storage');const doc=await r.json();return {state:fromFsDoc(doc),version:doc.updateTime}}
 const commit=async(path,fields,condition)=>{const r=await fetch(base+':commit',{method:'POST',headers,signal:AbortSignal.timeout(6000),body:JSON.stringify({writes:[partialUpdateWrite(root+'/'+path,fields,condition)]})});if(r.status===409||r.status===412)return false;if(!r.ok)throw Error('storage');return true}
 return {sa,base,headers,read,commit}
}
export async function handlePriceSubscriptions(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'method'})
 if(Object.keys(req.query||{}).some(key=>key!=='action'))return res.status(400).json({error:'request'})
 try{
  const user=await verifyUserToken(req);if(!user?.uid)return res.status(401).json({error:'auth'})
  const store=await priceStorage(),path='fcmTokens/'+encodeURIComponent(user.uid),row=await store.read(path)
  if(req.method==='GET')return res.status(200).json({available:dailyGoldEnabled(),enabled:row?.state?.dailyGoldOptIn===true})
  if(typeof req.body?.enabled!=='boolean'||Object.keys(req.body).some(key=>key!=='enabled'))return res.status(400).json({error:'request'})
  if(req.body.enabled&&!dailyGoldEnabled())return res.status(409).json({error:'not_active'})
  if(!row?.state?.token)return res.status(409).json({error:'device_not_bound'})
  if(!await store.commit(path,{dailyGoldOptIn:req.body.enabled,dailyGoldOptInAt:new Date().toISOString()},{updateTime:row.version}))return res.status(409).json({error:'changed_retry'})
  return res.status(200).json({available:dailyGoldEnabled(),enabled:req.body.enabled})
 }catch{return res.status(503).json({error:'unavailable', code:'price_subscriptions_unavailable'})}
}

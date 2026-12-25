import {prepareLocalGold,validLocalGold} from '../src/utils/localGoldPreparation.js'
import {fromFsDoc,getGoogleAccessToken,getServiceAccount,partialUpdateWrite,verifyUserToken} from './_firebaseAdmin.js'
export const GOLD_FEED_URL='https://getdaleelak.com/api/v1/feed.json?asset=gold-24k,gold-21k,gold-18k,gold-pound'
export const GOLD_REFRESH_MS=3600000
let pending=null
// lastSuccessMs is when OUR last successful refresh ran; UIs key staleness off it, never off the provider timestamp.
const result=(snapshot,now,stale,retryAtMs,lastSuccessMs=null,detail=null)=>({snapshot:validLocalGold(snapshot,now)?snapshot:null,stale,retryAtMs:Number.isFinite(retryAtMs)?retryAtMs:null,lastSuccessMs:Number.isFinite(lastSuccessMs)?lastSuccessMs:null,...(detail?{detail}:{})})
// CAS reserves the hourly slot durably before calling the public API, including failures.
export async function refreshSharedGold({read,reserve,finish,upstream,now=Date.now()}) {
 const row=await read(),state=row?.state||{}
 const last=state.lastAttemptMs,retry=state.retryAtMs
 if((last!==undefined&&(!Number.isFinite(last)||last>now+300000))||(retry!==undefined&&!Number.isFinite(retry)))return result(null,now,true,null)
 const next=Math.max((last||0)+GOLD_REFRESH_MS,retry||0)
 if(now<next)return result(state.snapshot,now,!validLocalGold(state.snapshot,now)||state.lastSuccessMs!==last,next,state.lastSuccessMs)
 const version=await reserve(row,{lastAttemptMs:now,retryAtMs:now+GOLD_REFRESH_MS})
 if(!version){const winner=(await read())?.state||{};return result(winner.snapshot,now,true,winner.retryAtMs,winner.lastSuccessMs)}
 let retryAtMs=now+GOLD_REFRESH_MS
 try {
  const response=await upstream()
  if(response.status===429){const seconds=Number(response.retryAfter),until=Number.isFinite(seconds)&&seconds>=0?now+seconds*1000:Date.parse(response.retryAfter);if(Number.isFinite(until))retryAtMs=Math.max(retryAtMs,until)}
  const snapshot=response.ok?prepareLocalGold(response.body,now):null
  if(!snapshot)throw Error('unavailable')
  if(!await finish(version,{snapshot,retryAtMs,lastSuccessMs:now}))throw Error('storage')
  return result(snapshot,now,false,retryAtMs,now)
 }catch(error){console.error('gold_refresh_failed',String(error?.message||error).slice(0,80));if(retryAtMs>now+GOLD_REFRESH_MS)await finish(version,{retryAtMs}).catch(()=>false);const detail=String(error?.message||error).replace(/[^A-Za-z0-9_ :.-]/g,'').slice(0,40);return result(state.snapshot,now,true,retryAtMs,state.lastSuccessMs,detail)}
}
// Same fix as _exchangeRates: name the operation and the status, so 'storage' alone never reaches the log.
const fsFail = (op, r) => { throw Error(`storage ${op} ${r.status}`) }
async function goldStorageDependencies() {
  const account = getServiceAccount()
  if (!account) throw Error('configuration')
  const token = await getGoogleAccessToken(account, ['https://www.googleapis.com/auth/datastore'])
  const root = `projects/${account.project_id}/databases/(default)/documents`
  const base = 'https://firestore.googleapis.com/v1/' + root
  const name = root + '/internalFx/daleelakGold'
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
  const commit = async (fields, precondition) => {
    const r = await fetch(base + ':commit', { method: 'POST', headers, signal: AbortSignal.timeout(6000), body: JSON.stringify({ writes: [partialUpdateWrite(name, fields, precondition)] }) })
    if (r.status === 409 || r.status === 412) return null
    if (!r.ok) fsFail('commit', r)
    const result = await r.json()
    return result.writeResults?.[0]?.updateTime || null
  }
  return {
    read: async () => {
      const r = await fetch(base + '/internalFx/daleelakGold', { headers, signal: AbortSignal.timeout(6000) })
      if (r.status === 404) return null
      if (!r.ok) fsFail('read', r)
      const doc = await r.json()
      if (!doc.updateTime) throw Error('storage read no updateTime')
      return { state: fromFsDoc(doc), version: doc.updateTime }
    },
    reserve: (row, fields) => commit(fields, row ? { updateTime: row.version } : { exists: false }),
    finish: async (version, fields) => Boolean(await commit(fields, { updateTime: version })),
    upstream: async () => {
      const r = await fetch(GOLD_FEED_URL, {headers:{Accept:'application/json'}, signal:AbortSignal.timeout(8000)})
      return {ok:r.ok,status:r.status,retryAfter:r.headers.get('retry-after'),body:r.ok?await r.json():null}
    }
  }
}

// Short in-memory reuse: the shared snapshot refreshes hourly, so repeat requests within ten minutes on the same
// isolate need no Firestore read. Only a fresh, non-stale snapshot is reused; errors are never cached.
let goldMemory=null
export const GOLD_MEMORY_MS=600000
export async function getSharedGold(now=Date.now){
 if(goldMemory&&now()<goldMemory.until)return goldMemory.value
 if(!pending)pending=goldStorageDependencies().then(deps=>refreshSharedGold(deps)).then(value=>{if(value?.snapshot&&!value.stale)goldMemory={value,until:now()+GOLD_MEMORY_MS};return value}).finally(()=>{pending=null})
 return pending
}
export function resetGoldMemory(){goldMemory=null}

export async function handleLocalGold(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='GET')return res.status(405).json({error:'method'})
 if(Object.keys(req.query||{}).some(key=>key!=='action')||req.query?.action!=='local_gold_v1')return res.status(400).json({error:'request'})
 try{
  const user=await verifyUserToken(req)
  if(!user?.uid)return res.status(401).json({error:'auth'})
  const value=await getSharedGold()
  return res.status(value.snapshot?200:503).json(value)
 }catch{return res.status(503).json({error:'gold_unavailable', code:'gold_unavailable'})}
}

// Only counts: no identity, auth token, train, location or report body.
export const PILOT_LIMIT=2000, CLEANUP_LIMIT=96
const HOUR=3_600_000, MINUTE=60_000
export const emptyState=()=>({lastMs:0,heartbeatMs:0,pilot:{},cleanup:{},lastCleanupAttemptMs:0,pending:null})
function reserve(state,field,max,now){
  const hour=Math.floor(now/HOUR)
  const bins=Object.fromEntries(Object.entries(state[field]).filter(([key,count])=>{
    const n=Number(key)
    if(!Number.isSafeInteger(n)||n<0||n>hour||!Number.isSafeInteger(count)||count<1||count>PILOT_LIMIT)throw Error('invalid gate state')
    return n>=hour-24 // conservative: keep partial 25th bucket, hard cap over ANY 24h
  }))
  if(Object.values(bins).reduce((a,b)=>a+b,0)>=max)return null
  bins[hour]=(bins[hour]||0)+1
  return {...state,[field]:bins,lastMs:now}
}
export function gateDecision(original,action,now,ticket=''){
  if(!Number.isSafeInteger(now)||now<=0||!Number.isSafeInteger(original.lastMs)||now<original.lastMs||
     !Number.isSafeInteger(original.heartbeatMs)||original.heartbeatMs>now)return {ok:false,code:'clock'}
  if(action==='pilot'){
    if(!original.heartbeatMs||now-original.heartbeatMs>=30*MINUTE)return {ok:false,code:'cleanup_stale'}
    const state=reserve(original,'pilot',PILOT_LIMIT,now)
    return state?{ok:true,state}:{ok:false,code:'limit'}
  }
  if(action==='cleanup'){
    if(!Number.isSafeInteger(original.lastCleanupAttemptMs)||original.lastCleanupAttemptMs>now||
       original.lastCleanupAttemptMs&&now-original.lastCleanupAttemptMs<10*MINUTE)return {ok:false,code:'limit'}
    if(!/^[a-f0-9-]{36}$/.test(ticket))return {ok:false,code:'ticket'}
    const state=reserve(original,'cleanup',CLEANUP_LIMIT,now)
    // A cleanup in progress or failed closes admissions until a genuine completed sweep.
    return state?{ok:true,ticket,state:{...state,heartbeatMs:0,lastCleanupAttemptMs:now,pending:{ticket,at:now}}}:{ok:false,code:'limit'}
  }
  if(action==='cleanup_ok'){
    const p=original.pending
    if(!p||p.ticket!==ticket||!Number.isSafeInteger(p.at)||p.at>now||now-p.at>5*MINUTE)return {ok:false,code:'ticket'}
    return {ok:true,state:{...original,lastMs:now,heartbeatMs:now,pending:null}}
  }
  return {ok:false,code:'bad_request'}
}

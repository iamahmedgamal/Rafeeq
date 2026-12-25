// Explicit Pages binding. Never fall back to an isolate counter or Firestore if the binding fails.
export function trainCrowdGate(binding){
  if(!binding||typeof binding.idFromName!=='function'||typeof binding.get!=='function')return null
  async function call(path,ticket){
    try{
      const stub=binding.get(binding.idFromName('train-crowd-beta-global-v1'))
      const r=await stub.fetch('https://train-crowd-gate.invalid'+path,{method:'POST',
        ...(ticket?{headers:{'x-cleanup-ticket':ticket}}:{})})
      const result=await r.json()
      return {ok:r.ok&&result.ok===true,code:r.status===429?'limit':'unavailable',
        ticket:typeof result.ticket==='string'&&/^[a-f0-9-]{36}$/.test(result.ticket)?result.ticket:null}
    }catch{return {ok:false,code:'unavailable',ticket:null}}
  }
  return {pilot:()=>call('/pilot'),cleanup:()=>call('/cleanup'),cleanupOk:ticket=>call('/cleanup-ok',ticket)}
}

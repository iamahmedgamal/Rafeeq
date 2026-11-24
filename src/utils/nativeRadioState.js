// Bounded recovery for lost native radio events. Command acceptance is not playback proof.
export async function reconcileNativeRadio({readState,isCurrent,onState,onSample=()=>{},timeoutMs=25000,intervalMs=1000,readTimeoutMs=1500,now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),bound=(promise,ms)=>new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),ms);Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value)},()=>{clearTimeout(timer);resolve(null)})})}) {
 const deadline=now()+timeoutMs
 while(isCurrent()&&now()<deadline){
  const result=await bound(Promise.resolve().then(readState),Math.min(readTimeoutMs,deadline-now()))
  if(!isCurrent())return 'cancelled'
  if(result)onSample(result)
  const state=result?.state
  if(['playing','failed','paused'].includes(state)){onState(result);return state}
  await sleep(Math.max(0,Math.min(intervalMs,deadline-now())))
 }
 return isCurrent()?'unconfirmed':'cancelled'
}

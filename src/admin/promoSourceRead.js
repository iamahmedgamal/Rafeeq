import {readAdminSource} from './sourceStatus.js'
// Timing out a UI read does not cancel the SDK transport. Late values are ignored.
export async function readPromoSource(read,timeout=12000){
 const result=await readAdminSource(read,timeout)
 if(result.state!=='ready'&&result.state!=='empty')throw Object.assign(new Error('Promo source unavailable'),{state:result.state})
 return result.value
}

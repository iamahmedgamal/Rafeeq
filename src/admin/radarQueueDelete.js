import {sameService} from './serviceEditor.js'
export async function commitRadarQueueDelete({transaction,ref,auditRef,expected,actor,timestamp}){
 const current=await transaction.get(ref)
 if(!current.exists()||!sameService(current.data(),expected)||current.data().knowledgeCandidate)throw Error('النتيجة اتغيرت أو اتشالت. ألغِ التأكيد وحدّث الطابور قبل المحاولة.')
 transaction.delete(ref)
 transaction.set(auditRef,{action:'radar_queue_remove',target:ref.id,before:expected,by:actor,ts:timestamp})
}

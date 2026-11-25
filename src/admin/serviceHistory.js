import {validServiceRequestCases} from '../utils/serviceRequestCases.js'
import {sameService,validServiceEditorRow} from './serviceEditor.js'
export function serviceHistoryEntry({serviceId,before,after,action,by,archivedAt}){
 if(!serviceId||!['save','delete','restore'].includes(action)||!validServiceEditorRow(before)||!validServiceEditorRow(after))throw Error('Invalid service history')
 return {schemaVersion:1,serviceId,before:before??null,after:after??null,action,by,archivedAt}
}
export function serviceRestoreSnapshot(entry){
 if(entry?.schemaVersion!==1||!Object.hasOwn(entry,'before')||!validServiceEditorRow(entry.before))throw Error('النسخة دي مش مدعومة للاستعادة من هنا. السجل محفوظ بدون تغيير.')
 return entry.before
}
// All reads precede writes. History collision or stale source aborts the entire operation.
export async function commitServiceChange({transaction,currentRef,versionRef,auditRef,expected,after,action,actor,timestamp,restoreSourceRef,restoreSource}){
 const current=await transaction.get(currentRef),version=await transaction.get(versionRef)
 if(restoreSourceRef){const source=await transaction.get(restoreSourceRef);if(!source.exists()||source.data().serviceId!==currentRef.id||!sameService(source.data(),restoreSource))throw Error('النسخة التاريخية اتغيّرت. أغلق المراجعة وأعد تحميل السجل.')}
 const before=current.exists()?current.data():null
 if(!sameService(before,expected))throw Error('السجل اتغيّر من نسخة تانية. ألغِ المراجعة وحدّث البيانات، وبعدها اختار السجل من جديد. مسودتك لسه موجودة.')
 if(version.exists())throw Error('تعذر إنشاء نسخة تاريخية جديدة. لم يتم تغيير الخدمة.')
 if(after&&Object.hasOwn(after,'requestCases')&&!validServiceRequestCases(after.requestCases,currentRef.id))throw Error('بنية حالات الخدمة غير صالحة. لم يتم تغيير الخدمة.')
 const history=serviceHistoryEntry({serviceId:currentRef.id,before,after,action,by:actor,archivedAt:timestamp})
 if(after===null)transaction.delete(currentRef)
 else transaction.set(currentRef,after)
 transaction.set(versionRef,history)
 transaction.set(auditRef,{action:action==='restore'?'service_restore':action==='delete'?'service_override_remove':'service_edit',target:currentRef.id,versionId:versionRef.id,detail:after?.name||before?.name||currentRef.id,by:actor,ts:timestamp})
 return history
}

import {sameService} from './serviceEditor.js'
export function validTransportSnapshot(value){return value===null||!!value&&typeof value==='object'&&!Array.isArray(value)}
export function transportRestoreSnapshot(entry){if(entry?.schemaVersion!==1||!validTransportSnapshot(entry.before)||!Object.hasOwn(entry,'before'))throw Error('النسخة غير مدعومة للاستعادة، ومفيش تغيير حصل.');return entry.before}
export async function commitTransportChange({transaction,ref,versionRef,auditRef,expected,after,actor,timestamp,collectionName,action='save',restoreRef,restoreSource}){
 if(!['transitData','intercityData'].includes(collectionName))throw Error('نوع سجل غير مدعوم.')
 const fresh=await transaction.get(ref),version=await transaction.get(versionRef),before=fresh.exists()?fresh.data():null
 if(restoreRef){const source=await transaction.get(restoreRef);if(!source.exists()||!sameService(source.data(),restoreSource)||source.data().targetKey!==collectionName+':'+ref.id)throw Error('النسخة التاريخية اتغيرت. أعد فتح السجل.')}
 if(!validTransportSnapshot(before)||!validTransportSnapshot(after)||!sameService(before,expected))throw Error('السجل اتغيرت أو شكلها غير مدعوم. ألغِ المراجعة وأعد القراءة.')
 if(version.exists())throw Error('تعذر إنشاء نسخة تاريخية جديدة. مفيش تغيير حصل.')
 if(after===null)transaction.delete(ref);else transaction.set(ref,after)
 transaction.set(versionRef,{schemaVersion:1,targetKey:collectionName+':'+ref.id,before,after,action,by:actor,archivedAt:timestamp})
 transaction.set(auditRef,{action:action==='restore'?'transport_catalog_restore':action==='delete'?'transport_catalog_remove':'transport_catalog_edit',target:ref.id,collection:collectionName,before,after,versionId:versionRef.id,by:actor,ts:timestamp})
}

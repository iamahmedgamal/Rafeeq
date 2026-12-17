const T=(lang,ar,en)=>lang==='en'?en:ar
import {sameService} from './serviceEditor.js'
export function validTransportSnapshot(value){return value===null||!!value&&typeof value==='object'&&!Array.isArray(value)}
export function transportRestoreSnapshot(entry,lang='ar'){if(entry?.schemaVersion!==1||!validTransportSnapshot(entry.before)||!Object.hasOwn(entry,'before'))throw Error(T(lang,'النسخة غير مدعومة للاستعادة، ومفيش تغيير حصل.','Version unsupported for restore, and no change happened.'));return entry.before}
export async function commitTransportChange({transaction,ref,versionRef,auditRef,expected,after,actor,timestamp,collectionName,action='save',restoreRef,restoreSource,lang='ar'}){
 if(!['transitData','intercityData'].includes(collectionName))throw Error(T(lang,'نوع سجل غير مدعوم.','Unsupported record type.'))
 const fresh=await transaction.get(ref),version=await transaction.get(versionRef),before=fresh.exists()?fresh.data():null
 if(restoreRef){const source=await transaction.get(restoreRef);if(!source.exists()||!sameService(source.data(),restoreSource)||source.data().targetKey!==collectionName+':'+ref.id)throw Error(T(lang,'النسخة التاريخية اتغيرت. أعد فتح السجل.','Historical version changed. Reopen record.'))}
 if(!validTransportSnapshot(before)||!validTransportSnapshot(after)||!sameService(before,expected))throw Error(T(lang,'السجل اتغيرت أو شكلها غير مدعوم. ألغِ المراجعة وأعد القراءة.','Record changed or shape unsupported. Cancel review and re-read.'))
 if(version.exists())throw Error(T(lang,'تعذر إنشاء نسخة تاريخية جديدة. مفيش تغيير حصل.','Could not create new historical version. No change happened.'))
 if(after===null)transaction.delete(ref);else transaction.set(ref,after)
 transaction.set(versionRef,{schemaVersion:1,targetKey:collectionName+':'+ref.id,before,after,action,by:actor,archivedAt:timestamp})
 transaction.set(auditRef,{action:action==='restore'?'transport_catalog_restore':action==='delete'?'transport_catalog_remove':'transport_catalog_edit',target:ref.id,collection:collectionName,before,after,versionId:versionRef.id,by:actor,ts:timestamp})
}

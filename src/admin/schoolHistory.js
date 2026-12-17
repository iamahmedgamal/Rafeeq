const T=(lang,ar,en)=>lang==='en'?en:ar
import {sameService} from './serviceEditor.js'
export function validSchoolSnapshot(value){return value===null||!!value&&typeof value==='object'&&!Array.isArray(value)}
export function schoolRestoreSnapshot(entry,lang='ar'){if(entry?.schemaVersion!==1||!validSchoolSnapshot(entry.before)||!Object.hasOwn(entry,'before'))throw Error(T(lang,'النسخة غير مدعومة للاستعادة، ومفيش تغيير حصل.','Version unsupported for restore, and no change happened.'));return entry.before}
export async function commitSchoolChange({transaction,ref,versionRef,auditRef,expected,after,actor,timestamp,action='save',restoreRef,restoreSource,lang='ar'}){
 const fresh=await transaction.get(ref),version=await transaction.get(versionRef),before=fresh.exists()?fresh.data():null
 if(restoreRef){const source=await transaction.get(restoreRef);if(!source.exists()||!sameService(source.data(),restoreSource)||source.data().schoolId!==ref.id)throw Error(T(lang,'النسخة التاريخية اتغيرت. أعد فتح السجل.','Historical version changed. Reopen record.'))}
 if(!validSchoolSnapshot(before)||!validSchoolSnapshot(after)||!sameService(before,expected))throw Error(T(lang,'المدرسة اتغيرت أو شكلها غير مدعوم. ألغِ المراجعة وأعد القراءة.','School changed or shape unsupported. Cancel review and re-read.'))
 if(version.exists())throw Error(T(lang,'تعذر إنشاء نسخة تاريخية جديدة. مفيش تغيير حصل.','Could not create new historical version. No change happened.'))
 if(after===null)transaction.delete(ref);else transaction.set(ref,after)
 transaction.set(versionRef,{schemaVersion:1,schoolId:ref.id,before,after,action,by:actor,archivedAt:timestamp})
 transaction.set(auditRef,{action:action==='restore'?'school_directory_restore':action==='delete'?'school_override_remove':'school_directory_edit',target:ref.id,versionId:versionRef.id,by:actor,ts:timestamp})
}

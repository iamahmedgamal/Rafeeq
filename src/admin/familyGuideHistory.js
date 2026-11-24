import {sameService} from './serviceEditor.js'
export function validFamilyGuideSnapshot(value){return value===null||!!value&&typeof value==='object'&&!Array.isArray(value)}
export function familyGuideRestoreSnapshot(entry){if(entry?.schemaVersion!==1||!validFamilyGuideSnapshot(entry.before)||!Object.hasOwn(entry,'before'))throw Error('النسخة غير مدعومة للاستعادة، ومفيش تغيير حصل.');return entry.before}
export async function commitFamilyGuideChange({transaction,ref,versionRef,auditRef,expected,after,actor,timestamp,action='save',restoreRef,restoreSource}){
 const fresh=await transaction.get(ref),version=await transaction.get(versionRef),before=fresh.exists()?fresh.data():null
 if(restoreRef){const source=await transaction.get(restoreRef);if(!source.exists()||!sameService(source.data(),restoreSource)||source.data().guideId!==ref.id)throw Error('النسخة التاريخية اتغيرت. أعد فتح السجل.')}
 if(!validFamilyGuideSnapshot(before)||!validFamilyGuideSnapshot(after)||!sameService(before,expected))throw Error('الإرشاد اتغيرت أو شكلها غير مدعوم. ألغِ المراجعة وأعد القراءة.')
 if(version.exists())throw Error('تعذر إنشاء نسخة تاريخية جديدة. مفيش تغيير حصل.')
 if(after===null)transaction.delete(ref);else transaction.set(ref,after)
 transaction.set(versionRef,{schemaVersion:1,guideId:ref.id,before,after,action,by:actor,archivedAt:timestamp})
 transaction.set(auditRef,{action:action==='restore'?'family_guide_restore':action==='delete'?'family_guide_remove':before===null?'family_guide_create':'family_guide_edit',target:ref.id,versionId:versionRef.id,before,after,by:actor,ts:timestamp})
}

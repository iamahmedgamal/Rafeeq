const T=(lang,ar,en)=>lang==='en'?en:ar
import {sameService} from './serviceEditor.js'
import {isValidHttpsUrl} from '../utils/dataValidation.js'
export function radarServiceAfter(live,record,changeId,actor,lang='ar'){
 if(!live||typeof record.newInfo!=='string'||!record.newInfo.trim()||!isValidHttpsUrl(record.officialSourceUrl))throw Error(T(lang,'راجع الخدمة ونص التحديث ورابط المصدر HTTPS قبل النشر.','Review service, update text and HTTPS source link before publishing.'))
 // This operation publishes a note, not a structured fee/document replacement or field verification.
 return {...live,lastChangeNote:record.userExplanation||record.newInfo,radarNote:{text:record.userExplanation||record.newInfo,sourceUrl:record.officialSourceUrl,verification:'unconfirmed'},reviewedBy:actor,radarChangeId:changeId}
}
// A decision a staff member makes is worth the reason behind it: «rejected» with no words leaves the next reader
// guessing why a change was turned down. The reason is optional, kept on the change and in the audit row with the
// decision, and never invented — an empty box writes nothing.
export const RADAR_DECISION_REASON_MAX = 300
export async function commitRadarDecision({transaction,changeRef,serviceRef,versionRef,auditRef,expectedChange,expectedService,effectiveService,status,actor,timestamp,at,reason='',lang='ar'}){
 const why=typeof reason==='string'?reason.trim():''
 if(why.length>RADAR_DECISION_REASON_MAX)throw Error(T(lang,`سبب القرار أطول من ${RADAR_DECISION_REASON_MAX} حرف.`,`Decision reason is longer than ${RADAR_DECISION_REASON_MAX} characters.`))
 const current=await transaction.get(changeRef)
 if(!current.exists()||!sameService(current.data(),expectedChange)||['approved','published','rejected','rolled_back'].includes(current.data().reviewStatus))throw Error(T(lang,'التغيير اتغير أو اتراجع. ألغِ المراجعة وحدّث القائمة.','Change changed or was reviewed. Cancel review and refresh list.'))
 let after
 if(status==='approved'){
  const service=await transaction.get(serviceRef),version=await transaction.get(versionRef)
  if(!sameService(service.exists()?service.data():null,expectedService)||version.exists())throw Error(T(lang,'الخدمة اتغيرت بعد فتح المراجعة. ألغِ المراجعة وافتحها تاني.','Service changed after opening review. Cancel review and reopen it.'))
  after=radarServiceAfter(effectiveService,expectedChange,changeRef.id,actor,lang)
 }
 if(!['approved','rejected','needs_verification'].includes(status))throw Error(T(lang,'قرار غير مدعوم.','Unsupported decision.'))
 if(after){transaction.set(versionRef,{schemaVersion:2,serviceId:serviceRef.id,serviceName:effectiveService.name||'',radarChangeId:changeRef.id,snapshot:effectiveService,previousCloud:expectedService,after,archivedAt:timestamp,by:actor});transaction.set(serviceRef,after)}
 transaction.update(changeRef,{reviewStatus:status,workflowStage:status,reviewerEmail:actor,...(why?{reviewReason:why}:{}),approvalHistory:[...(Array.isArray(expectedChange.approvalHistory)?expectedChange.approvalHistory:[]),{status,by:actor,at,...(why?{reason:why}:{})}]})
 transaction.set(auditRef,{action:'radar_decide',target:changeRef.id,status,before:expectedChange,by:actor,ts:timestamp,...(why?{reason:why}:{})})
}
export async function commitRadarRollback({transaction,serviceRef,changeRef,versionRef,auditRef,expectedVersion,expectedService,expectedChange,actor,timestamp,lang='ar'}){
 const version=await transaction.get(versionRef),service=await transaction.get(serviceRef),change=await transaction.get(changeRef)
 if(!version.exists()||!sameService(version.data(),expectedVersion)||expectedVersion.schemaVersion!==2||!expectedVersion.after||!Object.hasOwn(expectedVersion,'previousCloud'))throw Error(T(lang,'النسخة القديمة مش مدعومة للاسترجاع الآمن أو اتغيرت. استخدم محرر الخدمة ومراجعة الحقول.','Old version not supported for safe rollback or changed. Use service editor and field review.'))
 if(!service.exists()||!sameService(service.data(),expectedService)||!sameService(service.data(),expectedVersion.after)||!change.exists()||!sameService(change.data(),expectedChange)||change.data().reviewStatus!=='approved')throw Error(T(lang,'الخدمة أو قرار التحديث اتغير بعد النشر. الاسترجاع موقوف لحماية التعديلات الأحدث.','Service or update decision changed after publishing. Rollback stopped to protect newer edits.'))
 if(expectedVersion.previousCloud===null)transaction.delete(serviceRef)
 else transaction.set(serviceRef,expectedVersion.previousCloud)
 transaction.update(changeRef,{reviewStatus:'rolled_back',workflowStage:'rolled_back'})
 transaction.set(auditRef,{action:'radar_rollback',target:serviceRef.id,versionId:versionRef.id,before:expectedService,after:expectedVersion.previousCloud,by:actor,ts:timestamp})
}

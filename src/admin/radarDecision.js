import {sameService} from './serviceEditor.js'
import {isValidHttpsUrl} from '../utils/dataValidation.js'
export function radarServiceAfter(live,record,changeId,actor){
 if(!live||typeof record.newInfo!=='string'||!record.newInfo.trim()||!isValidHttpsUrl(record.officialSourceUrl))throw Error('راجع الخدمة ونص التحديث ورابط المصدر HTTPS قبل النشر.')
 // This operation publishes a note, not a structured fee/document replacement or field verification.
 return {...live,lastChangeNote:record.userExplanation||record.newInfo,radarNote:{text:record.userExplanation||record.newInfo,sourceUrl:record.officialSourceUrl,verification:'unconfirmed'},reviewedBy:actor,radarChangeId:changeId}
}
// A decision a staff member makes is worth the reason behind it: «rejected» with no words leaves the next reader
// guessing why a change was turned down. The reason is optional, kept on the change and in the audit row with the
// decision, and never invented — an empty box writes nothing.
export const RADAR_DECISION_REASON_MAX = 300
export async function commitRadarDecision({transaction,changeRef,serviceRef,versionRef,auditRef,expectedChange,expectedService,effectiveService,status,actor,timestamp,at,reason=''}){
 const why=typeof reason==='string'?reason.trim():''
 if(why.length>RADAR_DECISION_REASON_MAX)throw Error(`سبب القرار أطول من ${RADAR_DECISION_REASON_MAX} حرف.`)
 const current=await transaction.get(changeRef)
 if(!current.exists()||!sameService(current.data(),expectedChange)||['approved','published','rejected','rolled_back'].includes(current.data().reviewStatus))throw Error('التغيير اتغير أو اتراجع. ألغِ المراجعة وحدّث القائمة.')
 let after
 if(status==='approved'){
  const service=await transaction.get(serviceRef),version=await transaction.get(versionRef)
  if(!sameService(service.exists()?service.data():null,expectedService)||version.exists())throw Error('الخدمة اتغيرت بعد فتح المراجعة. ألغِ المراجعة وافتحها تاني.')
  after=radarServiceAfter(effectiveService,expectedChange,changeRef.id,actor)
 }
 if(!['approved','rejected','needs_verification'].includes(status))throw Error('قرار غير مدعوم.')
 if(after){transaction.set(versionRef,{schemaVersion:2,serviceId:serviceRef.id,serviceName:effectiveService.name||'',radarChangeId:changeRef.id,snapshot:effectiveService,previousCloud:expectedService,after,archivedAt:timestamp,by:actor});transaction.set(serviceRef,after)}
 transaction.update(changeRef,{reviewStatus:status,workflowStage:status,reviewerEmail:actor,...(why?{reviewReason:why}:{}),approvalHistory:[...(Array.isArray(expectedChange.approvalHistory)?expectedChange.approvalHistory:[]),{status,by:actor,at,...(why?{reason:why}:{})}]})
 transaction.set(auditRef,{action:'radar_decide',target:changeRef.id,status,before:expectedChange,by:actor,ts:timestamp,...(why?{reason:why}:{})})
}
export async function commitRadarRollback({transaction,serviceRef,changeRef,versionRef,auditRef,expectedVersion,expectedService,expectedChange,actor,timestamp}){
 const version=await transaction.get(versionRef),service=await transaction.get(serviceRef),change=await transaction.get(changeRef)
 if(!version.exists()||!sameService(version.data(),expectedVersion)||expectedVersion.schemaVersion!==2||!expectedVersion.after||!Object.hasOwn(expectedVersion,'previousCloud'))throw Error('النسخة القديمة مش مدعومة للاسترجاع الآمن أو اتغيرت. استخدم محرر الخدمة ومراجعة الحقول.')
 if(!service.exists()||!sameService(service.data(),expectedService)||!sameService(service.data(),expectedVersion.after)||!change.exists()||!sameService(change.data(),expectedChange)||change.data().reviewStatus!=='approved')throw Error('الخدمة أو قرار التحديث اتغير بعد النشر. الاسترجاع موقوف لحماية التعديلات الأحدث.')
 if(expectedVersion.previousCloud===null)transaction.delete(serviceRef)
 else transaction.set(serviceRef,expectedVersion.previousCloud)
 transaction.update(changeRef,{reviewStatus:'rolled_back',workflowStage:'rolled_back'})
 transaction.set(auditRef,{action:'radar_rollback',target:serviceRef.id,versionId:versionRef.id,before:expectedService,after:expectedVersion.previousCloud,by:actor,ts:timestamp})
}

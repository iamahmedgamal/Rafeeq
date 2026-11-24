import {releaseFormError} from './releaseMetrics.js'
export const RELEASE_FIELDS=['latestVersion','latestBuild','apkUrl','apkSha256','updateMode','minSupportedBuild','showWhatsNew','releaseNotesAr','releaseNotesEn']
export const releaseSnapshot=value=>Object.fromEntries(RELEASE_FIELDS.filter(k=>Object.hasOwn(value||{},k)).map(k=>[k,value[k]]))
export function releaseDraft(form){const error=releaseFormError(form);if(error)throw Error(error);return{...releaseSnapshot(form),latestBuild:Number(form.latestBuild),minSupportedBuild:Number(form.minSupportedBuild)||0,apkSha256:String(form.apkSha256||'').trim().toLowerCase()}}
export async function commitReleaseSettings({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const snapshot=await transaction.get(ref),current=snapshot.exists()?snapshot.data():{}
 if(JSON.stringify(releaseSnapshot(current))!==JSON.stringify(expected))throw Error('إعدادات الإصدار اتغيرت من نسخة تانية. ألغِ المراجعة وأعد القراءة. المسودة لسه موجودة.')
 transaction.set(ref,after,{merge:true})
 transaction.set(auditRef,{action:'save_release',by:actor,ts:timestamp,before:expected,after})
}

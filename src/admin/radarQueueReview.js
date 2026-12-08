import {sameService} from './serviceEditor.js'
export const RADAR_QUEUE_DESTINATIONS={schools:'دليل المدارس',transit:'خطوط الأتوبيس',trains:'دليل القطارات',family:'نصائح ودليل الأسرة',tips:'صندوق رسائل كل المستخدمين',gov:'دليل المصالح الحكومية'}
export function assertReviewedRadarQueue(current,expected){
 if(!current||current.status!=='pending'||!sameService(current,expected))throw Error('نتيجة الرادار اتغيرت أو اتراجعت. ألغِ المراجعة وحدّث الطابور قبل المحاولة.')
 if(!Object.hasOwn(RADAR_QUEUE_DESTINATIONS,current.mode)||current.knowledgeCandidate)throw Error('نوع النتيجة له مسار مراجعة منفصل.')
}

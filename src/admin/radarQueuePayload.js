const T=(lang,ar,en)=>lang==='en'?en:ar
import {isValidHttpsUrl} from '../utils/dataValidation.js'
// Candidates are sourced inputs, not verified facts. Never invent a missing identity or source.
export function radarQueuePayload(item,{reviewer,timestamp,lang='ar'}){
 const required=key=>{const value=item[key];if(typeof value!=='string'||!value.trim()||value.length>2000)throw Error(T(lang,'بيانات النتيجة ناقصة أو غير مدعومة: ','Result data incomplete or unsupported: ')+key);return value.trim()}
 const title=required('title'),sourceUrl=required('sourceUrl')
 // The queue row carries the body under `summary` or `description` depending on which reader wrote it, and the
 // review dialog shows either. Requiring only `summary` made the publish button dead for every row that had the
 // text in `description`, with the dialog reading «بيانات النتيجة ناقصة أو غير مدعومة: summary». The payload still
 // writes the text into `summary`, so both paths store the same shape.
 const summaryOf=()=>{const value=[item.summary,item.description].find(v=>typeof v==='string'&&v.trim());if(!value||value.trim().length>2000)throw Error(T(lang,'بيانات النتيجة ناقصة أو غير مدعومة: summary','Result data incomplete or unsupported: summary'));return value.trim()}
 if(!isValidHttpsUrl(sourceUrl))throw Error(T(lang,'راجع رابط مصدر HTTPS قبل النشر. مفيش مصدر بديل تلقائي.','Review HTTPS source link before publishing. No automatic alternative source.'))
 const contentEdit={sourceUrl,sourceDate:'',verification:'unconfirmed',fields:['radar_candidate']}
 const common={reviewedBy:reviewer,createdAt:timestamp,sourceUrl,contentEdit}
 if(item.mode==='schools')return[{collection:'schoolsCatalog',data:{...common,name:title,area:required('area'),gov:typeof item.gov==='string'?item.gov:'',type:typeof item.type==='string'?item.type:''}}]
 if(item.mode==='transit')return[{collection:'transitData',data:{...common,type:'bus',no:required('no'),route:required('route'),currentOperationConfirmed:false}}]
 if(item.mode==='trains'){
  const stops=item.stops
  if(!Array.isArray(stops)||stops.length<2||stops.length>100||stops.some(stop=>typeof stop!=='string'||!stop.trim()||stop.length>200))throw Error(T(lang,'راجع محطتين نصيتين على الأقل قبل نشر القطار.','Review at least two text stations before publishing train.'))
  return[{collection:'transitData',data:{...common,type:'train',no:required('no'),line:required('route'),dep:typeof item.dep==='string'?item.dep:'',arr:typeof item.arr==='string'?item.arr:'',stops:[...stops],currentOperationConfirmed:false}}]
 }
 if(item.mode==='tips')return[{collection:'messages',data:{title,body:summaryOf(),sourceUrl,kind:'inbox',to:'all',from:reviewer,ts:timestamp}}]
 if(item.mode==='gov')return[{collection:'services',data:{...common,name:title,online:'',docs:[],note:summaryOf(),steps:[],fees:[],link:sourceUrl,source:sourceUrl}}]
 throw Error(T(lang,'نوع نتيجة غير مدعوم للنشر العام.','Result type unsupported for public publishing.'))
}

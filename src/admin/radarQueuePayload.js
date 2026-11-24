import {isValidHttpsUrl} from '../utils/dataValidation.js'
// Candidates are sourced inputs, not verified facts. Never invent a missing identity or source.
export function radarQueuePayload(item,{reviewer,timestamp}){
 const required=key=>{const value=item[key];if(typeof value!=='string'||!value.trim()||value.length>2000)throw Error('بيانات النتيجة ناقصة أو غير مدعومة: '+key);return value.trim()}
 const title=required('title'),sourceUrl=required('sourceUrl')
 if(!isValidHttpsUrl(sourceUrl))throw Error('راجع رابط مصدر HTTPS قبل النشر. مفيش مصدر بديل تلقائي.')
 const contentEdit={sourceUrl,sourceDate:'',verification:'unconfirmed',fields:['radar_candidate']}
 const common={reviewedBy:reviewer,createdAt:timestamp,sourceUrl,contentEdit}
 if(item.mode==='schools')return[{collection:'schoolsCatalog',data:{...common,name:title,area:required('area'),gov:typeof item.gov==='string'?item.gov:'',type:typeof item.type==='string'?item.type:''}}]
 if(item.mode==='transit')return[{collection:'transitData',data:{...common,type:'bus',no:required('no'),route:required('route'),currentOperationConfirmed:false}}]
 if(item.mode==='trains'){
  const stops=item.stops
  if(!Array.isArray(stops)||stops.length<2||stops.length>100||stops.some(stop=>typeof stop!=='string'||!stop.trim()||stop.length>200))throw Error('راجع محطتين نصيتين على الأقل قبل نشر القطار.')
  return[{collection:'transitData',data:{...common,type:'train',no:required('no'),line:required('route'),dep:typeof item.dep==='string'?item.dep:'',arr:typeof item.arr==='string'?item.arr:'',stops:[...stops],currentOperationConfirmed:false}}]
 }
 if(item.mode==='family'){const description=required('summary'),age=required('ageGroup');return[{collection:'familyTips',data:{...common,title,description,ageGroup:age}},{collection:'familyGuides',data:{...common,type:'qa',age,q:title,a:description,source:sourceUrl}}]}
 if(item.mode==='tips')return[{collection:'messages',data:{title,body:required('summary'),sourceUrl,kind:'inbox',to:'all',from:reviewer,ts:timestamp}}]
 if(item.mode==='gov')return[{collection:'services',data:{...common,name:title,online:'',docs:[],note:required('summary'),steps:[],fees:[],link:sourceUrl,source:sourceUrl}}]
 throw Error('نوع نتيجة غير مدعوم للنشر العام.')
}

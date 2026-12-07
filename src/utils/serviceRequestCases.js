import {BUILTIN} from '../data/services.js'
import {validateOverrideItem} from './appContent.js'
const keys=['id','name','docs','steps','note','sourceUrl','sourceDate']
export function validServiceRequestCases(value,serviceId='cloud-parent'){
 if(!Array.isArray(value)||value.length>20)return false
 const ids=new Set()
 return value.every(row=>{
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(key=>!keys.includes(key)&&key!=='logistics')||keys.some(key=>!Object.hasOwn(row,key))||ids.has(row.id))return false
  if(row.logistics!==undefined&&!validServiceCaseLogistics(row.logistics,serviceId,row.id))return false
  ids.add(row.id)
  return !!validateOverrideItem({kind:'variantCreate',serviceId,variantId:row.id,patch:{name:row.name,docs:row.docs,steps:row.steps,note:row.note},sourceUrl:row.sourceUrl,sourceDate:row.sourceDate})
 })
}
export function serviceRequestCasesPatch(parentId,value){
 if(BUILTIN.some(row=>row.id===parentId)||!validServiceRequestCases(value,parentId))throw Error('حالات الطلب دي للخدمات السحابية المستقلة فقط، بحد20 حالة صحيحة بمصدر وتاريخ ومعرف ثابت لكل حالة.')
 return value.map(row=>({...row,docs:[...row.docs],steps:[...row.steps]}))
}
export function validServiceCaseLogistics(value,serviceId='cloud-parent',variantId='custom-case'){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['online','duration','fees','sourceUrl','sourceDate'].includes(k))||!['online','duration','fees','sourceUrl','sourceDate'].every(k=>Object.hasOwn(value,k)))return false
 const result=validateOverrideItem({kind:'variantLogistics',serviceId,variantId,patch:{online:value.online,duration:value.duration,fees:value.fees},sourceUrl:value.sourceUrl,sourceDate:value.sourceDate})
 return !!result&&value.sourceDate<=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})&&value.fees.every(row=>row.state!=='current')
}
// Nested identities exist only while their current parent service exists. Never create a service from a child.
export function mergeServiceRequestCases(base,services){
 const result={...base}
 for(const service of services||[]){
  if(!service?.id||BUILTIN.some(row=>row.id===service.id)||!validServiceRequestCases(service.requestCases,service.id))continue
  result[service.id]=service.requestCases.map(row=>({id:row.id,name:row.name,docs:row.docs,steps:row.steps,note:row.note,customVariant:true,dashboardFields:['name','docs','steps','note'],documentKeys:row.docs.map(text=>'cloud-'+Array.from(JSON.stringify([row.sourceUrl,row.sourceDate,text])).map(c=>c.codePointAt(0).toString(16)).join('-')),fees:[{label:'رسوم الحالة الجديدة غير مؤكدة',price:'غير مؤكد',state:'unconfirmed'}],online:'طريقة تقديم الحالة غير مؤكدة؛ راجع المصدر الرسمي.',duration:'غير مؤكدة',...(row.logistics?{online:row.logistics.online,duration:row.logistics.duration,fees:row.logistics.fees,logisticsSource:{url:row.logistics.sourceUrl,date:row.logistics.sourceDate}}:{}),contentSource:{url:row.sourceUrl,date:row.sourceDate}}))
 }
 return result
}

import {BUILTIN} from '../data/services.js'
import {validateOverrideItem} from './appContent.js'
import {isValidIsoDate} from './dataValidation.js'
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
// One place turns a request case into the row the app renders, so a bundled case and a dashboard case are
// the same thing on screen: what the source did not publish is marked unconfirmed rather than guessed.
const requestCaseRow=row=>({id:row.id,name:row.name,docs:row.docs,steps:row.steps,note:row.note,customVariant:true,dashboardFields:['name','docs','steps','note'],documentKeys:row.docs.map(text=>'cloud-'+Array.from(JSON.stringify([row.sourceUrl,row.sourceDate,text])).map(c=>c.codePointAt(0).toString(16)).join('-')),fees:[{label:'رسوم الحالة الجديدة غير مؤكدة',price:'غير مؤكد',state:'unconfirmed'}],online:'طريقة تقديم الحالة غير مؤكدة؛ راجع المصدر الرسمي.',duration:'غير مؤكدة',...(row.logistics?{online:row.logistics.online,duration:row.logistics.duration,fees:row.logistics.fees,logisticsSource:{url:row.logistics.sourceUrl,date:row.logistics.sourceDate}}:{}),contentSource:{url:row.sourceUrl,date:row.sourceDate}})

// Nested identities exist only while their current parent service exists. Never create a service from a child.
export function mergeServiceRequestCases(base,services){
 const result={...base}
 for(const service of services||[]){
  if(!service?.id||BUILTIN.some(row=>row.id===service.id)||!validServiceRequestCases(service.requestCases,service.id))continue
  result[service.id]=service.requestCases.map(requestCaseRow)
 }
 return result
}


// Bundled request cases: the same row shape, owned by this repository instead of the dashboard.
// validServiceRequestCases above guards one admin form and one transaction, which is why it caps a service
// at 20 cases and a string at 600 characters. A bundled case is reviewed in the diff and never arrives
// through that form, so the volume guards are replaced by one ceiling on the whole service. The structural
// rules stay: a stable id, a steps list, a docs list that may be empty when the page published none, an
// https source, and a real date.
export const BUNDLED_SERVICE_BYTES=64*1024
export const BUNDLED_STRING_MAX=6000
const bundledKeys=['id','name','docs','steps','note','sourceUrl','sourceDate']
const bundledText=value=>typeof value==='string'&&!!value.trim()&&value.length<=BUNDLED_STRING_MAX&&!/<[^>]*>|javascript:|data:text/i.test(value)&&!/[\u0660-\u0669\u06F0-\u06F9]/.test(value)
export function validBundledRequestCases(value){
 if(!Array.isArray(value)||!value.length)return false
 const ids=new Set()
 const ok=value.every(row=>{
  if(!row||typeof row!=='object'||Array.isArray(row))return false
  if(Object.keys(row).some(key=>!bundledKeys.includes(key))||bundledKeys.some(key=>!Object.hasOwn(row,key)))return false
  if(!/^[A-Za-z0-9_-]{1,64}$/.test(String(row.id))||ids.has(row.id))return false
  ids.add(row.id)
  if(!bundledText(row.name)||!bundledText(row.note))return false
  if(!Array.isArray(row.docs)||row.docs.length>20||!row.docs.every(bundledText))return false
  if(!Array.isArray(row.steps)||!row.steps.length||row.steps.length>20||!row.steps.every(bundledText))return false
  if(typeof row.sourceUrl!=='string'||!/^https:\/\/[^\s]+$/.test(row.sourceUrl))return false
  return isValidIsoDate(row.sourceDate)&&row.sourceDate<=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})
 })
 return ok&&new TextEncoder().encode(JSON.stringify(value)).length<=BUNDLED_SERVICE_BYTES
}
// Bundled cases are added to what the app already shows, never instead of it: a service that gets cases
// keeps its researched cards, and a service the catalogue does not have is ignored.
export function mergeBundledRequestCases(variants,bundled){
 const out={...(variants||{})}
 for(const [serviceId,rows] of Object.entries(bundled||{})){
  if(!BUILTIN.some(row=>row.id===serviceId)||!validBundledRequestCases(rows))continue
  out[serviceId]=[...(out[serviceId]||[]),...rows.map(requestCaseRow)]
 }
 return out
}

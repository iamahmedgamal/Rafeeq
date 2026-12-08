import {isValidHttpsUrl} from './dataValidation.js'
export function productHistoryDate(value){
 try{
  const raw=typeof value?.toDate==='function'?value.toDate():value
  const date=raw instanceof Date?raw:typeof raw==='string'&&/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(raw)?new Date(raw):typeof raw?.seconds==='number'?new Date(raw.seconds*1000):null
  return date&&Number.isFinite(date.getTime())?date.toISOString().slice(0,10):''
 }catch{return ''}
}
export function publicProductDecision(id,value){
 const text=key=>typeof value?.[key]==='string'?value[key].slice(0,500):''
 return {id,at:productHistoryDate(value?.at),classification:['listed','reviewed','unknown'].includes(value?.classification)?value.classification:'unknown',campaign:text('campaign'),campaignSource:isValidHttpsUrl(value?.campaignSource)?value.campaignSource:''}
}

import {matchesCatalogReview} from './catalogReview.js'
const states=new Set(['new','changed','same','duplicate','invalid','older'])
const stages=new Set(['review','published','rejected','rolled_back'])
const object=value=>value&&typeof value==='object'&&!Array.isArray(value)
export function validCatalogRecord(row){
 return object(row)&&Number.isSafeInteger(row.index)&&row.index>=0&&states.has(row.status)&&(['new','changed'].includes(row.status)?typeof row.id==='string'&&!!row.id&&object(row.value)&&object(row.previous):true)
}
export function validCatalogPreview(result,kind){
 return result?.ok===true&&typeof result.batchId==='string'&&Array.isArray(result.rows)&&result.rows.length>0&&result.rows.length<=25&&result.rows.every(validCatalogRecord)&&(!result.rows.some(row=>['new','changed'].includes(row.status))||!!result.batchId&&matchesCatalogReview({...result.review,entries:result.rows.filter(row=>['new','changed'].includes(row.status))},result.review)&&result.review?.stage==='review'&&typeof result.review?.kind==='string'&&(!kind||result.review.kind===kind)&&typeof result.review?.at==='string')
}
export function validCatalogHistory(row,kind){
 return object(row)&&typeof row.id==='string'&&!!row.id&&row.kind===kind&&stages.has(row.stage)&&typeof row.at==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(row.at)&&!Number.isNaN(Date.parse(row.at))&&Array.isArray(row.entries)&&row.entries.length>0&&row.entries.length<=25&&row.entries.every(validCatalogRecord)
}

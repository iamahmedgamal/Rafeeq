import { arDateTime } from '../utils/dateFormat.js'
export const EXPORT_AUDIT_PAGE=20
export function exportAuditPage(documents){
 const page=documents.slice(0,EXPORT_AUDIT_PAGE)
 return {rows:page.map(row=>({...row.data(),id:row.id})),cursor:page.at(-1)||null,more:documents.length>EXPORT_AUDIT_PAGE}
}
export function mergeExportAudit(previous,next){return [...new Map([...previous,...next].map(row=>[row.id,row])).values()]}
export function exportAuditDate(value,lang='ar'){
 try{const raw=typeof value?.toDate==='function'?value.toDate():value,date=raw instanceof Date?raw:new Date(raw);return raw&&Number.isFinite(date.getTime())?arDateTime(date,{lang}):(lang==='en'?'Date not available':'تاريخ غير متاح')}catch{return lang==='en'?'Date not available':'تاريخ غير متاح'}
}

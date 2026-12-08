import {validateOverrideItem} from './appContent.js'
export function mergeSchoolTextOverrides(base,items,kind){
 const hits=new Map((Array.isArray(items)?items:[]).filter(item=>item?.kind===kind).map(validateOverrideItem).filter(Boolean).map(item=>[item.itemId,item]))
 return base.map(row=>{const hit=hits.get(row.id);return hit?{...row,...hit.patch,contentSource:{url:hit.sourceUrl,date:hit.sourceDate,fields:Object.keys(hit.patch)}}:row})
}

export function schoolDocumentId(row,index){let hash=2166136261;for(const ch of JSON.stringify([row.label,row.serviceId||null]))hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;return 'doc-'+index+'-'+hash.toString(16)}
export function schoolDocumentKey(flowId,index,row){return JSON.stringify([flowId,row.createdId||schoolDocumentId(row,index),row.label,row.serviceId||null,row.classification||'document',row.contentSource||null])}
export function mergeSchoolDocumentOverrides(flows,items){
 const hits=new Map((Array.isArray(items)?items:[]).filter(x=>x?.kind==='schoolDocument').map(validateOverrideItem).filter(Boolean).map(x=>[JSON.stringify([x.itemId,x.rowId]),x]))
 const created=(Array.isArray(items)?items:[]).filter(x=>x?.kind==='schoolDocumentCreate').map(validateOverrideItem).filter(Boolean)
 return flows.map(flow=>({...flow,docs:[...flow.docs.map((row,index)=>{const hit=hits.get(JSON.stringify([flow.id,schoolDocumentId(row,index)]));return hit?{label:hit.patch.text,classification:hit.patch.classification,serviceId:hit.patch.serviceId||null,contentSource:{url:hit.sourceUrl,date:hit.sourceDate}}:row}),...created.filter(x=>x.itemId===flow.id).map(x=>({createdId:x.rowId,label:x.patch.text,classification:x.patch.classification,serviceId:x.patch.serviceId||null,contentSource:{url:x.sourceUrl,date:x.sourceDate}}))]}))
}

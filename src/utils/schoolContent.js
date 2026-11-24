import {validateOverrideItem} from './appContent.js'
export function mergeSchoolTextOverrides(base,items,kind){
 const hits=new Map((Array.isArray(items)?items:[]).filter(item=>item?.kind===kind).map(validateOverrideItem).filter(Boolean).map(item=>[item.itemId,item]))
 return base.map(row=>{const hit=hits.get(row.id);return hit?{...row,...hit.patch,contentSource:{url:hit.sourceUrl,date:hit.sourceDate,fields:Object.keys(hit.patch)}}:row})
}

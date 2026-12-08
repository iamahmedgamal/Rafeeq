import {EDITABLE_PLACES} from '../data/places.js'
import {validateOverrideItem} from './appContent.js'
export function mergePlaceOverrides(base,items,serviceId){
 const links=new Map((Array.isArray(items)?items:[]).filter(item=>item?.kind==='placeServices').map(validateOverrideItem).filter(Boolean).map(item=>[item.itemId,item]))
 const movedIn=serviceId?EDITABLE_PLACES.filter(row=>!base.some(x=>x.id===row.id)&&links.get(row.id)?.patch.serviceIds.includes(serviceId)):[]
 const linkedBase=[...base,...movedIn].filter(row=>!serviceId||!links.has(row.id)||links.get(row.id).patch.serviceIds.includes(serviceId)).map(row=>{const link=links.get(row.id);return link?{...row,placeServiceSource:{url:link.sourceUrl,date:link.sourceDate}}:row})
 const hits=new Map((Array.isArray(items)?items:[]).filter(item=>item?.kind==='placeDetails').map(validateOverrideItem).filter(Boolean).map(item=>[item.itemId,item]))
 const additions=(Array.isArray(items)?items:[]).filter(item=>item?.kind==='placeCreate').map(validateOverrideItem).filter(item=>item&&item.patch.serviceId===serviceId&&!base.some(row=>row.id===item.itemId)).map(item=>({id:item.itemId,...item.patch,coordinatesVerified:false,placeTextSource:{url:item.sourceUrl,date:item.sourceDate,fields:Object.keys(item.patch).filter(k=>k!=='serviceId')}}))
 return [...linkedBase.map(row=>{const hit=hits.get(row.id);return hit?{...row,...hit.patch,...(hit.patch.name&&hit.patch.name!==row.name?{originalPlaceName:row.name}:{}),...('lat' in hit.patch?{coordinatesVerified:false,coordinateVerifiedAt:null,coordinateSourceUrl:null,coordinateNote:'إحداثيات معدلة إداريًا بمصدر، غير موثقة بشكل مستقل.'}:{}),placeTextSource:{url:hit.sourceUrl,date:hit.sourceDate,fields:Object.keys(hit.patch)}}:row}),...additions]
}

import {validateOverrideItem} from './appContent.js'
export function mergePlaceOverrides(base,items){
 const hits=new Map((Array.isArray(items)?items:[]).filter(item=>item?.kind==='placeDetails').map(validateOverrideItem).filter(Boolean).map(item=>[item.itemId,item]))
 return base.map(row=>{const hit=hits.get(row.id);return hit?{...row,...hit.patch,...(hit.patch.name&&hit.patch.name!==row.name?{originalPlaceName:row.name}:{}),...('lat' in hit.patch?{coordinatesVerified:false,coordinateVerifiedAt:null,coordinateSourceUrl:null,coordinateNote:'إحداثيات معدلة إداريًا بمصدر، غير موثقة بشكل مستقل.'}:{}),placeTextSource:{url:hit.sourceUrl,date:hit.sourceDate,fields:Object.keys(hit.patch)}}:row})
}

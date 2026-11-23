import {validateOverrideItem}from './appContent.js'
const sourceOf=item=>({url:item.sourceUrl,date:item.sourceDate,fields:Object.keys(item.patch)})
export function travelOverviewFor(items,countryId){
 return(items||[]).map(validateOverrideItem).find(item=>item?.kind==='travelOverview'&&item.countryId===countryId)||null
}
export function mergeTravelCenters(base,items,countryId){
 const hits=new Map((items||[]).map(validateOverrideItem).filter(item=>item?.kind==='travelCenter'&&item.countryId===countryId).map(item=>[item.centerId,item]))
 return(base||[]).map(row=>{const hit=hits.get(row.id);return hit?{...row,...hit.patch,contentSource:sourceOf(hit)}:row})
}
export function visaContactFor(items,countryId,typeId){
 return(items||[]).map(validateOverrideItem).find(item=>item?.kind==='visaContact'&&item.countryId===countryId&&item.typeId===typeId)||null
}

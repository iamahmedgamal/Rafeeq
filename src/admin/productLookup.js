import {catalogRecordId} from './catalogIdentity.js'
export function productLookupLabel(raw){return typeof raw?.name==='string'&&raw.name.trim()?raw.name:typeof raw?.nameEn==='string'&&raw.nameEn.trim()?raw.nameEn:'منتج بدون اسم نصي'}
export function productLookupRecord(row){
 try{catalogRecordId(row?.id)}catch{return null}
 const d=row?.data
 if(!d||typeof d!=='object'||Array.isArray(d))return null
 for(const k of ['name','nameEn','gtin','brand','parent','origin','manufacture','ownership','source','verifiedAt','campaign','campaignSource','reason','imageUrl','category','classification'])if(d[k]!==undefined&&typeof d[k]!=='string')return null
 if(d.aliases!==undefined&&(!Array.isArray(d.aliases)||d.aliases.some(v=>typeof v!=='string')))return null
 if(d.evidence!==undefined){if(!d.evidence||typeof d.evidence!=='object'||Array.isArray(d.evidence))return null;for(const v of Object.values(d.evidence))if(!v||typeof v!=='object'||Array.isArray(v)||['reason','source','date'].some(k=>v[k]!==undefined&&typeof v[k]!=='string'))return null}
 if(d.listed!==undefined&&typeof d.listed!=='boolean')return null
 if(d.alternatives!==undefined&&(!Array.isArray(d.alternatives)||d.alternatives.some(v=>!v||typeof v!=='object'||Array.isArray(v)||['name','source','reason'].some(k=>v[k]!==undefined&&typeof v[k]!=='string'))))return null
 return {...d,alternatives:d.alternatives??[],id:row.id}
}

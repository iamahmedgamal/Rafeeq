import {toDate} from './analytics.js'
export const PRESENCE_LIMIT=200
export const PRESENCE_WINDOW_MS=180000
// One UID-keyed document per account, not one person or current network connection.
export function presenceSample(docs,asOf){
 if(!Array.isArray(docs)||!Number.isFinite(asOf))throw{code:'invalid-response'}
 const unique=new Map();let excluded=0
 for(const doc of docs.slice(0,PRESENCE_LIMIT)){
  const uid=doc?.id;let date
  try{date=toDate(doc?.ts)}catch{date=null}
  if(typeof uid!=='string'||!uid||!date||date.getTime()>asOf||asOf-date.getTime()>PRESENCE_WINDOW_MS){excluded++;continue}
  unique.set(uid,{uid,ts:date.getTime()})
 }
 return{rows:[...unique.values()],partial:docs.length>PRESENCE_LIMIT,scanned:Math.min(docs.length,PRESENCE_LIMIT),excluded,asOf}
}
export function currentPresenceCount(sample,now){
 if(!sample||!Number.isFinite(now)||now<sample.asOf)return null
 return sample.rows.filter(row=>row.ts<=now&&now-row.ts<=PRESENCE_WINDOW_MS).length
}

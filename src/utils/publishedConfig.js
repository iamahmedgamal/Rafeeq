import { useEffect, useState } from 'react'
import { doc, getDoc, getDocFromServer, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { createPublishedConfigSubscriptions } from './publishedConfigSubscriptions'

const subscribeConfig=createPublishedConfigSubscriptions({
  watch:(kind,next,fail)=>onSnapshot(doc(db,'settings',kind),{includeMetadataChanges:true},next,fail),
  probe:kind=>getDocFromServer(doc(db,'settings',kind))
})

// Content documents that change rarely: read once per ONE_SHOT_TTL_MS instead of holding a live listener (free-tier reads).
export const ONE_SHOT_KINDS = Object.freeze(['appContent', 'siteContent', 'productCriteria', 'brandReference'])
export const ONE_SHOT_TTL_MS = 6 * 3600e3
export function oneShotFresh(kind, now = Date.now()) {
  if (!ONE_SHOT_KINDS.includes(kind)) return false
  try { const at = Number(localStorage.getItem('rfq_config_at_' + kind)); return at > 0 && at <= now + 60000 && now - at < ONE_SHOT_TTL_MS && localStorage.getItem('rfq_config_' + kind) !== null } catch { return false }
}
export function usePublishedConfig(kind, normalize, withStatus=false) {
  const key='rfq_config_'+kind
  const [value,setValue]=useState(()=>{
    try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return normalize(null)}
  })
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    let active=true
    const deadline=withStatus?setTimeout(()=>fail(),8000):undefined
    const apply=snapshot=>{
      if(!active)return
      const result=normalize(snapshot.exists()?snapshot.data():null)
      setValue(result)
      if(withStatus){clearTimeout(deadline);setStatus(result?'ready':'invalid')}
      try{localStorage.setItem(key,JSON.stringify(result))}catch{}
    }
    const fail=error=>{
      if(!active||!withStatus)return
      clearTimeout(deadline)
      setStatus(error?.code==='permission-denied'?'denied':'offline')
    }
    if(ONE_SHOT_KINDS.includes(kind)){
      if(oneShotFresh(kind)){if(withStatus){clearTimeout(deadline);setStatus('ready')}return()=>{active=false;clearTimeout(deadline)}}
      getDoc(doc(db,'settings',kind)).then(snapshot=>{apply(snapshot);try{localStorage.setItem('rfq_config_at_'+kind,String(Date.now()))}catch{}}).catch(fail)
      return()=>{active=false;clearTimeout(deadline)}
    }
    const unsubscribe=subscribeConfig(kind,event=>event.snapshot?apply(event.snapshot):fail(event.error))
    return()=>{active=false;clearTimeout(deadline);unsubscribe()}
  },[kind,key,normalize,withStatus])
  return withStatus?{value,status}:value
}

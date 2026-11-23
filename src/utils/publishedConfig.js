import { useEffect, useState } from 'react'
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { createPublishedConfigSubscriptions } from './publishedConfigSubscriptions'

const subscribeConfig=createPublishedConfigSubscriptions({
  watch:(kind,next,fail)=>onSnapshot(doc(db,'settings',kind),{includeMetadataChanges:true},next,fail),
  probe:kind=>getDocFromServer(doc(db,'settings',kind))
})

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
    const unsubscribe=subscribeConfig(kind,event=>event.snapshot?apply(event.snapshot):fail(event.error))
    return()=>{active=false;clearTimeout(deadline);unsubscribe()}
  },[kind,key,normalize,withStatus])
  return withStatus?{value,status}:value
}

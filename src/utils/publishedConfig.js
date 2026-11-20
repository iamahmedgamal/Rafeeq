import { useEffect, useState } from 'react'
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

export function usePublishedConfig(kind, normalize, withStatus=false) {
  const key='rfq_config_'+kind
  const [value,setValue]=useState(()=>{
    try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return normalize(null)}
  })
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    const reference=doc(db,'settings',kind)
    let active=true
    let receivedServerSnapshot=false
    const apply=snapshot=>{
      if(!active)return
      const result=normalize(snapshot.exists()?snapshot.data():null)
      setValue(result)
      if(withStatus){
        clearTimeout(deadline)
        setStatus(result?'ready':'invalid')
      }
      try{localStorage.setItem(key,JSON.stringify(result))}catch{}
    }
    const fail=error=>{
      if(!active||!withStatus)return
      clearTimeout(deadline)
      setStatus(error?.code==='permission-denied'?'denied':'offline')
    }
    const deadline=withStatus?setTimeout(()=>fail(),8000):undefined
    // A cached value can keep an old maintenance status while the watch is reconnecting.
    const probe=setTimeout(()=>{
      if(!receivedServerSnapshot)getDocFromServer(reference).then(snapshot=>{
        if(!receivedServerSnapshot)apply(snapshot)
      }).catch(fail)
    },2500)
    const unsubscribe=onSnapshot(reference,{includeMetadataChanges:true},snapshot=>{
      if(snapshot.metadata.fromCache)return
      receivedServerSnapshot=true
      clearTimeout(probe)
      apply(snapshot)
    },fail)
    return()=>{active=false;clearTimeout(probe);clearTimeout(deadline);unsubscribe()}
  },[kind,key,normalize,withStatus])
  return withStatus?{value,status}:value
}

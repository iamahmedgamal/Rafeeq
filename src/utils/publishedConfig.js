import { useEffect, useState } from 'react'
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

export function usePublishedConfig(kind, normalize) {
  const key='rfq_config_'+kind
  const [value,setValue]=useState(()=>{
    try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return normalize(null)}
  })
  useEffect(()=>{
    const reference=doc(db,'settings',kind)
    let active=true
    let receivedServerSnapshot=false
    const apply=snapshot=>{
      if(!active)return
      const result=normalize(snapshot.exists()?snapshot.data():null)
      setValue(result)
      try{localStorage.setItem(key,JSON.stringify(result))}catch{}
    }
    // A cached value can keep an old maintenance status while the watch is reconnecting.
    const probe=setTimeout(()=>{
      if(!receivedServerSnapshot)getDocFromServer(reference).then(snapshot=>{
        if(!receivedServerSnapshot)apply(snapshot)
      }).catch(()=>{})
    },2500)
    const unsubscribe=onSnapshot(reference,{includeMetadataChanges:true},snapshot=>{
      if(snapshot.metadata.fromCache)return
      receivedServerSnapshot=true
      clearTimeout(probe)
      apply(snapshot)
    },()=>{})
    return()=>{active=false;clearTimeout(probe);unsubscribe()}
  },[kind,key,normalize])
  return value
}

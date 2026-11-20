import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'

export function usePublishedConfig(kind, normalize) {
  const key='rfq_config_'+kind
  const [value,setValue]=useState(()=>{
    try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return normalize(null)}
  })
  useEffect(()=>onSnapshot(doc(db,'settings',kind),{includeMetadataChanges:true},snapshot=>{
    if(snapshot.metadata.fromCache)return
    const result=normalize(snapshot.exists()?snapshot.data():null)
    setValue(result)
    try{localStorage.setItem(key,JSON.stringify(result))}catch{}
  },()=>{}),[kind,key,normalize])
  return value
}

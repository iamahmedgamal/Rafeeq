import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, limit, onSnapshot, query } from 'firebase/firestore'
import { auth, db } from '../firebase'

export function useRewardGrants() {
  const [items,setItems]=useState([])
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    let stop=()=>{}
    const detach=onAuthStateChanged(auth,user=>{
      stop();setItems([])
      if(user)stop=onSnapshot(query(collection(db,'rewardGrants',user.uid,'items'),limit(50)),snap=>setItems(snap.docs.map(item=>item.data())),()=>{})
    })
    const timer=setInterval(()=>setNow(Date.now()),30000)
    return()=>{clearInterval(timer);stop();detach()}
  },[])
  return items.filter(item=>Date.parse(item.expiresAt)>now)
}

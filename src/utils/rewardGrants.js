import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'

export function useRewardGrants() {
  const [items,setItems]=useState([])
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    let stop=()=>{}
    const detach=onAuthStateChanged(auth,user=>{
      stop();setItems([])
      if(user)stop=onSnapshot(collection(db,'rewardGrants',user.uid,'items'),snap=>setItems(snap.docs.map(item=>item.data())),()=>{})
    })
    const timer=setInterval(()=>setNow(Date.now()),30000)
    return()=>{clearInterval(timer);stop();detach()}
  },[])
  return items.filter(item=>Date.parse(item.expiresAt)>now)
}

import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, getDocs, limit, query } from 'firebase/firestore'
import { auth, db } from '../firebase'

// The grants are cosmetics the account already owns: a list that changes when something is handed out, not while
// the person is looking at it. A live listener here attached with the app shell and downloaded the whole page
// (up to 50 documents) on every launch and every reconnect. One read per window, plus one when the app comes back
// to the screen after that window, keeps the list honest for a fraction of the reads.
export const GRANTS_TTL_MS = 15 * 60 * 1000
export const GRANTS_KEY = 'rfq_reward_grants'
let memory = { uid: '', at: 0, items: null }
export function __resetRewardGrantsCacheForTests() { memory = { uid: '', at: 0, items: null } }

export function cachedRewardGrants(uid, now = Date.now()) {
  if (!uid) return null
  if (memory.uid === uid && Array.isArray(memory.items) && now - memory.at < GRANTS_TTL_MS) return memory.items
  try {
    const stored = JSON.parse(localStorage.getItem(GRANTS_KEY) || 'null')
    if (stored && stored.uid === uid && Array.isArray(stored.items) && now - Number(stored.at) < GRANTS_TTL_MS) {
      memory = { uid, at: Number(stored.at), items: stored.items }
      return stored.items
    }
  } catch {}
  return null
}

function storeRewardGrants(uid, items, now) {
  memory = { uid, at: now, items }
  try { localStorage.setItem(GRANTS_KEY, JSON.stringify({ uid, at: now, items })) } catch {}
}

// Exported so a screen that hands something out can refresh the list without waiting for the window.
export async function fetchRewardGrants(uid, { now = Date.now() } = {}) {
  const cached = cachedRewardGrants(uid, now)
  if (cached) return cached
  const snap = await getDocs(query(collection(db, 'rewardGrants', uid, 'items'), limit(50)))
  const items = snap.docs.map(item => item.data())
  storeRewardGrants(uid, items, now)
  return items
}

export function useRewardGrants() {
  const [items,setItems]=useState([])
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    let alive=true,uid=''
    const load=()=>{
      if(!uid)return
      fetchRewardGrants(uid).then(rows=>{if(alive&&rows)setItems(rows)}).catch(()=>{})
    }
    const detach=onAuthStateChanged(auth,user=>{
      uid=user?.uid||''
      setItems(uid?(cachedRewardGrants(uid)||[]):[])
      load()
    })
    const onVisible=()=>{try{if(document.visibilityState==='hidden')return}catch{}load()}
    const doc=typeof document==='undefined'?null:document
    if(doc?.addEventListener)doc.addEventListener('visibilitychange',onVisible)
    const timer=setInterval(()=>setNow(Date.now()),30000)
    return()=>{alive=false;clearInterval(timer);if(doc?.removeEventListener)doc.removeEventListener('visibilitychange',onVisible);detach()}
  },[])
  return items.filter(item=>Date.parse(item.expiresAt)>now)
}

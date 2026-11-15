import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db, ensureAuth } from '../firebase'
import { computeSubscriptionStatus } from './proLogic.js'

export { computeSubscriptionStatus }

export function useSubscription() {
  const [sub, setSub] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsubSub = () => {}
    const unsubAuth = onAuthStateChanged(auth, user => {
      unsubSub()
      if (!user) {
        setSub(null)
        setLoading(false)
        return
      }
      unsubSub = onSnapshot(
        doc(db, 'subscriptions', user.uid),
        snap => {
          setSub(snap.exists() ? snap.data() : null)
          setLoading(false)
        },
        () => {
          setSub(null)
          setLoading(false)
        }
      )
    })
    return () => {
      unsubAuth()
      unsubSub()
    }
  }, [])

  return { ...computeSubscriptionStatus(sub), loading }
}

export async function redeemPromoCode(code) {
  const user = await ensureAuth()
  const token = await user.getIdToken()
  const res = await fetch('/api/promo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action: 'redeem', code })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'تعذر تفعيل الكود')
  return data
}

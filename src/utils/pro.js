import { apiUrl } from './apiBase'
import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db, ensureAuth } from '../firebase'
import { computeSubscriptionStatus } from './proLogic.js'

export { computeSubscriptionStatus }

function readFamilyId() {
  try {
    return localStorage.getItem('rfq_family_id') || ''
  } catch {
    return ''
  }
}

export function useSubscription() {
  const [sub, setSub] = useState(null)
  const [familyDoc, setFamilyDoc] = useState(null)
  const [familyId, setFamilyId] = useState(() => readFamilyId())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const syncFam = () => setFamilyId(readFamilyId())
    window.addEventListener('rfq_family_changed', syncFam)
    window.addEventListener('storage', syncFam)
    return () => {
      window.removeEventListener('rfq_family_changed', syncFam)
      window.removeEventListener('storage', syncFam)
    }
  }, [])

  useEffect(() => {
    let unsubSub = () => {}
    let unsubFam = () => {}
    const unsubAuth = onAuthStateChanged(auth, user => {
      unsubSub()
      unsubFam()
      if (!user) {
        setSub(null)
        setFamilyDoc(null)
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
      if (familyId) {
        unsubFam = onSnapshot(
          doc(db, 'families', familyId),
          snap => setFamilyDoc(snap.exists() ? snap.data() : null),
          () => setFamilyDoc(null)
        )
      } else {
        setFamilyDoc(null)
      }
    })
    return () => {
      unsubAuth()
      unsubSub()
      unsubFam()
    }
  }, [familyId])

  const own = computeSubscriptionStatus(sub)
  if (!own.isPro && familyDoc?.proExpiresAt) {
    const expMs = new Date(familyDoc.proExpiresAt).getTime()
    if (Number.isFinite(expMs) && expMs > Date.now()) {
      const daysRemaining = Math.max(1, Math.ceil((expMs - Date.now()) / 86400000))
      return {
        isPro: false,
        hasFamilyPro: true,
        tier: 'family_pro',
        status: 'active',
        viaFamily: true,
        daysRemaining,
        isExpiringSoon: daysRemaining <= 5,
        startsAt: familyDoc.proUpdatedAt || '',
        expiresAt: familyDoc.proExpiresAt,
        packageName: 'رفيق برو (عائلي)',
        loading
      }
    }
  }

  return { ...own, hasFamilyPro: own.isPro, viaFamily: false, loading }
}

export async function redeemPromoCode(code) {
  const user = await ensureAuth()
  const token = await user.getIdToken()
  const res = await fetch(apiUrl('/api/promo'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action: 'redeem', code })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'تعذر تفعيل الكود')
  const fid = readFamilyId()
  if (fid) {
    fetch(apiUrl('/api/family'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'sync_pro', familyId: fid })
    }).catch(() => {})
  }
  return data
}

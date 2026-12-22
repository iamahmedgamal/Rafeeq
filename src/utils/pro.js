import { apiUrl } from './apiBase'
import { useEffect, useState } from 'react'
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db, ensureAuth } from '../firebase'
import { computeSubscriptionStatus } from './proLogic.js'
import { assertPromoActivation } from './promoActivation.js'

export { computeSubscriptionStatus }

// The family share id is gone with the health hub; Pro is decided from the account alone.
function readFamilyId() {
  return ''
}

export function useSubscription() {
  const [sub, setSub] = useState(null)
  const [familyDoc, setFamilyDoc] = useState(null)
  const [familyId, setFamilyId] = useState(() => readFamilyId())
  const [loading, setLoading] = useState(true)
  const [clock,setClock]=useState(Date.now)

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
    let cancelProbe = () => {}
    const unsubAuth = onAuthStateChanged(auth, user => {
      unsubSub()
      unsubFam()
      cancelProbe()
      setSub(null)
      setFamilyDoc(null)
      setLoading(true)
      if (!user || user.isAnonymous) {
        setSub(null)
        setFamilyDoc(null)
        setLoading(false)
        return
      }
      const reference = doc(db, 'subscriptions', user.uid)
      let current = true
      let confirmed = false
      const apply = snapshot => {
        if (!current) return
        setSub(snapshot.exists() ? snapshot.data() : null)
        setLoading(false)
      }
      const probe = setTimeout(() => {
        if (!confirmed) getDocFromServer(reference).then(snapshot => {
          if (!confirmed) apply(snapshot)
        }).catch(() => {})
      }, 3000)
      cancelProbe = () => { current = false; clearTimeout(probe) }
      unsubSub = onSnapshot(
        reference,
        { includeMetadataChanges:true },
        snap => {
          if (!snap.metadata.fromCache) {
            confirmed = true
            clearTimeout(probe)
          }
          if (!snap.metadata.fromCache || snap.exists()) apply(snap)
        },
        () => setLoading(false)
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
      cancelProbe()
    }
  }, [familyId])

  useEffect(()=>{
    const refresh=()=>setClock(Date.now())
    const expiry=computeSubscriptionStatus(sub).expiresAt
    const remaining=expiry?Date.parse(expiry)-Date.now():0
    const timer=setTimeout(refresh,remaining>0?Math.min(60000,remaining+10):60000)
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',refresh)
    return()=>{clearTimeout(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[sub,clock])
  const own = computeSubscriptionStatus(sub,clock)
  const owner=auth.currentUser?.uid===familyDoc?.ownerUid
  const shared=!!familyDoc&&!owner&&Date.parse(familyDoc.proExpiresAt)>clock
  if (!own.isPro && shared) {
    const expMs = new Date(familyDoc.proExpiresAt).getTime()
    if (Number.isFinite(expMs) && expMs > clock) {
      const daysRemaining = Math.max(1, Math.ceil((expMs - clock) / 86400000))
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
        ownExpiresAt: own.expiresAt,
        packageName: 'رفيق Pro (عائلي)',
        loading
      }
    }
  }

  return { ...own, ownExpiresAt:own.expiresAt, hasFamilyPro: familyDoc ? (owner?own.isPro:shared) : own.isPro, viaFamily: false, loading }
}

const FAMILY_SYNC_ENABLED = false

export async function redeemPromoCode(code) {
  const user = await ensureAuth()
  const token = await user.getIdToken()
  const res = await fetch(apiUrl('/api/promo'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action: 'redeem', code })
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'تعذر تفعيل الكود')
  assertPromoActivation(data)
  const fid = readFamilyId()
  let familySynced = true
  // 22 Dec 2026: the shared-family feature is frozen on the server (api/family.js answers 410 to every action), so there
  // is nothing to sync and no failure to report. Without this the card printed «صلاحية الأسرة ما اتزامنتش» after a
  // redeem that had worked. The retry pair below stays for the day the freeze is lifted.
  if (fid && FAMILY_SYNC_ENABLED) {
    // Awaited, retried once, and reported. This used to be fire-and-forget with .catch(() => {}):
    // api/family.js answers 409 when its commit is refused, and the screen said «تم تفعيل الباقة»
    // while the family kept its old expiry and nobody knew.
    try {
      await syncFamilyPro(fid, { token })
    } catch {
      try { await syncFamilyPro(fid, { token }) } catch { familySynced = false }
    }
  }
  return { ...data, familySynced }
}

// The owner's Pro reaching the family document. Throws when the server did not save it, so a caller
// can say so instead of assuming it worked.
export async function syncFamilyPro(familyId, { token } = {}) {
  const authToken = token || await (await ensureAuth()).getIdToken()
  const res = await fetch(apiUrl('/api/family'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
    body: JSON.stringify({ action: 'sync_pro', familyId })
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'تعذر مزامنة صلاحية الأسرة')
  return { ok: true }
}

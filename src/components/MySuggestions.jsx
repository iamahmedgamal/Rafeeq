import { useEffect, useState } from 'react'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { SUGGESTION_STATUSES, SUGGESTION_TYPES, suggestionCreatedAtMs } from '../utils/suggestions.js'

// What happened to what I sent. A person who was told «لو اتقبل بتاخد نقاط» has to be able to see the answer, or the
// points arrive with no visible reason. Read by the owner only (firestore.rules: read when uid == auth.uid).
// 27 Dec 2026 (main): newest first. The query read the oldest fifty and sorted on the phone, so a person with more
// than fifty suggestions saw the beginning of their history and never the answer they were waiting for. The order
// is Firestore's now, on the composite index suggestions (uid ASC, createdAt DESC).
export default function MySuggestions({ uid, lang = 'ar', refreshKey = 0 }) {
  const en = lang === 'en'
  const tr = (ar, english) => (en ? english : ar)
  const [rows, setRows] = useState(null)
  const [state, setState] = useState('idle')
  // A read that failed left a sentence and nothing to press: the only way back was leaving the screen (23 Dec 2026).
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!uid) return
    let live = true
    setState('loading')
    getDocs(query(collection(db, 'suggestions'), where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(50)))
      .then(snap => {
        if (!live) return
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        // Firestore already answered newest first; the sort keeps a row with no readable timestamp at the end
        // instead of letting it jump to the top.
        setRows(list.sort((a, b) => suggestionCreatedAtMs(b) - suggestionCreatedAtMs(a)))
        setState('ready')
      })
      .catch(() => { if (live) setState('error') })
    return () => { live = false }
  }, [uid, refreshKey, attempt])

  if (!uid || state === 'idle') return null
  if (state === 'loading') return <p role="status" className="px-1 text-xs text-slate-500 dark:text-slate-400">{tr('جاري تحميل اقتراحاتك…', 'Loading your suggestions…')}</p>
  if (state === 'error') return <p role="alert" className="flex flex-wrap items-center gap-2 px-1 text-xs text-rose-700 dark:text-rose-300">
    <span>{tr('اقتراحاتك ما اتحمّلتش.', 'Your suggestions did not load.')}</span>
    <button type="button" onClick={() => { setState('loading'); setAttempt(n => n + 1) }} className="min-h-9 rounded-lg border border-rose-300 px-2 font-bold dark:border-rose-800">{tr('جرّب تاني', 'Try again')}</button>
  </p>
  if (!rows.length) return null

  const tone = { pending: 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200', accepted: 'bg-mint-wash/70 text-nile dark:bg-brand/20 dark:text-mint', rejected: 'bg-slate-200 text-slate-700 dark:bg-night dark:text-slate-300' }
  return <div className="space-y-2">
    <p className="px-1 text-xs font-bold text-slate-600 dark:text-slate-300">{tr('اقتراحاتي', 'My suggestions')}</p>
    {rows.map(row => <div key={row.id} className="rounded-xl border border-line bg-white p-2.5 text-xs dark:border-night-line dark:bg-night-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <b className="font-bold text-nile dark:text-white">{SUGGESTION_TYPES[row.type] || tr('اقتراح', 'Suggestion')}</b>
        <span className={'rounded-full px-2 py-0.5 font-bold ' + (tone[row.status || 'pending'] || tone.pending)}>{SUGGESTION_STATUSES[row.status || 'pending']}</span>
        {row.points?.awarded ? <span className="font-bold text-nile dark:text-mint">+{row.points.awarded}</span> : null}
      </div>
      <p className="mt-1 line-clamp-2 text-slate-600 dark:text-slate-300">{row.text}</p>
      {row.review?.decision === 'rejected' && row.review?.note ? <p className="mt-1 text-slate-500 dark:text-slate-400">{tr('سبب الرفض: ', 'Reason: ')}{row.review.note}</p> : null}
    </div>)}
  </div>
}

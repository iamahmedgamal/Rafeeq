import { useEffect, useState } from 'react'
import { collection, getDocsFromServer, limit, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { readPromoSource } from './promoSourceRead'
import { splitPlayPurchases } from './playPurchaseFilter'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const day = value => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : ''
}

// Play purchases are the one entitlement nobody types in by hand, so they need their own line on this screen: which
// account, from which product, and whether it came from a test licence. A test purchase is shown and never counted.
export default function PlayPurchasesSection() {
  const [rows, setRows] = useState([])
  const [state, setState] = useState('loading')
  const [hideTest, setHideTest] = useState(true)

  useEffect(() => {
    let active = true
    setState('loading')
    // A Play purchase is the only subscription record that carries a product id, so the query asks for those rows
    // instead of reading the newest 25 subscriptions and hoping one of them is a Play purchase.
    readPromoSource(() => getDocsFromServer(query(collection(db, 'subscriptions'), where('playProductId', '>=', ''), limit(50))))
      .then(snapshot => {
        if (!active) return
        setRows(snapshot.docs.map(d => ({ uid: d.id, ...d.data() })))
        setState('ready')
      })
      .catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [])

  const { all, test, live } = splitPlayPurchases(rows)
  const shown = hideTest ? live : all
  return (
    <div className={card + ' space-y-2'}>
      <h3 className="text-sm font-bold">مشتريات Google Play ({state === 'ready' ? `${all.length} سجل` : state === 'error' ? 'ما اتقرأتش' : 'بتتحمّل…'})</h3>
      {state === 'ready' && (
        <label className="flex items-center gap-2 text-xs font-bold">
          <input type="checkbox" checked={hideTest} onChange={e => setHideTest(e.target.checked)} />
          إخفاء مشتريات الاختبار
        </label>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {state === 'ready' ? `${live.length} عملية حقيقية و${test.length} عملية اختبار. مشتريات الاختبار مش محسوبة في أي رقم فلوس.` : 'القراءة لسه ما خلصتش.'}
      </p>
      {shown.map(row => (
        <div key={row.uid} className="flex flex-wrap justify-between gap-x-3 gap-y-1 rounded-xl border border-slate-200 p-2 text-xs dark:border-night-line dark:bg-night">
          <span className="min-w-0 break-all"><bdi dir="ltr">{row.uid}</bdi> · <bdi dir="ltr">{row.playProductId}</bdi></span>
          <span className="text-slate-500 dark:text-slate-400">
            {row.playTest ? 'اختبار' : 'حقيقية'} · {row.status || 'بدون حالة'} · <bdi>{day(row.expiresAt) || 'بدون تاريخ'}</bdi>
            {row.ackPending ? ' · الـack معلّق' : ''}
            {row.needsOwnerReview ? ' · محتاج مراجعتك' : ''}
          </span>
        </div>
      ))}
      {state === 'ready' && !shown.length && <p className="text-xs text-slate-500 dark:text-slate-400">مفيش مشتريات معروضة.</p>}
      {state === 'error' && <p role="alert">قائمة مشتريات Play ما اتحمّلتش، وده مش معناه إن مفيش مشتريات.</p>}
    </div>
  )
}

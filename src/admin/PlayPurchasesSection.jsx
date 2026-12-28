import { useEffect, useState } from 'react'
import { collection, getDocsFromServer, limit, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { readPromoSource } from './promoSourceRead'
import { splitPlayPurchases } from './playPurchaseFilter'
import { adminText } from './adminI18n'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const day = value => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : ''
}

// Play purchases are the one entitlement nobody types in by hand, so they need their own line on this screen: which
// account, from which product, and whether it came from a test licence. A test purchase is shown and never counted.
export default function PlayPurchasesSection({ lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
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
      <h3 className="text-sm font-bold">{at('مشتريات Google Play')} ({state === 'ready' ? at('{n} سجل',{n:all.length}) : state === 'error' ? at('ما اتقرأتش') : at('بتتحمّل…')})</h3>
      {state === 'ready' && (
        <label className="flex items-center gap-2 text-xs font-bold">
          <input type="checkbox" checked={hideTest} onChange={e => setHideTest(e.target.checked)} />
          {at('إخفاء مشتريات الاختبار')}
        </label>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {state === 'ready' ? at('{live} عملية حقيقية و{test} عملية اختبار. مشتريات الاختبار مش محسوبة في أي رقم فلوس.',{live:live.length,test:test.length}) : at('القراءة لسه ما خلصتش.')}
      </p>
      {shown.map(row => (
        <div key={row.uid} className="flex flex-wrap justify-between gap-x-3 gap-y-1 rounded-xl border border-slate-200 p-2 text-xs dark:border-night-line dark:bg-night">
          <span className="min-w-0 break-all"><bdi dir="ltr">{row.uid}</bdi> · <bdi dir="ltr">{row.playProductId}</bdi></span>
          <span className="text-slate-500 dark:text-slate-400">
            {row.playTest ? at('اختبار') : at('حقيقية')} · {row.status || at('بدون حالة')} · <bdi>{day(row.expiresAt) || at('بدون تاريخ')}</bdi>
            {row.ackPending ? at(' · الجهاز ماردّش') : ''}
            {row.needsOwnerReview ? at(' · محتاج مراجعتك') : ''}
          </span>
        </div>
      ))}
      {state === 'ready' && !shown.length && <p className="text-xs text-slate-500 dark:text-slate-400">{at('مفيش مشتريات معروضة.')}</p>}
      {state === 'error' && <p role="alert">{at('قائمة مشتريات Play ما اتحمّلتش، وده مش معناه إن مفيش مشتريات.')}</p>}
    </div>
  )
}

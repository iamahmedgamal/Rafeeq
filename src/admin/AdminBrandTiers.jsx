// The words on the brand reference, edited from the dashboard. Seventeen tiers, each with an Arabic and an English line.
// It writes settings/brandTiers through the same publish path as the other documents, and the server refuses what the app
// refuses: an unknown tier, an empty line, markup, and - the one that matters - a row that tries to change the tier's kind
// or tone. The classification stays in the code; only the words move.
import { useEffect, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card, inputCls } from './ui'
import { adminText } from './adminI18n'
import { BOYCOTT_TIERS } from '../data/boycottBrandReference'
import { BRAND_TIER_IDS, brandTierVocabulary, normalizeBrandTierDocument } from '../utils/brandTierDocument.js'

export default function AdminBrandTiers({ lang = 'ar' }) {
  const at = (ar, values) => adminText(lang, ar, values)
  const [words, setWords] = useState(() => brandTierVocabulary(null))
  const [version, setVersion] = useState(null)
  const [state, setState] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [review, setReview] = useState(null)

  const load = async () => {
    setState('loading')
    try {
      const head = await getDocFromServer(doc(db, 'settings', 'brandTiers'))
      const value = head.exists() ? head.data() : null
      const normalized = normalizeBrandTierDocument(value)
      setVersion(head.exists() ? String(head.data()?.version || '') : '')
      setWords(brandTierVocabulary(normalized ? normalized : null))
      setState('ready')
    } catch {
      setVersion(null)
      setWords(brandTierVocabulary(null))
      setState('error')
    }
  }
  useEffect(() => { load() }, [])

  const set = (id, field, text) => setWords(old => ({ ...old, [id]: { ...old[id], [field]: text } }))

  const propose = () => {
    const tiers = {}
    for (const id of BRAND_TIER_IDS) tiers[id] = { ar: words[id].ar, en: words[id].en }
    const normalized = normalizeBrandTierDocument({ tiers })
    if (!normalized) { setMessage(at('الوصف ده مش صالح: محتاج نص عربي وإنجليزي، ومن غير رموز ممنوعة.')); return }
    setMessage('')
    setReview({ value: normalized, baseVersion: version })
  }
  const publish = async () => {
    if (!review || busy) return
    setBusy(true)
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind: 'brandTiers', baseVersion: review.baseVersion, value: review.value })
      if (!result.ok) { setMessage(result.error || at('النشر ما نجحش.')); setBusy(false); return }
      setReview(null)
      setMessage(at('اتنشر. التطبيق بيقرا الأوصاف الجديدة في أول فتحة.'))
      await load()
    } catch {
      setMessage(at('النشر ما نجحش. جرّب تاني بعد ما تتأكد من الاتصال.'))
    }
    setBusy(false)
  }

  return (
    <Card title={at('أوصاف التصنيف')} subtitle={at('الكلام اللي بيظهر للمستخدم على كل تصنيف. الحكم واللون مش بيتغيروا من هنا — دول في الكود.')}>
      {state === 'loading' && <p role="status" className="text-xs text-slate-500">{at('بيقرا المستند…')}</p>}
      {state === 'error' && <p role="alert" className="text-xs font-bold text-rose-600">{at('قراءة المستند فشلت — اللي تحت أوصاف الكود، والنشر مقفول لحد ما القراءة تنجح.')}</p>}
      <div className="mt-2 space-y-2">
        {BRAND_TIER_IDS.map(id => (
          <div key={id} className="rounded-xl border border-line p-2 text-xs dark:border-night-line">
            <p className="font-bold">{at('وصف {id}', { id })} <span className="font-normal text-slate-500">{BOYCOTT_TIERS[id].kind} · {BOYCOTT_TIERS[id].tone}</span></p>
            <label className="mt-1 block"><span className="text-slate-600 dark:text-slate-400">{at('عربي')}</span>
              <textarea className={inputCls} rows={2} value={words[id].ar} onChange={e => set(id, 'ar', e.target.value)} />
            </label>
            <label className="mt-1 block"><span className="text-slate-600 dark:text-slate-400">{at('إنجليزي')}</span>
              <textarea className={inputCls} rows={2} dir="ltr" value={words[id].en} onChange={e => set(id, 'en', e.target.value)} />
            </label>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="primary" disabled={busy || state !== 'ready'} onClick={propose}>{at('مراجعة التعديل قبل النشر')}</Button>
        <Button size="sm" disabled={busy} onClick={load}>{at('تحديث')}</Button>
      </div>
      {message && <p role="status" className="mt-2 text-xs font-semibold">{message}</p>}
      {review && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-700 dark:bg-amber-950/30">
          <p className="font-bold">{at('هيتنشر: {n} وصف', { n: BRAND_TIER_IDS.length })}</p>
          <ul className="mt-1 space-y-0.5">{BRAND_TIER_IDS.map(id => <li key={id}>{id}: {review.value.tiers[id].ar}</li>)}</ul>
          <div className="mt-2 flex gap-2">
            <Button variant="primary" disabled={busy} onClick={publish}>{busy ? at('جاري النشر…') : at('تأكيد النشر')}</Button>
            <Button size="sm" disabled={busy} onClick={() => setReview(null)}>{at('إلغاء')}</Button>
          </div>
        </div>
      )}
    </Card>
  )
}

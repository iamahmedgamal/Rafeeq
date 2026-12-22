// The app's bottom tab bar, edited from the dashboard. It writes settings/navigation through the same publish path as the
// other content documents, and the server refuses the same four things the app refuses: an unknown tab, a repeated tab, a
// bar without «home», and a bar of fewer than two or more than five rows. The code list in the app stays the floor.
import { useEffect, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card, Field, inputCls } from './ui'
import { adminText } from './adminI18n'
import { NAVIGATION_TABS, normalizeNavigationDocument } from '../utils/navigationDocument.js'

const TAB_LABELS = {
  home: 'الرئيسية',
  services: 'خدماتي',
  transit: 'المواصلات',
  worship: 'صلاتي',
  profile: 'حسابي'
}

export default function AdminAppNavigation({ lang = 'ar' }) {
  const at = (ar, values) => adminText(lang, ar, values)
  const [order, setOrder] = useState([...NAVIGATION_TABS])
  const [hidden, setHidden] = useState([])
  const [version, setVersion] = useState(null)
  const [state, setState] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [review, setReview] = useState(null)

  const load = async () => {
    setState('loading')
    try {
      const head = await getDocFromServer(doc(db, 'settings', 'navigation'))
      const value = head.exists() ? head.data() : null
      const normalized = normalizeNavigationDocument(value)
      setVersion(head.exists() ? String(head.data()?.version || '') : '')
      const hiddenIds = value && Array.isArray(value.hidden) ? value.hidden.filter(id => NAVIGATION_TABS.includes(id)) : []
      // The rows are every tab the app has, shown and hidden: a hidden tab with no row would be a one-way door, with no
      // way to bring it back from this screen.
      const shownOrder = normalized ? normalized.tabs : NAVIGATION_TABS.filter(id => !hiddenIds.includes(id))
      setOrder([...shownOrder, ...NAVIGATION_TABS.filter(id => !shownOrder.includes(id))])
      setHidden(hiddenIds)
      setState('ready')
    } catch {
      // A read that fails is not an empty document: the screen says so and keeps the code order on the preview.
      setVersion(null)
      setOrder([...NAVIGATION_TABS])
      setState('error')
    }
  }
  useEffect(() => { load() }, [])

  const shown = order.filter(id => !hidden.includes(id))
  const move = (id, delta) => {
    const from = order.indexOf(id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= order.length) return
    const next = [...order]
    ;[next[from], next[to]] = [next[to], next[from]]
    setOrder(next)
  }
  const toggle = id => {
    if (id === 'home') return
    setHidden(old => (old.includes(id) ? old.filter(x => x !== id) : [...old, id]))
  }

  const propose = () => {
    const value = { tabs: shown, hidden: hidden.filter(id => !shown.includes(id)) }
    const normalized = normalizeNavigationDocument(value)
    if (!normalized) { setMessage(at('التنقل ده مش صالح: لازم يحتفظ بالرئيسية، ومينفعش يبقى فيه تاب مش موجود أو مكرر، ولازم يكون من 2 لـ5 تاب.')); return }
    setMessage('')
    setReview({ value, baseVersion: version })
  }
  const publish = async () => {
    if (!review || busy) return
    setBusy(true)
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind: 'navigation', baseVersion: review.baseVersion, value: review.value })
      if (!result.ok) { setMessage(result.error || at('النشر ما نجحش.')); setBusy(false); return }
      setReview(null)
      setMessage(at('اتنشر. التطبيق بيقرا الترتيب الجديد في أول فتحة، والملف المبني لسه شبكة الأمان لو المستند اتشال.'))
      await load()
    } catch {
      setMessage(at('النشر ما نجحش. جرّب تاني بعد ما تتأكد من الاتصال.'))
    }
    setBusy(false)
  }

  return (
    <Card title={at('شريط التابات في التطبيق')} subtitle={at('الترتيب والإظهار من غير تحديث. الملف المبني في الكود يفضل شبكة الأمان لو المستند اتشال أو القراءة فشلت.')}>
      {state === 'loading' && <p role="status" className="text-xs text-slate-500">{at('بيقرا المستند…')}</p>}
      {state === 'error' && <p role="alert" className="text-xs font-bold text-rose-600">{at('قراءة المستند فشلت — المعاينة تحت على ترتيب الكود، والنشر مقفول لحد ما القراءة تنجح.')}</p>}
      <ul className="mt-2 space-y-1.5">
        {order.map((id, index) => (
          <li key={id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2 text-xs dark:border-night-line">
            <span className="w-6 text-center font-bold">{index + 1}</span>
            <b className="min-w-0 flex-1">{at(TAB_LABELS[id] || id)}</b>
            <button type="button" aria-label={at('طلّع {tab}', { tab: at(TAB_LABELS[id] || id) })} disabled={index === 0} onClick={() => move(id, -1)} className="min-h-11 rounded-lg border border-line px-2 sm:min-h-9">▲</button>
            <button type="button" aria-label={at('نزّل {tab}', { tab: at(TAB_LABELS[id] || id) })} disabled={index === order.length - 1} onClick={() => move(id, 1)} className="min-h-11 rounded-lg border border-line px-2 sm:min-h-9">▼</button>
            <label className="inline-flex items-center gap-1">
              <input type="checkbox" checked={!hidden.includes(id)} disabled={id === 'home'} onChange={() => toggle(id)} />
              {at('ظاهر')}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-xl bg-paper p-2 dark:bg-night">
        <p className="text-xs font-bold">{at('المعاينة: الشريط هيبقى كده')}</p>
        <div data-testid="navigation-preview" className="mt-1 flex flex-wrap gap-1.5">
          {shown.map(id => <span key={id} className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{at(TAB_LABELS[id] || id)}</span>)}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="primary" disabled={busy || state !== 'ready'} onClick={propose}>{at('مراجعة التعديل قبل النشر')}</Button>
        <Button size="sm" disabled={busy} onClick={load}>{at('تحديث')}</Button>
      </div>
      {message && <p role="status" className="mt-2 text-xs font-semibold">{message}</p>}
      {review && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-700 dark:bg-amber-950/30">
          <p className="font-bold">{at('هيتنشر: {tabs}', { tabs: review.value.tabs.map(id => at(TAB_LABELS[id] || id)).join(' · ') })}</p>
          {review.value.hidden.length > 0 && <p>{at('مخفي: {tabs}', { tabs: review.value.hidden.map(id => at(TAB_LABELS[id] || id)).join(' · ') })}</p>}
          <div className="mt-2 flex gap-2">
            <Button variant="primary" disabled={busy} onClick={publish}>{busy ? at('جاري النشر…') : at('تأكيد النشر')}</Button>
            <Button size="sm" disabled={busy} onClick={() => setReview(null)}>{at('إلغاء')}</Button>
          </div>
        </div>
      )}
    </Card>
  )
}

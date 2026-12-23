// The alias list and the logo map, edited one row at a time. Both documents are large (1708 brands and 396 pictures), so the
// screen never renders the whole list: one search box finds a row, that row is edited, and the publish carries the whole
// document with that row changed. The shipped files are what the screen starts from when nothing is published, so the first
// publish is the shipped data with one row touched.
import { useEffect, useMemo, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card, Field, inputCls } from './ui'
import { adminText } from './adminI18n'
import { BRAND_ALIASES } from '../data/brandAliases'
import { BRAND_LOGOS } from '../data/brandLogos'
import { brandDataHash, normalizeBrandAliasesDocument, normalizeBrandLogosDocument } from '../utils/brandDataDocuments.js'

const built = kind => kind === 'brandAliases'
  ? Object.keys(BRAND_ALIASES).map(brand => ({ brand, aliases: [...BRAND_ALIASES[brand]] }))
  : Object.keys(BRAND_LOGOS).map(brand => ({ brand, ...BRAND_LOGOS[brand] }))

export default function AdminBrandData({ kind, lang = 'ar' }) {
  const at = (ar, values) => adminText(lang, ar, values)
  const isAliases = kind === 'brandAliases'
  const [rows, setRows] = useState(() => built(kind))
  const [version, setVersion] = useState(null)
  const [state, setState] = useState('loading')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [review, setReview] = useState(null)

  const load = async () => {
    setState('loading')
    try {
      const head = await getDocFromServer(doc(db, 'settings', kind))
      const value = head.exists() ? head.data() : null
      const normalized = isAliases ? normalizeBrandAliasesDocument(value) : normalizeBrandLogosDocument(value)
      setVersion(head.exists() ? String(head.data()?.version || '') : '')
      // No document is not a failure: the screen shows the shipped data, which is what the app is using too.
      setRows(normalized ? normalized.rows : built(kind))
      setState('ready')
    } catch {
      setVersion(null)
      setRows(built(kind))
      setState('error')
    }
  }
  useEffect(() => { load() }, [kind])

  const term = query.trim().toLowerCase()
  const found = useMemo(() => {
    if (term.length < 2) return []
    const hit = row => row.brand.toLowerCase().includes(term) || (isAliases && row.aliases.some(alias => alias.toLowerCase().includes(term)))
    return rows.filter(hit).slice(0, 20)
  }, [rows, term, isAliases])

  const startEdit = row => {
    setEditing(row.brand)
    // A logo row is edited by its file paths and its source; the licence and checksum record travels untouched.
    setDraft(isAliases ? row.aliases.join(' · ') : [row.src || '', row.srcLight || '', row.srcDark || '', row.source || ''].join(' · '))
    setMessage('')
  }
  const saveRow = () => {
    const brand = editing
    const next = isAliases
      ? rows.map(row => row.brand === brand ? { ...row, aliases: draft.split('·').map(part => part.trim()).filter(Boolean) } : row)
      : rows.map(row => {
        if (row.brand !== brand) return row
        const [src, srcLight, srcDark, source] = draft.split('·').map(part => part.trim())
        return { ...row, src: src || undefined, srcLight: srcLight || undefined, srcDark: srcDark || undefined, source: source || undefined }
      })
    setRows(next)
    setEditing(null)
    setDraft('')
  }

  const propose = () => {
    const value = { rows }
    const normalized = isAliases ? normalizeBrandAliasesDocument(value) : normalizeBrandLogosDocument(value)
    if (!normalized) { setMessage(at('البيانات دي مش صالحة: راجع الصف اللي عدّلته.')); return }
    setMessage('')
    setReview({ value: normalized, baseVersion: version, hash: brandDataHash({ rows: normalized.rows }) })
  }
  const publish = async () => {
    if (!review || busy) return
    setBusy(true)
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind, baseVersion: review.baseVersion, value: review.value })
      if (!result.ok) { setMessage(result.error || at('النشر ما نجحش.')); setBusy(false); return }
      setReview(null)
      setMessage(at('اتنشر. التطبيق بيقرا النسخة الجديدة في أول فتحة، ولو مش مطابقة بيرجع للملفات المبنية.'))
      await load()
    } catch {
      setMessage(at('النشر ما نجحش. جرّب تاني بعد ما تتأكد من الاتصال.'))
    }
    setBusy(false)
  }

  return (
    <Card title={isAliases ? at('مرادفات العلامات') : at('لوجوهات العلامات')} subtitle={at('{n} صف في المستند. البحث بيرجّع الصف اللي عايزه، والباقي مش بيتحمّل على الشاشة.', { n: rows.length })}>
      {state === 'loading' && <p role="status" className="text-xs text-slate-500">{at('بيقرا المستند…')}</p>}
      {state === 'error' && <p role="alert" className="text-xs font-bold text-rose-600">{at('قراءة المستند فشلت — اللي تحت بيانات الملفات المبنية، والنشر مقفول لحد ما القراءة تنجح.')}</p>}
      <div className="mt-2">
        <Field label={at('ابحث عن علامة أو مرادف')}><input className={inputCls} value={query} onChange={e => setQuery(e.target.value)} placeholder={at('اكتب حرفين على الأقل')} /></Field>
        {term.length >= 2 && !found.length && <p className="text-xs">{at('مفيش صف مطابق.')}</p>}
        <ul className="mt-2 space-y-1">
          {found.map(row => (
            <li key={row.brand} className="rounded-xl border border-line p-2 text-xs dark:border-night-line">
              <div className="flex flex-wrap items-center gap-2">
                <b className="min-w-0 flex-1">{row.brand}</b>
                <Button size="sm" onClick={() => startEdit(row)}>{at('عدّل الصف')}</Button>
              </div>
              {editing === row.brand ? (
                <div className="mt-1">
                  <Field label={isAliases ? at('المرادفات، بينهم ·') : at('الملفات والمصدر، بينهم · (الملف الأساسي · فاتح · غامق · المصدر)')}>
                    <input className={inputCls} dir={isAliases ? 'auto' : 'ltr'} value={draft} onChange={e => setDraft(e.target.value)} />
                  </Field>
                  <div className="mt-1 flex gap-2">
                    <Button size="sm" variant="primary" onClick={saveRow}>{at('خلّص التعديل')}</Button>
                    <Button size="sm" onClick={() => { setEditing(null); setDraft('') }}>{at('إلغاء')}</Button>
                  </div>
                </div>
              ) : <p className="mt-1 text-slate-600 dark:text-slate-400">{isAliases ? row.aliases.join(' · ') : [row.src, row.srcLight && row.srcDark ? at('نسختين فاتح وغامق') : '', row.source ? at('له مصدر') : at('من غير مصدر')].filter(Boolean).join(' · ')}</p>}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="primary" disabled={busy || state !== 'ready'} onClick={propose}>{at('مراجعة التعديل قبل النشر')}</Button>
        <Button size="sm" disabled={busy} onClick={load}>{at('تحديث')}</Button>
      </div>
      {message && <p role="status" className="mt-2 text-xs font-semibold">{message}</p>}
      {review && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-700 dark:bg-amber-950/30">
          <p className="font-bold">{at('هيتنشر: {n} صف · البصمة {hash}', { n: review.value.rows.length, hash: review.hash })}</p>
          <div className="mt-2 flex gap-2">
            <Button variant="primary" disabled={busy} onClick={publish}>{busy ? at('جاري النشر…') : at('تأكيد النشر')}</Button>
            <Button size="sm" disabled={busy} onClick={() => setReview(null)}>{at('إلغاء')}</Button>
          </div>
        </div>
      )}
    </Card>
  )
}

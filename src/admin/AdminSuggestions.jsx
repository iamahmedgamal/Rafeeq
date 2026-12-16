import { useEffect, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card, Empty, inputCls } from './ui'
import { BarcodeMissRow } from './BarcodeMissesPanel'
import {
  REJECT_REASONS, SUGGESTION_STATUSES, SUGGESTION_TYPES, TARGET_KIND_LABELS,
  suggestionPoints, suggestionSubject
} from '../utils/suggestions.js'

// Everything people send us about Rafeeq's own data, in one queue: a missing product, a barcode the app could not
// place, a correction to a line or a service, a wrong fact, or an idea. Five kinds, one screen — the reviewer should
// not have to remember which screen a row is on.
//
// Reads happen on the buttons only: the newest 50 rows of each source, filtered on screen. A queue this size does not
// need a live subscription, and a subscription would keep a phone awake for rows nobody is looking at. A suggestion's
// decision is a server call (api/suggestions.js): it writes the status, the source and — on acceptance — the points,
// so this screen never claims an award the ledger does not have. A barcode row keeps its own two actions, because what
// it asks for is a product in the bundle and a thank-you, not a verdict with a source.

const PAGE = 50
const KIND_LABELS = { ...SUGGESTION_TYPES, barcode: 'باركود مش موجود' }
const STATUS_KEYS = ['pending', 'accepted', 'rejected', 'discarded']

const timeOf = value => {
  const date = value?.toDate ? value.toDate() : typeof value === 'string' ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date.getTime() : 0
}
const when = value => {
  const at = timeOf(value)
  if (!at) return ''
  return new Date(at).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' })
}
const statusTone = { pending: 'bg-amber-100 text-amber-900', accepted: 'bg-emerald-100 text-emerald-900', rejected: 'bg-slate-200 text-slate-700', discarded: 'bg-slate-100 text-slate-500 line-through' }

export default function AdminSuggestions({ canClearWatchers = false }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [status, setStatus] = useState('pending')
  const [kind, setKind] = useState('all')
  const [drafts, setDrafts] = useState({})
  const [award, setAward] = useState(null)
  const [seed, setSeed] = useState([])

  const loadAward = async () => {
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'app'))
      const check = suggestionPoints(snap.exists() ? snap.data() : {})
      setAward(check.ok ? check.points : null)
      if (!check.ok) setMsg(check.error)
    } catch { setAward(null); setMsg('قيمة نقاط القبول ما اتقرأتش، فمش معروضة هنا. القبول لسه بيسجّل نقاطه من إعدادات الخادم.') }
  }
  useEffect(() => { loadAward() }, [])

  const load = async () => {
    setBusy('load'); setMsg('')
    try {
      const [suggestions, misses] = await Promise.all([
        getDocsFromServer(query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'), limit(PAGE))),
        getDocsFromServer(query(collection(db, 'barcodeMisses'), orderBy('ts', 'desc'), limit(PAGE)))
      ])
      const list = [
        ...suggestions.docs.map(d => ({ source: 'suggestion', id: d.id, kind: d.data().type, status: d.data().status || 'pending', at: timeOf(d.data().createdAt), row: { id: d.id, ...d.data() } })),
        ...misses.docs.map(d => ({ source: 'barcode', id: d.id, kind: 'barcode', status: 'pending', at: timeOf(d.data().ts), row: { id: d.id, ...d.data() } }))
      ].sort((a, b) => b.at - a.at)
      // The same request from several people is one row for the reviewer: the newest one is drawn, with how many
      // people asked for it. Two rows saying «جبنة رومي الأسرة ناقصة» are not two decisions, they are one request
      // that five people made.
      const groups = new Map()
      for (const item of list) {
        if (item.source !== 'suggestion') continue
        const key = [item.row.type, item.row.target?.kind || '', suggestionSubject(item.row), item.status].join('|')
        const group = groups.get(key)
        if (group) { group.count += 1; group.uids.add(String(item.row.uid || '')) } else groups.set(key, { count: 1, uids: new Set([String(item.row.uid || '')]) })
        item.groupKey = key
      }
      const seen = new Set()
      const merged = list.filter(item => {
        if (item.source !== 'suggestion') return true
        if (seen.has(item.groupKey)) return false
        seen.add(item.groupKey)
        item.same = groups.get(item.groupKey)?.count || 1
        item.samePeople = groups.get(item.groupKey)?.uids.size || 1
        return true
      })
      setRows(merged)
      import('../data/productsSeed').then(m => setSeed(m.EGYPT_PRODUCTS_SEED || [])).catch(() => {})
    } catch {
      setMsg('تعذّر تحميل الطابور. راجع الصلاحيات والاتصال.')
    }
    setBusy('')
  }

  const draftOf = id => drafts[id] || {}
  const setDraft = (id, patch) => setDrafts(all => ({ ...all, [id]: { ...(all[id] || {}), ...patch } }))

  const decide = async (row, decision) => {
    if (busy) return
    const draft = draftOf(row.id)
    const source = String(draft.source || '').trim()
    const reasonCode = String(draft.reason || 'no_source')
    const note = String(draft.note || '').trim()
    if (decision === 'accepted' && source.length < 10) { setMsg('اكتب مصدر القبول (رابط أو وثيقة) قبل ما تقبل.'); return }
    if (decision === 'rejected' && reasonCode === 'other' && !note) { setMsg('اكتب سبب الرفض.'); return }
    // Acceptance writes points and messages the person; it is not undone from this screen.
    if (decision === 'accepted' && !window.confirm(`قبول الاقتراح${award !== null ? ` وتسجيل ${award} نقطة لصاحبه` : ' وتسجيل نقاطه من إعدادات الخادم'} وإرسال رسالة له؟`)) return
    setBusy(row.id); setMsg('')
    const result = await adminApi('/api/suggestions', { action: 'review', id: row.id, decision, source, reasonCode, note })
    if (!result.ok) { setMsg(result.error || 'القرار ما اتحفظش.'); setBusy(''); return }
    // The server's answer is the record: the row leaves the pending queue with the decision it actually took, and an
    // acceptance says how many points the ledger now holds.
    setRows(list => (list || []).map(item => item.id === row.id
      ? { ...item, status: decision, row: { ...item.row, status: decision, review: { decision, source, reasonCode, note }, points: result.points ? { awarded: result.points } : item.row.points } }
      : item))
    setMsg(decision === 'accepted'
      ? (result.points ? `اتقبل. اتسجل ${result.points} نقطة في دفتر النقاط واتبعتت رسالة لصاحبه.` : 'اتقبل. صاحبه مش حساب مسجّل، فمفيش نقاط اتسجلت.')
      : 'اترفض، والداتا المعروضة زي ما هي.')
    setBusy('')
  }

  // Discarding keeps the row: it leaves the default queue and stays visible under «مشطوب» with who dropped it and
  // why. Deleting it would leave a reviewer unable to answer «what happened to that report» a month later.
  const discard = async (item, collection) => {
    if (busy) return
    const reason = window.prompt('سبب الشطب (اختياري)')
    if (reason === null) return // cancelling the prompt cancels the discard, it does not confirm it
    setBusy(item.id); setMsg('')
    const result = await adminApi('/api/suggestions', { action: 'discard', collection, id: item.id, reason })
    if (!result.ok) { setMsg(result.error || 'الشطب ما اتحفظش.'); setBusy(''); return }
    setRows(list => (list || []).map(row => row.id === item.id ? { ...row, status: 'discarded', row: { ...row.row, status: 'discarded', discardReason: reason } } : row))
    setMsg('اتشطب. الصف لسه محفوظ وبيظهر في فلتر «مشطوب».')
    setBusy('')
  }
  const dropBarcode = row => setRows(list => (list || []).filter(item => item.id !== row.id))
  const pending = (rows || []).filter(item => item.status === 'pending').length
  const shown = (rows || []).filter(item => (status === 'all' || item.status === status) && (kind === 'all' || item.kind === kind))

  return <Card
    title="اقتراحات وبلاغات المستخدمين"
    subtitle={`خمسة أنواع في طابور واحد: منتج ناقص، تعديل على بيانات موجودة، معلومة غلط، اقتراح عام، وباركود مش موجود. القبول بيسجّل النقاط في دفتر النقاط${award !== null ? ` (${award} نقطة للاقتراح)` : ''}.`}
    actions={<>
      {rows && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{pending} مستني في المحمّل</span>}
      <Button size="sm" variant="primary" onClick={load} disabled={!!busy}>{rows ? 'حدّث الطابور' : 'حمّل الطابور'}</Button>
    </>}
  >
    {msg && <p role="status" className="mb-3 text-sm">{msg}</p>}
    {rows && <>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {STATUS_KEYS.map(key => <button key={key} type="button" onClick={() => setStatus(key)} className={'min-h-9 rounded-full px-3 text-xs font-semibold ' + (status === key ? 'bg-nile text-white dark:bg-white dark:text-nile' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{SUGGESTION_STATUSES[key]} ({rows.filter(item => item.status === key).length})</button>)}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {['all', ...Object.keys(KIND_LABELS)].map(key => <button key={key} type="button" onClick={() => setKind(key)} className={'min-h-9 rounded-full px-3 text-xs font-semibold ' + (kind === key ? 'bg-brand text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{key === 'all' ? 'كل الأنواع' : KIND_LABELS[key]}</button>)}
      </div>
    </>}
    {rows && !shown.length && <Empty title={kind !== 'all' ? 'مفيش صفوف بالنوع والحالة دول في المحمّل' : status === 'pending' ? 'مفيش حاجة مستنية في المحمّل' : 'مفيش صفوف بالحالة دي في المحمّل'} body={kind !== 'all' ? 'جرّب «كل الأنواع» أو حدّث الطابور؛ المحمّل أحدث 50 من كل مصدر بس.' : status === 'pending' ? 'اللي في المحمّل اتراجع. المحمّل أحدث 50 من كل مصدر بس.' : ''} />}
    <ul className="space-y-2">
      {shown.map(item => {
        if (item.source === 'barcode') return <BarcodeMissRow key={item.id} row={item.row} seed={seed} canClearWatchers={canClearWatchers} onDone={dropBarcode} />
        const row = item.row
        const draft = draftOf(row.id)
        const isPending = (row.status || 'pending') === 'pending'
        return <li key={row.id} className="rounded-xl border border-line p-3 text-sm dark:border-night-line">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{KIND_LABELS[row.type] || 'اقتراح'}</span>
            {row.target?.label && <b className="min-w-0 break-words">{row.target.label}</b>}
            <span className={'rounded-full px-2 py-0.5 text-xs font-bold ' + (statusTone[row.status || 'pending'])}>{SUGGESTION_STATUSES[row.status || 'pending']}</span>
            {row.target?.kind && <span className="text-xs text-slate-500">{TARGET_KIND_LABELS[row.target.kind] || row.target.kind}{row.target.id ? ` · ${row.target.id}` : ''}</span>}
            <span className="text-xs text-slate-500">{when(row.createdAt)}</span>
            {row.uid && <span className="text-xs text-slate-400">من {row.name ? row.name : String(row.uid).slice(0, 8)}</span>}
            {item.same > 1 && <span data-testid="same-request" className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
              {/* Two numbers, not one: how many people asked, and how many times. They are not the same fact, and a
                  reviewer who reads one as the other will think a single person's retry is demand. */}
              {item.samePeople > 1 ? `${item.samePeople} أشخاص · ${item.same} طلب` : `طلب واحد · ${item.same} محاولة`}
            </span>}
          </div>
          <p className="mt-2 whitespace-pre-wrap break-words leading-6">{row.text}</p>
          {row.payload?.gtin && <p className="mt-1 text-xs text-slate-500" dir="ltr">GTIN {row.payload.gtin}</p>}
          {!isPending && row.review && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            {row.review.decision === 'accepted' ? 'اتقبل' : `اترفض${row.review.reasonCode && REJECT_REASONS[row.review.reasonCode] ? ' · ' + REJECT_REASONS[row.review.reasonCode] : ''}`}
            {row.review.source ? ` · المصدر: ${row.review.source}` : ''}
            {row.points?.awarded ? ` · ${row.points.awarded} نقطة في دفتر النقاط` : ''}
          </p>}
          {isPending && <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <input className={inputCls} placeholder="مصدر القبول (رابط أو وثيقة)" value={draft.source || ''} onChange={e => setDraft(row.id, { source: e.target.value })} />
              <Button size="sm" variant="primary" onClick={() => decide(item, 'accepted')} disabled={!!busy}>{busy === row.id ? 'بيتحفظ…' : `قبول${award !== null ? ` (+${award})` : ''}`}</Button>
            </div>
            <div className="space-y-1">
              <select className={inputCls} value={draft.reason || 'no_source'} onChange={e => setDraft(row.id, { reason: e.target.value })}>
                {Object.entries(REJECT_REASONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <input className={inputCls} placeholder="ملاحظة (اختياري)" value={draft.note || ''} onChange={e => setDraft(row.id, { note: e.target.value })} />
              <Button size="sm" onClick={() => decide(item, 'rejected')} disabled={!!busy}>رفض</Button>
              <Button size="sm" variant="ghost" onClick={() => discard(item, 'suggestions')} disabled={!!busy}>شطبه</Button>
            </div>
          </div>}
        </li>
      })}
    </ul>
  </Card>
}

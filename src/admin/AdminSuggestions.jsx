import { useEffect, useState } from 'react'
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card, Empty, inputCls } from './ui'
import { adminDir, adminText } from './adminI18n.js'
import { arDateTime } from '../utils/dateFormat.js'
import { confirmAction } from './confirmAction'
import { BarcodeMissRow } from './BarcodeMissesPanel'
import {
  REJECT_REASONS, STATION_STATES, SUGGESTION_STATUSES, SUGGESTION_TYPES, TARGET_KIND_LABELS,
  stationCoordinateProblem, suggestionPoints
} from '../utils/suggestions.js'
import { LEGACY_SUGGESTIONS, SUGGESTION_STATUS_KEYS, suggestionPagePlan, legacySuggestion, visibleSuggestionRows, mergeSuggestionPages } from '../utils/suggestionQueuePage.js'

// Everything people send us about Rafeeq's own data, in one queue: a missing product, a barcode the app could not
// place, a correction to a line or a service, a wrong fact, or an idea. Five kinds, one screen — the reviewer should
// not have to remember which screen a row is on.
//
// Reads are bounded by status before the cap, with a cursor loaded only when requested. No live listener. A suggestion's
// decision is a server call (api/suggestions.js): it writes the status, the source and — on acceptance — the points,
// so this screen never claims an award the ledger does not have. A barcode row keeps its own two actions, because what
// it asks for is a product in the bundle and a thank-you, not a verdict with a source.

const KIND_LABELS = { ...SUGGESTION_TYPES, barcode: 'باركود مش موجود' }
const STATUS_KEYS = [...SUGGESTION_STATUS_KEYS, LEGACY_SUGGESTIONS]

const timeOf = value => {
  const date = value?.toDate ? value.toDate() : typeof value === 'string' ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date.getTime() : 0
}
const when = (value, lang='ar') => {
  const at = timeOf(value)
  if (!at) return ''
  // The same words and the same order as every other screen: «21 ديسمبر 2026، 9:35 ص».
  return arDateTime(new Date(at), { timeZone: 'Africa/Cairo', lang })
}
const statusTone = { pending: 'bg-amber-100 text-amber-900', accepted: 'bg-emerald-100 text-emerald-900', rejected: 'bg-slate-200 text-slate-700', discarded: 'bg-slate-100 text-slate-500 line-through' }

export default function AdminSuggestions({ canClearWatchers = false, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [status, setStatus] = useState('pending')
  const [kind, setKind] = useState('all')
  const [drafts, setDrafts] = useState({})
  const [award, setAward] = useState(null)
  const [seed, setSeed] = useState([])
  const [loadError, setLoadError] = useState('')
  const [cursors, setCursors] = useState({})
  const [failedAppend, setFailedAppend] = useState(false)

  const loadAward = async () => {
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'app'))
      const check = suggestionPoints(snap.exists() ? snap.data() : {})
      setAward(check.ok ? check.points : null)
      if (!check.ok) setMsg(check.error)
    } catch { setAward(null); setMsg(at('قيمة نقاط القبول ما اتقرأتش، فمش معروضة هنا. القبول لسه بيسجّل نقاطه من إعدادات الخادم.')) }
  }

  const load = async ({ append = false, selectedStatus = status, refreshAward = false } = {}) => {
    if (busy) return
    setBusy('load'); setMsg(''); setLoadError(''); setFailedAppend(append)
    if (!append) { setRows(null); setCursors({}) }
    if (refreshAward) loadAward()
    try {
      const plan = suggestionPagePlan(selectedStatus, append ? cursors : {})
      const pages = await Promise.all(plan.map(async item => {
        // An equality filter on status is applied before limit. Explicit ID
        // ordering uses the existing single-field status index, and the same
        // cursor also reaches old rows missing createdAt. Sort loaded rows by
        // date for display, without claiming that pages are globally newest.
        const constraints = [
          ...(item.status !== null ? [where('status', '==', item.status)] : []),
          orderBy(documentId()),
          ...(item.cursor ? [startAfter(item.cursor)] : []),
          limit(item.limit),
        ]
        const snap = await getDocsFromServer(query(collection(db, item.collection), ...constraints))
        const docs = snap.docs
        const list = docs.flatMap(d => {
          const row = { id: d.id, ...d.data() }
          if (item.source === 'barcode') return [{ source: 'barcode', id: d.id, kind: 'barcode', status: 'pending', at: timeOf(row.ts), row }]
          if (selectedStatus === LEGACY_SUGGESTIONS && !legacySuggestion(row)) return []
          return [{ source: 'suggestion', id: d.id, kind: row.type, status: row.status || 'pending', at: timeOf(row.createdAt), row }]
        })
        return { source: item.source, list, next: { last: docs.at(-1) || item.cursor, more: docs.length === item.limit } }
      }))
      setCursors(previous => ({
        ...(append ? previous : {}),
        ...Object.fromEntries(pages.map(page => [page.source, page.next])),
      }))
      setRows(previous => mergeSuggestionPages(append ? previous : [], pages.flatMap(page => page.list)))
      import('../data/productsSeed').then(m => setSeed(m.EGYPT_PRODUCTS_SEED || [])).catch(() => {})
    } catch {
      setLoadError(at(append ? 'الصفحة التالية ما اتحمّلتش. السجلات المحمّلة محفوظة.' : 'الطابور ما اتحمّلش. راجع الصلاحيات والاتصال.'))
    }
    setBusy('')
  }

  // First bounded page, no listener; each status/page change is an explicit user action.
  useEffect(() => { load({ refreshAward: true }) }, [])
  const selectStatus = key => {
    if (key === status || busy) return
    setStatus(key)
    setKind('all')
    load({ selectedStatus: key })
  }

  const draftOf = id => drafts[id] || {}
  const setDraft = (id, patch) => setDrafts(all => ({ ...all, [id]: { ...(all[id] || {}), ...patch } }))

  const decide = async (row, decision) => {
    if (busy) return
    const draft = draftOf(row.id)
    const source = String(draft.source || '').trim()
    const reasonCode = String(draft.reason || 'no_source')
    const note = String(draft.note || '').trim()
    if (decision === 'accepted' && source.length < 10) { setMsg(at('اكتب مصدر القبول (رابط أو وثيقة) قبل ما تقبل.')); return }
    // A missing station is accepted with the point a person puts on it. The screen never fills these in, and the
    // server refuses an acceptance without them, so a name can never turn into a location by arithmetic.
    // `row` here is the queue item; the suggestion itself is on `.row` for the ones loaded from a source.
    const suggestion = row.row || row
    const stationRow = decision === 'accepted' && suggestion.target?.kind === 'station'
    const coords = { lat: String(draft.lat || '').trim(), lng: String(draft.lng || '').trim() }
    if (stationRow) {
      const problem = stationCoordinateProblem(coords)
      if (problem) { setMsg(at(problem)); return }
    }
    if (decision === 'rejected' && reasonCode === 'other' && !note) { setMsg(at('اكتب سبب الرفض.')); return }
    // Acceptance writes points and messages the person; it is not undone from this screen.
    if (decision === 'accepted' && !(await confirmAction({message: award !== null ? at('قبول الاقتراح وتسجيل {n} نقطة لصاحبه وإرسال رسالة له؟',{n:award}) : at('قبول الاقتراح وتسجيل نقاطه من إعدادات الخادم وإرسال رسالة له؟')}))) return
    setBusy(row.id); setMsg('')
    const result = await adminApi('/api/suggestions', { action: 'review', id: row.id, decision, source, reasonCode, note, ...(stationRow ? coords : {}) })
    if (!result.ok) { setMsg(result.error || at('القرار ما اتحفظش.')); setBusy(''); return }
    // The server's answer is the record: the row leaves the pending queue with the decision it actually took, and an
    // acceptance says how many points the ledger now holds.
    setRows(list => mergeSuggestionPages([], (list || []).map(item => item.source === 'suggestion' && item.id === row.id
      ? { ...item, status: decision, row: { ...item.row, status: decision, review: { decision, source, reasonCode, note }, points: result.points ? { awarded: result.points } : item.row.points } }
      : item)))
    setMsg(decision === 'accepted'
      ? (result.points ? at('اتقبل. اتسجل {n} نقطة في دفتر النقاط واتبعتت رسالة لصاحبه.',{n:result.points}) : at('اتقبل. صاحبه مش حساب مسجّل، فمفيش نقاط اتسجلت.'))
      : at('اترفض، والداتا المعروضة زي ما هي.'))
    setBusy('')
  }

  // Discarding keeps the row: it leaves the default queue and stays visible under «مشطوب» with who dropped it and
  // why. Deleting it would leave a reviewer unable to answer «what happened to that report» a month later.
  const discard = async (item, collection) => {
    if (busy) return
    const reason = window.prompt(at('سبب الشطب (اختياري)'))
    if (reason === null) return // cancelling the prompt cancels the discard, it does not confirm it
    setBusy(item.id); setMsg('')
    const result = await adminApi('/api/suggestions', { action: 'discard', collection, id: item.id, reason })
    if (!result.ok) { setMsg(result.error || at('الشطب ما اتحفظش.')); setBusy(''); return }
    setRows(list => mergeSuggestionPages([], (list || []).map(row => row.source === item.source && row.id === item.id ? { ...row, status: 'discarded', row: { ...row.row, status: 'discarded', discardReason: reason } } : row)))
    setMsg(at('اتشطب. الصف لسه محفوظ وبيظهر في فلتر «مشطوب».'))
    setBusy('')
  }
  const dropBarcode = row => setRows(list => (list || []).filter(item => item.source !== 'barcode' || item.id !== row.id))
  const inStatus = visibleSuggestionRows(rows, status, 'all')
  const shown = visibleSuggestionRows(rows, status, kind)
  const hasMore = Object.values(cursors).some(cursor => cursor.more)
  const filtered = kind !== 'all'

  return <Card dir={adminDir(lang)}
    title={<>{at('اقتراحات وبلاغات المستخدمين')}{rows && <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">{at('{n} ظاهر من الصفوف المحمّلة',{n:shown.length})}</span>}</>}
    actions={<Button size="sm" onClick={() => load({ refreshAward: true })} disabled={!!busy}>{at('تحديث')}</Button>}
  >
    {msg && <p role="status" className="mb-3 text-sm">{msg}</p>}
    {/* Muse, 21 Dec 2026: a failed load put one sentence in a corner of an otherwise empty screen, so the screen read as
        blank rather than as failed. The answer sits in the middle of the space it is about, with its retry beside it. */}
    {loadError && <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center"><p role="alert" className="text-sm font-bold leading-6 text-rose-600 dark:text-rose-300">{loadError}</p><Button size="sm" onClick={() => load({ append: failedAppend })} disabled={!!busy}>{at('حاول تاني')}</Button></div>}
    {!rows && !loadError && <p role="status" className="text-sm text-slate-500 dark:text-slate-400">{at('بيحمّل الطابور…')}</p>}
    {rows && <>
      <p className="mb-2 text-xs leading-5 text-slate-600 dark:text-slate-300">{at(status === LEGACY_SUGGESTIONS ? "بحث يدوي عن سجلات قديمة بدون حالة: كل صفحة تفحص 50 سجل، والصفوف المطابقة فقط بتظهر." : "المحمّل من الحالة المختارة بس. كل صفحة بحد أقصى 50 من كل مصدر، والترتيب حسب التاريخ داخل المحمّل.")}</p>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {STATUS_KEYS.map(key => <button key={key} type="button" disabled={!!busy} onClick={() => selectStatus(key)} className={'min-h-11 sm:min-h-9 rounded-full px-3 text-xs font-semibold ' + (status === key ? 'bg-nile text-white dark:bg-brand dark:text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{at(key === LEGACY_SUGGESTIONS ? 'سجلات قديمة بدون حالة' : SUGGESTION_STATUSES[key])}{status === key ? ` (${inStatus.length})` : ''}</button>)}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {['all', ...Object.keys(KIND_LABELS)].map(key => <button key={key} type="button" onClick={() => setKind(key)} className={'min-h-11 sm:min-h-9 rounded-full px-3 text-xs font-semibold ' + (kind === key ? 'bg-brand text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{key === 'all' ? at('كل الأنواع') : at(KIND_LABELS[key])} ({key === 'all' ? inStatus.length : inStatus.filter(item => item.kind === key).length})</button>)}
      </div>
    </>}
    {rows && !shown.length && <Empty
      title={at(filtered ? 'مفيش صفوف بالنوع والحالة دول في المحمّل' : 'مفيش صفوف بالحالة دي في المحمّل')}
      body={at(hasMore ? 'ممكن تكون فيه صفوف في صفحات تانية. حمّل الصفحة التالية.' : filtered ? 'جرّب كل الأنواع. الرقم يخص الصفوف المحمّلة فقط.' : 'وصلت لنهاية الصفحات المحمّلة للحالة دي. السجلات القديمة بدون حالة في اختيار منفصل.')} />}
    {rows && hasMore && <Button size="sm" onClick={() => load({ append: true })} disabled={!!busy}>{at('تحميل الصفحة التالية من الاقتراحات')}</Button>}
    <ul className="space-y-2">
      {shown.map(item => {
        if (item.source === 'barcode') return <BarcodeMissRow key={`barcode:${item.id}`} row={item.row} seed={seed} canClearWatchers={canClearWatchers} onDone={dropBarcode} lang={lang} />
        const row = item.row
        const draft = draftOf(row.id)
        const isPending = (row.status || 'pending') === 'pending'
        return <li key={`suggestion:${row.id}`} className="rounded-xl border border-line p-3 text-sm dark:border-night-line">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{KIND_LABELS[row.type] ? at(KIND_LABELS[row.type]) : at('اقتراح')}</span>
            {row.target?.label && <b className="min-w-0 break-words">{row.target.label}</b>}
            {/* Who raised it changes how much a reviewer can trust the row, so both cases say so: a row the assistant
                filed from its own search is not the same evidence as a person who was there (Ahmed, 20 Dec 2026). */}
            {row.via === 'ai'
              ? <span data-testid="raised-by-ai" className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800 dark:bg-violet-950/50 dark:text-violet-200">{at('من الـAI')}</span>
              : <span data-testid="raised-by-user" className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-night-line dark:text-slate-200">{at('من مستخدم')}</span>}
            <span className={'rounded-full px-2 py-0.5 text-xs font-bold ' + (statusTone[row.status || 'pending'])}>{at(SUGGESTION_STATUSES[row.status || 'pending'])}</span>
            {row.station?.state && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-night-line dark:text-slate-200">{at(STATION_STATES[row.station.state] || row.station.state)}</span>}
            {row.target?.kind && <span className="text-xs text-slate-500">{TARGET_KIND_LABELS[row.target.kind] ? at(TARGET_KIND_LABELS[row.target.kind]) : row.target.kind}{row.target.id ? ` · ${row.target.id}` : ''}</span>}
            <span className="text-xs text-slate-500">{when(row.createdAt, lang)}</span>
            {row.uid && <span className="text-xs text-slate-600 dark:text-slate-400">{at('من {name}',{name:row.name ? row.name : String(row.uid).slice(0, 8)})}</span>}
            {item.same > 1 && <span data-testid="same-request" className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              {/* Two numbers, not one: how many people asked, and how many times. They are not the same fact, and a
                  reviewer who reads one as the other will think a single person's retry is demand. */}
              {item.samePeople > 1 ? at('{people} أشخاص · {n} طلب',{people:item.samePeople,n:item.same}) : at('طلب واحد · {n} محاولة',{n:item.same})}
            </span>}
          </div>
          <p className="mt-2 whitespace-pre-wrap break-words leading-6">{row.text}</p>
          {row.payload?.gtin && <p className="mt-1 text-xs text-slate-500" dir="ltr">GTIN {row.payload.gtin}</p>}
          {/* A row the assistant filed says where it looked: a «missing» with no search behind it is a complaint. */}
          {row.payload?.searched && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{row.payload.searchedKind === 'no-match'
            ? at('اللي اتدار فيه: بيانات الخدمات الموثقة — مفيش أي مطابقة للسؤال')
            : row.payload.searchedKind === 'matched-no-answer'
              ? at('اللي اتدار فيه: بيانات الخدمات الموثقة المطابقة للسؤال — مفيش فيها الإجابة')
              : at('اللي اتدار فيه: {searched}', { searched: row.payload.searched })}</p>}
          {row.payload?.answer && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500 dark:text-slate-400">{at('رد المساعد: {answer}', { answer: row.payload.answer })}</p>}
          {!isPending && row.review && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            {row.review.decision === 'accepted' ? at('اتقبل') : at('اترفض{reason}',{reason:row.review.reasonCode && REJECT_REASONS[row.review.reasonCode] ? ' · ' + at(REJECT_REASONS[row.review.reasonCode]) : ''})}
            {row.review.source ? at(' · المصدر: {source}',{source:row.review.source}) : ''}
            {row.station?.lat && <span className="block" dir="ltr">{`${row.station.lat}, ${row.station.lng}`}{row.station.enteredBy ? at(' · الإحداثيات من {who} · {when}', { who: row.station.enteredBy, when: when(row.station.enteredAt, lang) }) : ''}</span>}
            {row.points?.awarded ? at(' · {n} نقطة في دفتر النقاط',{n:row.points.awarded}) : ''}
          </p>}
          {isPending && <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <input aria-label={at('مصدر القبول (رابط أو وثيقة)')} className={inputCls} placeholder={at('مصدر القبول (رابط أو وثيقة)')} value={draft.source || ''} onChange={e => setDraft(row.id, { source: e.target.value })} />
              {row.target?.kind === 'station' && !row.station?.lat && (
                <span className="flex items-center gap-1">
                  {/* Two numbers a person reads off a map. Empty by default: the screen does not propose a point. */}
                  <input dir="ltr" inputMode="decimal" placeholder="lat" aria-label={at('خط العرض')} className={inputCls}
                    value={draft.lat || ''} onChange={e => setDraft(row.id, { lat: e.target.value })} />
                  <input dir="ltr" inputMode="decimal" placeholder="lng" aria-label={at('خط الطول')} className={inputCls}
                    value={draft.lng || ''} onChange={e => setDraft(row.id, { lng: e.target.value })} />
                </span>
              )}
              <Button size="sm" variant="primary" onClick={() => decide(item, 'accepted')} disabled={!!busy}>{busy === row.id ? at('بيتحفظ…') : at('قبول{award}',{award:award!==null?` (+${award})`:''})}</Button>
            </div>
            <div className="space-y-1">
              <select className={inputCls} value={draft.reason || 'no_source'} onChange={e => setDraft(row.id, { reason: e.target.value })}>
                {Object.entries(REJECT_REASONS).map(([key, label]) => <option key={key} value={key}>{at(label)}</option>)}
              </select>
              <input aria-label={at('ملاحظة (اختياري)')} className={inputCls} placeholder={at('ملاحظة (اختياري)')} value={draft.note || ''} onChange={e => setDraft(row.id, { note: e.target.value })} />
              <Button size="sm" onClick={() => decide(item, 'rejected')} disabled={!!busy}>{at('رفض')}</Button>
              <Button size="sm" variant="ghost" onClick={async () => { if (await confirmAction({message: at('تشطب الاقتراح؟ هيتشال من الطابور، ومش هيترفض ولا هيتقبل. مش هتقدر ترجّعه من هنا.')})) discard(item, 'suggestions') }} disabled={!!busy}>{at('شطبه')}</Button>
            </div>
          </div>}
        </li>
      })}
    </ul>
  </Card>
}

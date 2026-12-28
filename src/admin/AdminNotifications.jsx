import MobileDraft from './MobileDraft'
// The copy a person reads in their inbox, edited from the panel instead of from a release.
//
// Nothing here sends anything. A change lands on the next message of that kind, and the code string stays the floor:
// a template nobody touched, or one whose stored row stops validating, still goes out with the text in the repo.
import { useEffect, useState } from 'react'
import { adminApi } from './api'
import { templatesReadText } from './templatesReadText'
import { Button, Card, Field, PageHeader, inputCls, textareaCls } from './ui'
import { adminDir, adminText } from './adminI18n.js'
import {
  NOTIFICATION_TEMPLATES, NOTIFICATION_TEMPLATE_LIMITS, notificationEditorState, renderNotification, validNotificationTemplate
} from '../utils/notificationTemplates.js'

const OUTGOING_NOTE = { draft: 'بعد الحفظ:', stored: '(نص مخصص محفوظ):', code: '(نص الكود):' }

// The count next to the field, with the cap the save enforces, so nobody types past a limit they cannot see.
const lengthHint = (text, limit, lang='ar') => adminText(lang,'{n} / {limit} حرف{over}',{n:text.length,limit,over:text.length>limit?adminText(lang,' · أطول من الحد'):''})

export function NotificationTemplateCard({ tpl, state, onEdit, onBackToCode, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const { value, problem, reverted, outgoingFrom, isCustom } = state
  // The card title already names the template, so the reason is printed without repeating it.
  const reason = problem && problem.startsWith(`${tpl.label}: `) ? problem.slice(tpl.label.length + 2) : problem
  return (
    <Card
      title={at(tpl.label)}
      subtitle={at(tpl.where)}
      actions={reverted
        ? <p className="text-xs text-slate-500 dark:text-slate-400">{at('هيتشال النص المخصص بعد الحفظ.')}</p>
        : (isCustom ? <Button size="sm" onClick={() => onBackToCode(tpl.key)}>{at('رجّع نص الكود')}</Button> : null)}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={at('العنوان')} hint={lengthHint(value.title, NOTIFICATION_TEMPLATE_LIMITS.title, lang)}>
          <input className={inputCls} value={value.title} onChange={event => onEdit(tpl.key, 'title', event.target.value)} placeholder={tpl.title} />
        </Field>
        <Field label={at('النص')} hint={lengthHint(value.body, NOTIFICATION_TEMPLATE_LIMITS.body, lang)}>
          <textarea className={textareaCls} rows={3} value={value.body} onChange={event => onEdit(tpl.key, 'body', event.target.value)} placeholder={tpl.body} />
        </Field>
      </div>
      {problem && (
        <p role="alert" className="mt-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {at('مش هينفع يتحفظ كده: {reason}',{reason:at(reason)})}
          <span className="mt-1 block">{outgoingFrom === 'stored' ? at('اللي بيتبعت دلوقتي هو النص المحفوظ قبل كده.') : at('اللي بيتبعت دلوقتي هو نص الكود.')}</span>
        </p>
      )}
      <div className="mt-3 rounded-xl border border-line p-3 text-sm dark:border-night-line">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">{at('هيوصل كده {note}',{note:at(OUTGOING_NOTE[outgoingFrom] || OUTGOING_NOTE.code)})}</p>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{at('مثال')}</span>
        </div>
        <p className="mt-1 font-semibold">{state.preview.title}</p>
        <p>{state.preview.body}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{at('القيم اللي جوه الأقواس مثال للتوضيح، مش بيانات مستخدم حقيقي.')}</p>
      </div>
      {/* A bare list of {requestId} {until} makes the editor guess what each one is. Every value now says what it
          stands for, and the ones that must survive an edit say so (Ahmed, 19 Dec). */}
      <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        <p>{at('المتغيرات اللي بتتحط في النص:')}</p>
        <ul className="mt-1 space-y-0.5">
          {Object.keys(tpl.params).map(name => (
            <li key={name}>
              <bdi dir="ltr">{`{${name}}`}</bdi>
              {tpl.paramHelp?.[name] ? <> — {at(tpl.paramHelp[name])}</> : null}
              {tpl.required.includes(name) ? <>{' · '}{at('لازم يفضل في النص')}</> : null}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

export function NotificationsView({
  loadState = 'loading', stored = {}, drafts = {}, review = null, busy = false, error = '', message = '',
  onEdit = () => {}, onBackToCode = () => {}, onReload = () => {}, onReview = () => {}, onConfirm = () => {}, onCancelReview = () => {}, lang='ar'
}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const cards = NOTIFICATION_TEMPLATES.map(tpl => ({ tpl, state: notificationEditorState(tpl.key, stored, drafts) }))
  const changed = cards.filter(card => card.state.differs)
  const problems = cards.filter(card => card.state.problem).length
  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <PageHeader
        title={at('قوالب الرسائل')}
        subtitle={at('النص اللي المستخدم بيقراه في صندوقه. لو مفيش نص محفوظ، بيتبعت نص الكود زي ما هو.')}
        actions={loadState === 'ready' && changed.length
          ? <Button variant="primary" disabled={busy} onClick={onReview}>{at('راجع وأكّد الحفظ ({n})',{n:changed.length})}</Button>
          : null}
      />
      <p role="status" className="text-xs font-bold text-slate-600 dark:text-slate-300">{templatesReadText({ state: loadState, stored, total: NOTIFICATION_TEMPLATES.length, lang })}</p>
      {loadState === 'loading' && <p role="status" className="text-sm text-slate-500 dark:text-slate-400">{at('لسه ما اتقرأش: نصوص الرسائل.')}</p>}
      {loadState === 'error' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p>{error}</p>
          <p className="mt-1">{at('مفيش نص مقروء، فمش هقدر أوريك المحفوظ. الرسائل نفسها بتتبعت بنص الكود لحد ما القراءة ترجع.')}</p>
          <Button size="sm" className="mt-2" onClick={onReload}>{at('جرّب القراءة تاني')}</Button>
        </div>
      )}
      {error && loadState !== 'error' && <p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}

      {review && (
        <Card title={at('مراجعة قبل الحفظ')} subtitle={at('ده اللي هيوصل فعلاً بعد الحفظ، بمتغيرات تجريبية مكان القيم الحقيقية.')}>
          <div className="space-y-3">
            {Object.entries(review.templates).map(([key, value]) => {
              const tpl = NOTIFICATION_TEMPLATES.find(t => t.key === key)
              const preview = renderNotification(key, tpl.params, { [key]: value })
              return (
                <div key={key} className="rounded-xl border border-line p-3 dark:border-night-line">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{at(tpl.label)}</p>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{at('مثال')}</span>
                  </div>
                  <p className="mt-1 font-semibold">{preview.title}</p>
                  <p className="text-sm">{preview.body}</p>
                  <MobileDraft lang={lang} message={preview}/>
                </div>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" disabled={busy} onClick={onConfirm}>{busy ? at('بيتحفظ…') : at('تأكيد الحفظ')}</Button>
            <Button disabled={busy} onClick={onCancelReview}>{at('رجوع للتعديل')}</Button>
          </div>
        </Card>
      )}

      {loadState === 'ready' && !changed.length && !review && (
        <p className="rounded-xl border border-line p-3 text-sm text-slate-600 dark:border-night-line dark:text-slate-300">
          {Object.keys(stored).length ? at('مفيش تعديل لسه محتاج حفظ.') : at('كل الرسائل بتروح بنص الكود دلوقتي، ومفيش نص مخصص محفوظ.')}
        </p>
      )}

      {loadState === 'ready' && cards.map(({ tpl, state }) => (
        <NotificationTemplateCard key={tpl.key} tpl={tpl} state={state} onEdit={onEdit} onBackToCode={onBackToCode} lang={lang} />
      ))}

      {loadState === 'ready' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3 dark:border-night-line">
          <div className="min-w-0">
            <p className="text-sm text-slate-600 dark:text-slate-300">{at('الحفظ بيغيّر الرسائل الجديدة بس. اللي اتبعت مش بيتغير.')}</p>
            {problems > 0 && (
              <p role="alert" className="mt-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {at('في {n} تعديل مش هينفع يتحفظ، شوف الكارت اللي فيه الخطأ.',{n:problems})}
              </p>
            )}
          </div>
          <Button variant="primary" disabled={busy || !changed.length} onClick={onReview}>
            {at('راجع وأكّد الحفظ')}{changed.length ? ` (${changed.length})` : ''}
          </Button>
        </div>
      )}
    </div>
  )
}

export default function AdminNotifications({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [loadState, setLoadState] = useState('loading')
  const [stored, setStored] = useState({})
  const [revision, setRevision] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [review, setReview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    setLoadState('loading'); setError('')
    const result = await adminApi('/api/account', { action: 'notification_templates_read' })
    if (!result.ok) {
      setLoadState('error')
      setError(result.error || at('النصوص مش مقروءة من الخادم.'))
      return
    }
    setStored(result.templates || {})
    setRevision(result.revision || null)
    setDrafts({})
    setReview(null)
    setLoadState('ready')
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const edit = (key, field, text) => {
    setMessage(''); setReview(null)
    setDrafts(current => {
      const tpl = NOTIFICATION_TEMPLATES.find(t => t.key === key)
      const base = notificationEditorState(key, stored, current).value || { title: tpl.title, body: tpl.body }
      return { ...current, [key]: { ...base, [field]: text } }
    })
  }
  const backToCode = key => { setMessage(''); setReview(null); setDrafts(current => ({ ...current, [key]: null })) }

  const startReview = () => {
    setError(''); setMessage('')
    const next = {}
    for (const tpl of NOTIFICATION_TEMPLATES) {
      const state = notificationEditorState(tpl.key, stored, drafts)
      if (state.reverted) continue // leaving the key out of the write drops the stored row
      if (!state.differs && !stored[tpl.key]) continue // untouched and never stored: the code text stays the floor
      const checked = validNotificationTemplate(tpl.key, state.value)
      if (!checked.ok) { setError(at(checked.error)); return }
      next[tpl.key] = checked.value
    }
    setReview({ templates: next })
  }

  const confirm = async () => {
    if (!review || busy) return
    setBusy(true); setError('')
    const result = await adminApi('/api/account', { action: 'notification_templates_save', templates: review.templates, confirmed: true, baseRevision: revision })
    setBusy(false)
    if (!result.ok) { setError(result.error || at('الحفظ ما اتأكدش.')); return }
    setStored(result.templates || {})
    setRevision(result.revision || null)
    setDrafts({})
    setReview(null)
    setMessage(at('اتحفظت النصوص. الرسائل الجديدة هتستخدمها.'))
  }

  return (
    <NotificationsView
      loadState={loadState}
      stored={stored}
      drafts={drafts}
      review={review}
      busy={busy}
      error={error}
      message={message}
      onEdit={edit}
      onBackToCode={backToCode}
      onReload={load}
      onReview={startReview}
      onConfirm={confirm}
      onCancelReview={() => setReview(null)}
      lang={lang}
    />
  )
}

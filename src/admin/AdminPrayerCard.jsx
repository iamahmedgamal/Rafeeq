// The prayer card's background, as the owner chooses it.
//
// Three controls, in the order he asked for them: the standing background (any of the presets that ship with the app,
// or a picture he uploads), a list of backgrounds that carry a date range so a Ramadan one arrives and leaves by
// itself, and the app reading the whole thing from the same published settings document it already reads. Nothing set
// here is the flat card exactly as it is today.
//
// The upload is turned into the one image the card accepts before it is published: 1200x498, WebP, inside 50 KB. A
// picture that is too heavy is refused on this screen rather than by the device that has to download it every day.
import { readSettingsVersionPage } from './settingsVersionPages'
import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { activePrayerCardBackground, dataUrlByteSize, prayerCardBackgrounds, PRAYER_CARD_MAX_BYTES, PRAYER_CARD_PRESETS, PRAYER_CARD_SCHEDULED_LIMIT, todayInCairo } from '../utils/prayerCardBackground'
import { versionName, versionWhen } from '../utils/versionHistory'
import { afterRefChange } from './packAutoPublish'
import { adminApi } from './api'
import ConfirmModal from '../components/ui/ConfirmModal'
import PrayerCardFace from '../components/PrayerCardFace'
import { formatPrayerTime } from '../utils/prayerCalendar'
import { prayerLocation, readPrayerSchedule } from '../utils/prayerSchedule'
import { getDatedPrayerState } from '../utils/worshipHelpers'
import { remainingAr, remainingClock } from '../utils/dateFormat'
import DateInput from '../components/ui/DateInput.jsx'
import { useAdminDraftProtection } from './useAdminDraftProtection'
import { Button, Card, PageHeader, inputCls } from './ui'
import { PRAYER_CARD_IMAGE_ERRORS, preparePrayerCardImage } from './prayerCardImage'

const emptyValue = { schemaVersion: 1, default: null, scheduled: [] }
const presetName = id => PRAYER_CARD_PRESETS.find(row => row.id === id)?.name || ''
const srcOf = row => row?.image || PRAYER_CARD_PRESETS.find(item => item.id === row?.preset)?.src || ''
const kb = value => `${(dataUrlByteSize(value) / 1024).toFixed(1)} كيلوبايت`

// The card the app draws, drawn by the app's own component: one definition of the prayer card, so this preview cannot
// show a shape the app does not have. The face carries the app's own next prayer for Cairo, read through the same
// schedule the home card reads: the sample numbers this used to print («العصر 3:47» at ten at night) read as the
// screen's real state to the person opening the dashboard.
function CardLook({ src, label }) {
  const now = new Date()
  const schedule = readPrayerSchedule(prayerLocation('Cairo', null), now)
  const dated = getDatedPrayerState(schedule.snapshot, schedule.calendar, now)
  const next = dated.next
  const [prayerClock, prayerPeriod] = next ? formatPrayerTime(next.time, 'ar').split(' ') : ['', '']
  const msLeft = next ? Math.max(0, next.at - now.getTime()) : null
  return <div>
    <div className="mx-auto w-full max-w-[390px]" dir="rtl">
      <PrayerCardFace photo={src} np={next ? { label: next.label } : null} prayerClock={prayerClock} prayerPeriod={prayerPeriod} clockText={msLeft === null ? '' : remainingClock(msLeft)} remainingLabel={next ? remainingAr(next.minsLeft) : ''} prayerProgress={dated.progress} emptyText="مواقيت الصلاة" onOpen={() => {}} />
    </div>
    <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{label}</p>
  </div>
}

export default function AdminPrayerCard() {
  const [value, setValue] = useState(emptyValue)
  const [base, setBase] = useState(emptyValue)
  const [version, setVersion] = useState(null)
  const [history, setHistory] = useState([])
  const [historyCursor, setHistoryCursor] = useState(null)
  const [historyMore, setHistoryMore] = useState(false)
  const [historyState, setHistoryState] = useState('idle')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [review, setReview] = useState(null)
  const [reviewError, setReviewError] = useState('')
  const lock = useRef(false)
  const historyLock = useRef(false)
  const historyEpoch = useRef(0)
  const uploadTarget = useRef('')
  const fileInput = useRef(null)
  const dirty = JSON.stringify(value) !== JSON.stringify(base)
  useAdminDraftProtection(dirty, busy)

  // The document is what this screen cannot work without; the version list is a convenience. A history read that fails
  // says so on its own card and leaves choosing and publishing open, instead of locking the whole screen because one
  // query was refused.
  const refresh = async () => {
    historyEpoch.current++
    setLoading(true)
    setVersion(null)
    try {
      const head = await getDocFromServer(doc(db, 'settings', 'prayerCard'))
      const stored = head.exists() ? prayerCardBackgrounds(head.data()) : null
      const next = stored || emptyValue
      setValue(next)
      setBase(next)
      setVersion(head.data()?.version || '')
      setLoading(false)
      await loadHistory(false)
    } catch {
      setMessage('خلفية الكارت ما اتقرتش من الخادم. الحفظ مقفول ومسودتك لسه موجودة.')
      setHistoryState('error')
    } finally { setLoading(false) }
  }
  const loadHistory = async (append = false) => {
    if (historyLock.current || busy || loading || review) return
    historyLock.current = true
    const epoch = historyEpoch.current
    setHistoryState('loading')
    try {
      const page = await readSettingsVersionPage('prayerCard', append ? historyCursor : null)
      if (epoch !== historyEpoch.current) return
      setHistory(previous => append ? [...new Map([...previous, ...page.rows].map(row => [row.id, row])).values()] : page.rows)
      setHistoryCursor(page.cursor)
      setHistoryMore(page.more)
      setHistoryState('ready')
    } catch { if (epoch === historyEpoch.current) setHistoryState('error') } finally { historyLock.current = false }
  }
  useEffect(() => { refresh() }, [])

  const patch = next => { setValue(current => ({ ...current, ...next })); setMessage('') }
  const setDefault = row => patch({ default: row })
  const patchRow = (id, fields) => patch({ scheduled: value.scheduled.map(row => row.id === id ? { ...row, ...fields } : row) })
  const addRow = () => {
    if (value.scheduled.length >= PRAYER_CARD_SCHEDULED_LIMIT) { setMessage(`الحد ${PRAYER_CARD_SCHEDULED_LIMIT} خلفية بمواعيد.`); return }
    patch({ scheduled: [...value.scheduled, { id: 'bg_' + Date.now().toString(36), name: '', preset: PRAYER_CARD_PRESETS[0].id, from: '', to: '' }] })
  }
  const removeRow = id => patch({ scheduled: value.scheduled.filter(row => row.id !== id) })

  const pickImage = target => { uploadTarget.current = target; fileInput.current?.click() }
  const onFile = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const target = uploadTarget.current
    setBusy(true)
    try {
      const { dataUrl } = await preparePrayerCardImage(file)
      const row = { image: dataUrl }
      if (target === 'default') setDefault(row)
      else patchRow(target, { ...row, preset: '' })
      setMessage(`الصورة جاهزة: WebP بمقاس 1200×498 ووزن ${kb(dataUrl)}. مش منشورة لسه.`)
    } catch (error) { setMessage(PRAYER_CARD_IMAGE_ERRORS[error?.message] || PRAYER_CARD_IMAGE_ERRORS.broken) } finally { setBusy(false) }
  }

  // The one reason the draft cannot be published, named the way this screen can fix it. The server repeats these
  // checks; this one exists so the button says no here rather than after a round trip.
  const draftProblem = () => {
    const rows = value.scheduled
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const label = `الخلفية رقم ${i + 1}`
      if (!row.name.trim()) return `${label}: الاسم ناقص.`
      if (!row.preset && !row.image) return `${label}: اختار صورة جاهزة أو ارفع صورة.`
      if (!row.from && !row.to) return `${label}: محتاجة تاريخ بداية أو نهاية، وإلا مكانها الخلفية الأساسية.`
      if (row.from && row.to && row.from > row.to) return `${label}: تاريخ البداية بعد النهاية.`
    }
    return null
  }
  const propose = restore => {
    if (lock.current || busy || loading || version === null) return
    if (restore) {
      const old = history.find(row => row.id === restore)
      if (!old) { setMessage('الإصدار مش موجود في السجل المحمّل.'); return }
      setReviewError('')
      setReview({ restore, restoreValue: old.value, baseVersion: version, title: 'استرجاع إصدار خلفية الكارت' })
      return
    }
    const problem = draftProblem()
    if (problem) { setMessage(problem); return }
    const normalized = prayerCardBackgrounds(value)
    if (!normalized) { setMessage('الوثيقة مش صالحة للنشر. راجع الصور والتواريخ.'); return }
    setReviewError('')
    setReview({ value: normalized, baseVersion: version, title: 'نشر خلفية كارت الصلاة' })
  }
  const save = async () => {
    if (lock.current || !review || reviewError) return
    lock.current = true
    setBusy(true)
    const approved = review
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind: 'prayerCard', baseVersion: approved.baseVersion, ...(approved.restore ? { version: approved.restore, expectedRestoreValue: approved.restoreValue } : { value: approved.value }) })
      if (!result.ok) { setReviewError(result.error || 'تعذر الحفظ. ألغِ المراجعة وحدّث المصدر قبل المحاولة.'); return }
      setReview(null)
      // Publishing the settings document is only half the trip: the device reads the packed copy, so the pack has to be
      // re-rendered or the new background waits for the next unrelated publish.
      const queued = afterRefChange('prayerCard')
      await refresh()
      setMessage(`تم الحفظ${result.version ? ' (' + versionName({ id: result.version }) + ')' : ''}. ${queued ? 'التغيير بيوصل للأجهزة في دقايق.' : 'الباكدج ما اتصفّش للنشر، فالتغيير هيوصل مع أول نشر باكدجات جاي.'}`)
    } finally { lock.current = false; setBusy(false) }
  }

  const today = todayInCairo()
  const active = activePrayerCardBackground(value, today)
  const activeLabel = !active ? 'الكارت فاضي زي ما هو' : active.source === 'preset' ? `صورة جاهزة: ${active.name}` : 'صورة مرفوعة'
  const chosenDefault = value.default?.image ? 'upload' : value.default?.preset || ''

  return <div className="space-y-4">
    <PageHeader title="خلفية كارت الصلاة" subtitle="صورة بتتحط ورا محتوى الكارت، من غير أي تغيير في شكل الكارت أو مقاسه. التغيير بيوصل للمستخدمين في دقايق من غير تحديث للتطبيق، والكارت بيرجع زي ما هو لو مفيش حاجة مختارة." actions={<Button onClick={() => { if (!dirty || window.confirm('فيه تغييرات مش منشورة. تسيبها؟')) refresh() }} disabled={busy || loading || !!review}>تحديث</Button>} />
    <fieldset disabled={busy || loading || !!review} className="min-w-0 space-y-4">
      <Card title="الخلفية الأساسية" subtitle="اللي بتظهر طول السنة. اختار «بدون» لو عايز الكارت فاضي زي ما هو.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <button type="button" onClick={() => setDefault(null)} className={'rounded-xl border p-2 text-start ' + (chosenDefault === '' ? 'border-brand ring-2 ring-brand/30' : 'border-line dark:border-night-line')}>
            <span className="block h-16 w-full rounded-lg border border-line bg-nile dark:border-night-line" aria-hidden="true" />
            <span className="mt-1.5 block text-xs font-bold">بدون (زي ما هو)</span>
          </button>
          {PRAYER_CARD_PRESETS.map(preset => <button key={preset.id} type="button" disabled={!preset.ready} onClick={() => setDefault({ preset: preset.id })} className={'rounded-xl border p-2 text-start disabled:opacity-60 ' + (chosenDefault === preset.id ? 'border-brand ring-2 ring-brand/30' : 'border-line dark:border-night-line')}>
            {preset.ready
              ? <img src={preset.src} alt="" className="h-16 w-full rounded-lg object-cover" />
              : <span className="grid h-16 w-full place-items-center rounded-lg border border-dashed border-line px-1 text-center text-[12px] font-bold dark:border-night-line">الصورة في الطريق</span>}
            <span className="mt-1.5 block text-xs font-bold">{preset.name}</span>
            {!preset.ready && <span className="block text-[12px] text-slate-500 dark:text-slate-400">مستنية الصورة المرخّصة</span>}
          </button>)}
          <button type="button" onClick={() => pickImage('default')} className={'rounded-xl border p-2 text-start ' + (chosenDefault === 'upload' ? 'border-brand ring-2 ring-brand/30' : 'border-line dark:border-night-line')}>
            {value.default?.image ? <img src={value.default.image} alt="" className="h-16 w-full rounded-lg object-cover" /> : <span aria-hidden="true" className="grid h-16 w-full place-items-center rounded-lg border border-dashed border-line text-lg font-bold dark:border-night-line">+</span>}
            <span className="mt-1.5 block text-xs font-bold">ارفع صورة من جهازك</span>
          </button>
        </div>
        {value.default?.image && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">وزن الصورة المرفوعة: {kb(value.default.image)} من أصل {PRAYER_CARD_MAX_BYTES / 1024} كيلوبايت.</p>}
      </Card>

      <Card title="خلفيات بمواعيد" subtitle="كل واحدة بتشتغل لوحدها في الفترة بتاعتها وبعدها الكارت بيرجع للأساسية. لو أكتر من واحدة سارية في نفس اليوم، اللي بدايتها أحدث هي اللي تظهر." actions={<Button onClick={addRow} disabled={value.scheduled.length >= PRAYER_CARD_SCHEDULED_LIMIT}>أضف خلفية بموعد</Button>}>
        {!value.scheduled.length && <p className="rounded-xl bg-paper p-3 text-xs font-bold dark:bg-night">مفيش خلفيات بمواعيد. مثال: خلفية رمضان من أول رمضان لحد آخر العيد، وبعدها ترجع الأساسية لوحدها.</p>}
        <div className="space-y-3">
          {value.scheduled.map((row, index) => <div key={row.id} className="rounded-xl border border-line p-3 dark:border-night-line">
            <div className="flex flex-wrap items-end gap-2">
              <label className="grid min-w-[10rem] flex-1 gap-1 text-xs font-bold">الاسم (لك في الداشبورد)
                <input className={inputCls} maxLength={60} value={row.name} onChange={event => patchRow(row.id, { name: event.target.value })} placeholder="رمضان 1448" />
              </label>
              <label className="grid min-w-[10rem] flex-1 gap-1 text-xs font-bold">الصورة الجاهزة
                <select className={inputCls} value={row.image ? '' : row.preset} disabled={Boolean(row.image)} onChange={event => patchRow(row.id, { preset: event.target.value })}>
                  <option value="">بدون</option>
                  {PRAYER_CARD_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-bold">من
                <DateInput className={inputCls} value={row.from || ''} onChange={event => patchRow(row.id, { from: event.target.value })} />
              </label>
              <label className="grid gap-1 text-xs font-bold">لحد
                <DateInput className={inputCls} value={row.to || ''} onChange={event => patchRow(row.id, { to: event.target.value })} />
              </label>
              <Button onClick={() => pickImage(row.id)}>ارفع صورة</Button>
              <Button variant="danger" onClick={() => removeRow(row.id)}>شيل</Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {srcOf(row) ? <img src={srcOf(row)} alt="" className="h-12 w-36 rounded-lg object-cover" /> : <span className="grid h-12 w-36 place-items-center rounded-lg border border-dashed border-line text-xs dark:border-night-line">مفيش صورة</span>}
              {row.image && <span className="text-xs text-slate-500 dark:text-slate-400">صورة مرفوعة · {kb(row.image)}</span>}
              {row.image && <Button onClick={() => patchRow(row.id, { image: '', preset: PRAYER_CARD_PRESETS[0].id })}>شيل الصورة المرفوعة</Button>}
              <span className="text-xs text-slate-500 dark:text-slate-400">{row.from || row.to ? `${row.from || 'من غير بداية'} → ${row.to || 'من غير نهاية'}` : 'محتاجة تاريخ بداية أو نهاية'}</span>
              <span className="text-xs font-bold">{index + 1}</span>
            </div>
          </div>)}
        </div>
      </Card>

      <Card title="المعاينة" subtitle={`اللي هيظهر النهارده (${today} بتوقيت القاهرة): ${activeLabel}`}>
        <CardLook src={active?.src || ''} label={activeLabel} />
        {dirty && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-2 text-xs font-bold text-amber-800 dark:bg-night dark:text-amber-200">فيه تغييرات مش منشورة. المعاينة فوق بتعرض اللي هيظهر بعد النشر.</p>}
      </Card>

      <Card title="النشر">
        <p className="text-xs text-slate-600 dark:text-slate-300">النشر بيحفظ الوثيقة اللي التطبيق بيقراها. الصور الجاهزة جوه التطبيق نفسه، والصورة المرفوعة بتتحفظ مع الوثيقة، فالجهاز بيعرضها وهو أوفلاين بعد أول قراءة.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" disabled={busy || version === null || !dirty} onClick={() => propose(null)}>مراجعة ونشر</Button>
        </div>
        {version === null && !loading && <p role="alert" className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-300">الحفظ مقفول: الوثيقة ما اتقرتش من الخادم. اضغط «تحديث».</p>}
        {message && <p role="status" className="mt-3 text-sm">{message}</p>}
      </Card>

      <Card title="إصدارات خلفية الكارت">
        {historyState === 'ready' && !history.length && <p className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">مفيش إصدارات محفوظة لسه.</p>}
        <div className="my-2 flex flex-wrap gap-2">
          <Button disabled={historyState === 'loading'} onClick={() => loadHistory(false)}>تحديث السجل</Button>
          {historyMore && <Button disabled={historyState === 'loading'} onClick={() => loadHistory(true)}>تحميل إصدارات إضافية</Button>}
        </div>
        {historyState === 'loading' && <p role="status">جاري قراءة السجل…</p>}
        {historyState === 'error' && <p role="alert">السجل ما اتحمّلش. جرّب تاني.</p>}
        {history.map(row => <div key={row.id} className="flex flex-wrap items-center gap-2 py-1 text-sm">
          <div className="min-w-0">
            <bdi className="block">{versionWhen(row.publishedAt)}</bdi>
            <bdi className="block text-xs font-bold">{versionName(row)}</bdi>
            {row.id === version && <bdi className="block text-xs font-bold">· الحالية</bdi>}
          </div>
          <Button disabled={busy || version === row.id || version === null} onClick={() => propose(row.id)}>استرجاع</Button>
        </div>)}
      </Card>
    </fieldset>
    <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={onFile} />
    {loading && <p role="status">جاري تحميل خلفية الكارت من الخادم…</p>}
    <ConfirmModal open={!!review} title={review?.title} confirmText="تأكيد النشر" confirmDisabled={busy || !!reviewError} cancelDisabled={busy} error={reviewError} onCancel={() => { if (!busy) setReview(null) }} onConfirm={save}
      message={<span className="block max-h-[50dvh] overflow-y-auto break-words">
        {review?.restore ? <span className="block">الاسترجاع بيحفظ الإصدار القديم كإصدار جديد. سجل الإصدارات مش بيتحذف.</span> : <span className="block">
          الخلفية الأساسية: {review?.value?.default ? (review.value.default.image ? `صورة مرفوعة (${kb(review.value.default.image)})` : presetName(review.value.default.preset)) : 'بدون، الكارت زي ما هو'}.
          {review?.value?.scheduled?.length ? review.value.scheduled.map(row => <span key={row.id} className="mt-1 block">· {row.name}: {row.image ? 'صورة مرفوعة' : presetName(row.preset)} من {row.from || 'بدون بداية'} لحد {row.to || 'بدون نهاية'}</span>) : <span className="mt-1 block">· مفيش خلفيات بمواعيد.</span>}
        </span>}
        <span className="mt-2 block">أي تغيير متزامن في الإصدار بيوقف الحفظ. الإلغاء بيحتفظ بالمسودة.</span>
      </span>} />
  </div>
}

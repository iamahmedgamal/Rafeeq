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
import { getDatedPrayerState, fastingForDay, prayerDayLabel } from '../utils/worshipHelpers'
import { dayHijri, nextDateKey } from '../utils/dailyEvents'
import { FRIDAY_KAHF_LINE, liveLineForDay, weekdayOfKey } from '../utils/liveLine'
import { remainingAr, remainingClock } from '../utils/dateFormat'
import DateInput from '../components/ui/DateInput.jsx'
import { useAdminDraftProtection } from './useAdminDraftProtection'
import { Button, Card, PageHeader, inputCls } from './ui'
import { PRAYER_CARD_IMAGE_ERRORS, preparePrayerCardImage } from './prayerCardImage'
import { adminDir, adminText } from './adminI18n'
import { confirmAction } from './confirmAction'

const emptyValue = { schemaVersion: 1, default: null, scheduled: [] }
const presetName = id => PRAYER_CARD_PRESETS.find(row => row.id === id)?.name || ''
const srcOf = row => row?.image || PRAYER_CARD_PRESETS.find(item => item.id === row?.preset)?.src || ''
const kb = (value, lang = 'ar') => `${(dataUrlByteSize(value) / 1024).toFixed(1)} ${lang === 'en' ? 'KB' : 'كيلوبايت'}`

// The card the app draws, drawn by the app's own component: one definition of the prayer card, so this preview cannot
// show a shape the app does not have. The face carries the app's own next prayer for Cairo, read through the same
// schedule the home card reads: the sample numbers this used to print («العصر 3:47» at ten at night) read as the
// screen's real state to the person opening the dashboard.
function CardLook({ src, label, heading, countdownLabel }) {
  const now = new Date()
  const schedule = readPrayerSchedule(prayerLocation('Cairo', null), now)
  const dated = getDatedPrayerState(schedule.snapshot, schedule.calendar, now)
  const next = dated.next
  const [prayerClock, prayerPeriod] = next ? formatPrayerTime(next.time, 'ar').split(' ') : ['', '']
  const msLeft = next ? Math.max(0, next.at - now.getTime()) : null
  // The preview carries every element the home card carries — the day label («غدًا») and the live
  // line included — derived through the same resolvers HomeHub uses, so «اللي هيظهر» is not a
  // card with pieces missing.
  const todayKey = dated.todayKey
  const todayCalendarDay = schedule.calendar?.find?.(day => day?.dateKey === todayKey) || null
  const todayHijriDay = dayHijri({ dateKey: todayKey, calendarDay: todayCalendarDay, snapshot: schedule.snapshot })
  const tomorrowKey = nextDateKey(todayKey)
  const tomorrowCalendarDay = schedule.calendar?.find?.(day => day?.dateKey === tomorrowKey) || null
  const tomorrowHijriDay = todayHijriDay?.date ? dayHijri({ dateKey: tomorrowKey, calendarDay: tomorrowCalendarDay, snapshot: schedule.snapshot }) : null
  const fastingToday = todayHijriDay?.date ? fastingForDay(todayHijriDay.date, now, schedule.snapshot?.timezone, { unresolved: !todayHijriDay.resolved }) : null
  const resolvedLine = todayHijriDay?.date ? liveLineForDay({ dateKey: todayKey, hijri: todayHijriDay.date, resolved: todayHijriDay.resolved, hijriSource: todayHijriDay.source, tomorrowHijri: tomorrowHijriDay?.date || '', tomorrowResolved: tomorrowHijriDay?.resolved === true, fasting: fastingToday }) : null
  const liveLine = weekdayOfKey(todayKey) === 5
    ? (() => { const [occasion, ...rest] = FRIDAY_KAHF_LINE.split(' · '); return { occasion, detail: rest.join(' · ') } })()
    : (resolvedLine && resolvedLine.kind !== 'boundary' ? (() => { const short = resolvedLine.detail.split('.')[0].trim(); return { occasion: resolvedLine.title, detail: (short && (resolvedLine.title + ' · ' + short).length <= 32) ? short : '' } })() : null)
  const npDay = next?.dateKey ? prayerDayLabel(next.dateKey, todayKey, 'ar') : ''
  return <figure className="min-w-0" aria-label={heading}>
    <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
      <span className="text-xs font-bold text-nile dark:text-white">{heading}</span>
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{countdownLabel}</span>
    </figcaption>
    <div className="mx-auto w-full max-w-[390px]" dir="rtl">
      <PrayerCardFace photo={src} np={next ? { label: next.label } : null} npDay={npDay} prayerClock={prayerClock} prayerPeriod={prayerPeriod} clockText={msLeft === null ? '' : remainingClock(msLeft)} remainingLabel={next ? remainingAr(next.minsLeft) : ''} prayerProgress={dated.progress} liveLine={liveLine} emptyText="مواقيت الصلاة" onOpen={() => {}} />
    </div>
    <p className="mt-2 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</p>
  </figure>
}

function SelectedBadge({ label }) {
  return <span className="absolute end-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white shadow"><span aria-hidden="true">✓</span>{label}</span>
}

export default function AdminPrayerCard({ lang = 'ar' } = {}) {
  const at = (ar, vars) => adminText(lang, ar, vars)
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
      setMessage(at('خلفية الكارت ما اتقرتش من الخادم. الحفظ مقفول ومسودتك لسه موجودة.'))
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
    if (value.scheduled.length >= PRAYER_CARD_SCHEDULED_LIMIT) { setMessage(at('الحد {n} خلفية بمواعيد.', { n: PRAYER_CARD_SCHEDULED_LIMIT })); return }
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
      setMessage(at('الصورة جاهزة: WebP بمقاس 1200×498 ووزن {size}. مش منشورة لسه.', { size: kb(dataUrl, lang) }))
    } catch (error) { setMessage(at(PRAYER_CARD_IMAGE_ERRORS[error?.message] || PRAYER_CARD_IMAGE_ERRORS.broken)) } finally { setBusy(false) }
  }

  // The one reason the draft cannot be published, named the way this screen can fix it. The server repeats these
  // checks; this one exists so the button says no here rather than after a round trip.
  const draftProblem = () => {
    const rows = value.scheduled
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const label = at('الخلفية رقم {n}', { n: i + 1 })
      if (!row.name.trim()) return at('{label}: الاسم ناقص.', { label })
      if (!row.preset && !row.image) return at('{label}: اختار صورة جاهزة أو ارفع صورة.', { label })
      if (!row.from && !row.to) return at('{label}: محتاجة تاريخ بداية أو نهاية، وإلا مكانها الخلفية الأساسية.', { label })
      if (row.from && row.to && row.from > row.to) return at('{label}: تاريخ البداية بعد النهاية.', { label })
    }
    return null
  }
  const propose = restore => {
    if (lock.current || busy || loading || version === null) return
    if (restore) {
      const old = history.find(row => row.id === restore)
      if (!old) { setMessage(at('الإصدار مش موجود في السجل المحمّل.')); return }
      setReviewError('')
      setReview({ restore, restoreValue: old.value, baseVersion: version, title: at('استرجاع إصدار خلفية الكارت') })
      return
    }
    const problem = draftProblem()
    if (problem) { setMessage(problem); return }
    const normalized = prayerCardBackgrounds(value)
    if (!normalized) { setMessage(at('الوثيقة مش صالحة للنشر. راجع الصور والتواريخ.')); return }
    setReviewError('')
    setReview({ value: normalized, baseVersion: version, title: at('نشر خلفية كارت الصلاة') })
  }
  const save = async () => {
    if (lock.current || !review || reviewError) return
    lock.current = true
    setBusy(true)
    const approved = review
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind: 'prayerCard', baseVersion: approved.baseVersion, ...(approved.restore ? { version: approved.restore, expectedRestoreValue: approved.restoreValue } : { value: approved.value }) })
      if (!result.ok) { setReviewError(result.error || at('تعذر الحفظ. ألغِ المراجعة وحدّث المصدر قبل المحاولة.')); return }
      setReview(null)
      // Publishing the settings document is only half the trip: the device reads the packed copy, so the pack has to be
      // re-rendered or the new background waits for the next unrelated publish.
      const queued = afterRefChange('prayerCard')
      await refresh()
      setMessage(at('تم الحفظ{version}. {detail}', { version: result.version ? ' (' + versionName({ id: result.version }, lang) + ')' : '', detail: at(queued ? 'التغيير بيوصل للأجهزة في دقايق.' : 'الباكدج ما اتصفّش للنشر، فالتغيير هيوصل مع أول نشر باكدجات جاي.') }))
    } finally { lock.current = false; setBusy(false) }
  }

  const today = todayInCairo()
  const active = activePrayerCardBackground(value, today)
  const activeLabel = !active ? at('الكارت فاضي زي ما هو') : active.source === 'preset' ? at('صورة جاهزة: {name}', { name: at(active.name) }) : at('صورة مرفوعة')
  const chosenDefault = value.default?.image ? 'upload' : value.default?.preset || ''
  function tileCls(selected) { return 'relative min-h-11 rounded-xl border-2 p-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-2 ' + (selected ? 'border-brand bg-mint-wash ring-2 ring-brand/40 dark:bg-brand/20' : 'border-line hover:border-brand/50 dark:border-night-line') }
  const publishProblem = dirty ? draftProblem() : null
  const publishReason = busy ? at('النشر مقفول مؤقتًا: فيه عملية شغالة دلوقتي. استنى تخلص.')
    : loading ? at('النشر مقفول مؤقتًا: لسه بنقرأ الخلفية الحالية من الخادم.')
    : review ? at('النشر مقفول مؤقتًا: نافذة المراجعة مفتوحة. أكّد أو ألغِ الأول.')
    : version === null ? at('الحفظ مقفول: الوثيقة ما اتقرتش من الخادم. اضغط «تحديث».')
    : !dirty ? at('مفيش تغييرات جديدة للنشر. عدّل حاجة الأول وهيتفتح الزر.')
    : publishProblem

  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('خلفية كارت الصلاة')} subtitle={at('صورة بتتحط ورا محتوى الكارت، من غير أي تغيير في شكل الكارت أو مقاسه. التغيير بيوصل للمستخدمين في دقايق من غير تحديث للتطبيق، والكارت بيرجع زي ما هو لو مفيش حاجة مختارة.')} actions={<Button onClick={async () => { if (!dirty || await confirmAction({message: at('فيه تغييرات مش منشورة. تسيبها؟')})) refresh() }} disabled={busy || loading || !!review}>{at('تحديث')}</Button>} />
    <fieldset disabled={busy || loading || !!review} className="min-w-0 space-y-4">
      <Card title={at('الخلفية الأساسية')} subtitle={at('اللي بتظهر طول السنة. اختار «بدون» لو عايز الكارت فاضي زي ما هو.')}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          <button type="button" aria-pressed={chosenDefault === ''} onClick={() => setDefault(null)} className={tileCls(chosenDefault === '')}>
            {chosenDefault === '' && <SelectedBadge label={at('المختارة')} />}
            <span className="block aspect-[1200/498] w-full rounded-lg border border-line bg-nile dark:border-night-line" aria-hidden="true" />
            <span className="mt-1.5 block text-xs font-bold">{at('بدون (زي ما هو)')}</span>
            {chosenDefault === '' && <span className="block text-xs font-bold text-brand dark:text-brand-light">{at('دي الخلفية المختارة حاليًا')}</span>}
          </button>
          {PRAYER_CARD_PRESETS.map(preset => <button key={preset.id} type="button" aria-pressed={chosenDefault === preset.id} disabled={!preset.ready} onClick={() => setDefault({ preset: preset.id })} className={tileCls(chosenDefault === preset.id) + ' disabled:opacity-60'}>
            {chosenDefault === preset.id && <SelectedBadge label={at('المختارة')} />}
            {preset.ready
              ? <img src={preset.src} alt="" className="aspect-[1200/498] w-full rounded-lg object-cover" />
              : <span className="grid aspect-[1200/498] w-full place-items-center rounded-lg border border-dashed border-line px-1 text-center text-[12px] font-bold dark:border-night-line">{at('الصورة في الطريق')}</span>}
            <span className="mt-1.5 block text-xs font-bold">{at(preset.name)}</span>
            {chosenDefault === preset.id && <span className="block text-xs font-bold text-brand dark:text-brand-light">{at('دي الخلفية المختارة حاليًا')}</span>}
            {!preset.ready && <span className="block text-[12px] text-slate-500 dark:text-slate-400">{at('مستنية الصورة المرخّصة')}</span>}
          </button>)}
          <button type="button" aria-pressed={chosenDefault === 'upload'} onClick={() => pickImage('default')} className={tileCls(chosenDefault === 'upload')}>
            {chosenDefault === 'upload' && <SelectedBadge label={at('المختارة')} />}
            {value.default?.image ? <img src={value.default.image} alt="" className="aspect-[1200/498] w-full rounded-lg object-cover" /> : <span aria-hidden="true" className="grid aspect-[1200/498] w-full place-items-center rounded-lg border border-dashed border-line text-lg font-bold dark:border-night-line">+</span>}
            <span className="mt-1.5 block text-xs font-bold">{at('ارفع صورة من جهازك')}</span>
            <span className="block text-xs text-slate-600 dark:text-slate-300">{chosenDefault === 'upload' ? at('دي الخلفية المختارة حاليًا') : at('بديل للصور الجاهزة')}</span>
          </button>
        </div>
        {value.default?.image && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{at('وزن الصورة المرفوعة: {size} من أصل {max} كيلوبايت.', { size: kb(value.default.image, lang), max: PRAYER_CARD_MAX_BYTES / 1024 })}</p>}
      </Card>

      <Card title={at('خلفيات بمواعيد')} subtitle={at('كل واحدة بتشتغل لوحدها في الفترة بتاعتها وبعدها الكارت بيرجع للأساسية. لو أكتر من واحدة سارية في نفس اليوم، اللي بدايتها أحدث هي اللي تظهر.')} actions={<Button onClick={addRow} disabled={value.scheduled.length >= PRAYER_CARD_SCHEDULED_LIMIT}>{at('أضف خلفية بموعد')}</Button>}>
        {value.scheduled.length >= PRAYER_CARD_SCHEDULED_LIMIT && <p role="status" className="mb-2 text-xs font-bold text-amber-800 dark:text-amber-200">{at('وصلت لحد الخلفيات بمواعيد ({n}). شيل واحدة عشان تضيف غيرها.', { n: PRAYER_CARD_SCHEDULED_LIMIT })}</p>}
        {!value.scheduled.length && <p className="rounded-xl bg-paper p-3 text-xs font-bold dark:bg-night">{at('مفيش خلفيات بمواعيد. مثال: خلفية رمضان من أول رمضان لحد آخر العيد، وبعدها ترجع الأساسية لوحدها.')}</p>}
        <div className="space-y-3">
          {value.scheduled.map((row, index) => <div key={row.id} className="rounded-xl border border-line p-3 dark:border-night-line">
            <div className="flex flex-wrap items-end gap-2">
              <label className="grid min-w-[10rem] flex-1 gap-1 text-xs font-bold">{at('الاسم (لك في الداشبورد)')}<input className={inputCls} maxLength={60} value={row.name} onChange={event => patchRow(row.id, { name: event.target.value })} placeholder={at('رمضان 1448')} />
              </label>
              <label className="grid min-w-[10rem] flex-1 gap-1 text-xs font-bold">{at('الصورة الجاهزة')}<select className={inputCls} value={row.image ? '' : row.preset} disabled={Boolean(row.image)} onChange={event => patchRow(row.id, { preset: event.target.value })}>
                  <option value="">{at('بدون')}</option>
                  {PRAYER_CARD_PRESETS.map(preset => <option key={preset.id} value={preset.id} disabled={!preset.ready}>{at(preset.name)}{preset.ready ? '' : at(' (الصورة في الطريق)')}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-bold">{at('من')}<DateInput lang={lang} className={inputCls} value={row.from || ''} onChange={event => patchRow(row.id, { from: event.target.value })} />
              </label>
              <label className="grid gap-1 text-xs font-bold">{at('لحد')}<DateInput lang={lang} className={inputCls} value={row.to || ''} onChange={event => patchRow(row.id, { to: event.target.value })} />
              </label>
              <Button onClick={() => pickImage(row.id)}>{at('ارفع صورة')}</Button>
              <Button variant="danger" onClick={async () => { if (await confirmAction({message: at('تشيل الخلفية المجدولة دي من المسودة؟ النشر بس هو اللي بيوصّل الحذف للمستخدمين.')})) removeRow(row.id) }}>{at('شيل')}</Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {srcOf(row) ? <img src={srcOf(row)} alt="" className="aspect-[1200/498] w-36 rounded-lg object-cover" /> : <span className="grid h-12 w-36 place-items-center rounded-lg border border-dashed border-line text-xs dark:border-night-line">{at('مفيش صورة')}</span>}
              {row.image && <span className="text-xs text-slate-500 dark:text-slate-400">{at('صورة مرفوعة · {size}', { size: kb(row.image, lang) })}</span>}
              {row.image && <Button onClick={() => patchRow(row.id, { image: '', preset: PRAYER_CARD_PRESETS[0].id })}>{at('شيل الصورة المرفوعة')}</Button>}
              <span className="text-xs text-slate-500 dark:text-slate-400">{row.from || row.to ? `${row.from || at('من غير بداية')} → ${row.to || at('من غير نهاية')}` : at('محتاجة تاريخ بداية أو نهاية')}</span>
              <span className="text-xs font-bold">{index + 1}</span>
            </div>
          </div>)}
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      <Card title={at('المعاينة')} subtitle={at('اللي هيظهر النهارده ({today} بتوقيت القاهرة): {label}', { today, label: activeLabel })}>
        <CardLook src={active?.src || ''} label={activeLabel} heading={at('معاينة حية لكارت الصلاة')} countdownLabel={at('العد التنازلي للصلاة الجاية')} />
        {dirty && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-2 text-xs font-bold text-amber-800 dark:bg-night dark:text-amber-200">{at('فيه تغييرات مش منشورة. المعاينة فوق بتعرض اللي هيظهر بعد النشر.')}</p>}
      </Card>

      <Card title={at('النشر')}>
        <p className="text-xs text-slate-600 dark:text-slate-300">{at('النشر بيحفظ الوثيقة اللي التطبيق بيقراها. الصور الجاهزة جوه التطبيق نفسه، والصورة المرفوعة بتتحفظ مع الوثيقة، فالجهاز بيعرضها وهو أوفلاين بعد أول قراءة.')}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="primary" disabled={Boolean(publishReason)} aria-describedby={publishReason ? 'prayer-card-publish-reason' : undefined} onClick={() => propose(null)}>{at('مراجعة ونشر')}</Button>
          {publishReason
            ? <p id="prayer-card-publish-reason" role={version === null && !loading ? 'alert' : 'status'} className={'min-w-0 flex-1 rounded-lg px-2.5 py-2 text-xs font-bold ' + (version === null && !loading ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'bg-amber-50 text-amber-900 dark:bg-night dark:text-amber-200')}>{at('زر النشر مقفول: {reason}', { reason: publishReason })}</p>
            : <p role="status" className="min-w-0 flex-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-mint">{at('جاهز للنشر: اضغط «مراجعة ونشر» وراجع قبل التأكيد.')}</p>}
        </div>
        {message && <p role="status" className="mt-3 text-sm">{message}</p>}
      </Card>
      </div>

      <Card title={at('إصدارات خلفية الكارت')}>
        {historyState === 'ready' && !history.length && <p className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{at('مفيش إصدارات محفوظة لسه.')}</p>}
        <div className="my-2 flex flex-wrap gap-2">
          <Button disabled={historyState === 'loading'} onClick={() => loadHistory(false)}>{at('تحديث السجل')}</Button>
          {historyMore && <Button disabled={historyState === 'loading'} onClick={() => loadHistory(true)}>{at('تحميل إصدارات إضافية')}</Button>}
        </div>
        {historyState === 'loading' && <p role="status">{at('جاري قراءة السجل…')}</p>}
        {historyState === 'error' && <p role="alert">{at('السجل ما اتحمّلش. جرّب تاني.')}</p>}
        {history.map(row => <div key={row.id} className="flex flex-wrap items-center gap-2 py-1 text-sm">
          <div className="min-w-0">
            <bdi className="block">{versionWhen(row.publishedAt, lang)}</bdi>
            <bdi className="block text-xs font-bold">{versionName(row, lang)}</bdi>
            {row.id === version && <bdi className="block text-xs font-bold">{at('· الحالية')}</bdi>}
          </div>
          <Button disabled={busy || version === row.id || version === null} onClick={() => propose(row.id)}>{at('استرجاع')}</Button>
        </div>)}
      </Card>
    </fieldset>
    <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={onFile} />
    {loading && <p role="status">{at('جاري تحميل خلفية الكارت من الخادم…')}</p>}
    <ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={review?.title} confirmText={at('تأكيد النشر')} confirmDisabled={busy || !!reviewError} cancelDisabled={busy} error={reviewError} onCancel={() => { if (!busy) setReview(null) }} onConfirm={save}
      message={<span className="block max-h-[50dvh] overflow-y-auto break-words">
        {review?.restore ? <span className="block">{at('الاسترجاع بيحفظ الإصدار القديم كإصدار جديد. سجل الإصدارات مش بيتحذف.')}</span> : <span className="block">
          {at('الخلفية الأساسية: {value}.', { value: review?.value?.default ? (review.value.default.image ? at('صورة مرفوعة ({size})', { size: kb(review.value.default.image, lang) }) : at(presetName(review.value.default.preset))) : at('بدون، الكارت زي ما هو') })}
          {review?.value?.scheduled?.length ? review.value.scheduled.map(row => <span key={row.id} className="mt-1 block">{at('· {name}: {image} من {from} لحد {to}', { name: row.name, image: row.image ? at('صورة مرفوعة') : at(presetName(row.preset)), from: row.from || at('بدون بداية'), to: row.to || at('بدون نهاية') })}</span>) : <span className="mt-1 block">{at('· مفيش خلفيات بمواعيد.')}</span>}
        </span>}
        <span className="mt-2 block">{at('أي تغيير متزامن في الإصدار بيوقف الحفظ. الإلغاء بيحتفظ بالمسودة.')}</span>
      </span>} />
  </div>
}

import { useEffect, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { confirmAction } from './confirmAction'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'
import { arDate, arDateTime, dmyToIso, isoToDmy, HIJRI_MONTHS_AR } from '../utils/dateFormat.js'
import { mergeMonthRows, monthRow, HIJRI_MONTHS_DOC } from '../utils/hijriMonths.js'
import { REVISION_UNREAD, saveBlockedReason } from './hijriSaveGate.js'
import CardState from './CardState'
import DateInput from '../components/ui/DateInput.jsx'
import { withDeadline } from './queueState'
import LastRead, { useReadState } from './LastReadLine'
import { adminDir, adminText } from './adminI18n.js'

// بداية الشهر الهجري: the month file, set by hand when the watcher missed or a statement is late. Every row
// says who set it and on what, and a month set by hand can always be given back to the announcement.
const NEXT = (hy, hm) => (hm === 12 ? { hy: hy + 1, hm: 1 } : { hy, hm: hm + 1 })

export default function AdminHijri({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [rows, setRows] = useState([])
  const [revision, setRevision] = useState(null)
  // True only when the server says the month document has never been written, which is the one case a null
  // revision may be sent as the base of a save.
  const [firstWrite, setFirstWrite] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [missed, setMissed] = useState(null)
  // What the nightly watcher is doing, read with the revision so the screen needs one round trip.
  const [watch, setWatch] = useState(null)
  const [form, setForm] = useState({ hy: '', hm: '', start: '', source: '' })
  // An empty list is not the same as a list that has not been read yet, and it is not the same as a read that failed.
  const [loadState, setLoadState, lastRead] = useReadState('loading')

  const load = async () => {
    setError('')
    setLoadState('loading')
    // The months and the revision are two separate reads. One flag for both used to print «الشهور مش مقروءة من
    // الخادم» over a list that had been read fine, whenever only the revision call failed. The list now follows
    // the list, and an unread revision already blocks the save and says so in the amber line under the form.
    let loaded = null
    try {
      const snapshot = await withDeadline(getDocFromServer(doc(db, 'settings', HIJRI_MONTHS_DOC)))
      if (snapshot?.timedOut) throw new Error('timeout')
      const data = snapshot.exists() ? snapshot.data() : {}
      loaded = mergeMonthRows(data.rows || [])
      setRows(loaded)
      setLoadState('ready')
    } catch {
      setError(at('تعذر قراءة الشهور من الخادم. حدّث الصفحة.'))
      setLoadState('error')
    }
    // The revision is the store's own string, read from the server, not the SDK's Timestamp object.
    try {
      const head = await adminApi('/api/account', { action: 'hijri_month_revision' })
      setRevision(head.ok ? head.revision || null : null)
      setFirstWrite(head.ok && head.firstWrite === true)
      setWatch(head.ok ? head.watch || null : null)
    } catch {
      setRevision(null)
      setFirstWrite(false)
      setWatch(null)
    }
    if (!loaded) return
    const last = loaded[loaded.length - 1]
    const next = last ? NEXT(last.hy, last.hm) : { hy: 1448, hm: 7 }
    setForm(current => (current.hy ? current : { ...current, hy: String(next.hy), hm: String(next.hm) }))
    try {
      const watch = await getDocFromServer(doc(db, 'settings', 'hijriWatch')).catch(() => null)
      const missedRow = watch && watch.exists() ? watch.data().missed : null
      setMissed(missedRow && Number(missedRow.hy) === next.hy && Number(missedRow.hm) === next.hm ? missedRow : null)
    } catch { setMissed(null) }
  }
  useEffect(() => { load() }, [])

  const selected = monthRow(rows, form.hy, form.hm)
  const replacing = selected && selected.sourceKind === 'announced'

  const startIso = dmyToIso(form.start)

  const gate = saveBlockedReason(revision, startIso, firstWrite, form.hy)

  // Said out loud before the click, because the month used to be a bare number: whoever typed 8 for Sha'ban got
  // Rajab saved under the number 8 and never saw which month that was until the list showed the wrong name.
  const formMonthName = form.hm ? HIJRI_MONTHS_AR[Number(form.hm) - 1] || '' : ''
  const missing = [!formMonthName && at('الشهر'), !form.hy && at('السنة'), !startIso && at('أول يوم')].filter(Boolean).join(lang==='en'?' and ':' و ')
  const preview = formMonthName && form.hy && startIso
    ? at('هتحفظ {month} {year}، أول يومه {date}.',{month:at(formMonthName),year:form.hy,date:arDate(startIso,lang)})
    : at('لسه ناقص: {missing}.',{missing})

  const save = async () => {
    if (busy) return
    // The amber line under the form already states the unread revision, so the click path adds no second copy.
    if (gate) { if (gate !== REVISION_UNREAD) setError(at(gate)); return }
    if (replacing && !(await confirmAction({message: at('فيه بيان منشور للشهر ده. الحفظ اليدوي هيحل محله.')}))) return
    setBusy(true); setError(''); setMessage('')
    const result = await adminApi('/api/account', { action: 'hijri_month_save', hy: Number(form.hy), hm: Number(form.hm), start: startIso, source: form.source.trim(), baseRevision: revision })
    setBusy(false)
    if (!result.ok) { setError(result.error || at('تعذر الحفظ.')); return }
    // The server answers the revision it just wrote, so the next save on this page has a real base instead of a
    // reload, and the store never sits in the «no revision» state after a successful first write.
    if (result.revision) setRevision(result.revision)
    setMessage(at('اتحفظ. التطبيقات هتشوف الشهر من غير تحديث.'))
    await load()
  }

  const revert = async () => {
    if (busy || !selected || selected.sourceKind !== 'manual') return
    if (!(await confirmAction({message: at('الرجوع لبيان دار الإفتاء؟ التحديد اليدوي للشهر ده هيتشال.')}))) return
    setBusy(true); setError(''); setMessage('')
    const result = await adminApi('/api/account', { action: 'hijri_month_revert', hy: Number(form.hy), hm: Number(form.hm), baseRevision: revision })
    setBusy(false)
    if (!result.ok) { setError(result.error || at('تعذر الاسترجاع.')); return }
    setMessage(at('اتحفظ. التطبيقات هتشوف الشهر من غير تحديث.'))
    await load()
  }

  const toggleWatch = async () => {
    if (busy || !watch) return
    if (watch.enabled !== false && !(await confirmAction({message: at('إيقاف الفحص الليلي؟ بيان دار الإفتاء مش هيتقرا لوحده لحد ما تشغّله تاني، والشهر ممكن يفضل مش محدد.')}))) return
    setBusy(true); setError('')
    const result = await adminApi('/api/account', { action: 'hijri_watch_toggle', enabled: watch.enabled === false })
    setBusy(false)
    if (!result.ok) { setError(result.error || at('تعذر تغيير حالة الفحص.')); return }
    setWatch(current => ({ ...current, enabled: result.enabled }))
    setMessage(result.enabled ? at('الفحص الليلي شغال تاني.') : at('الفحص الليلي متوقف من الداشبورد.'))
  }

  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <PageHeader title={at('التقويم الهجري')} subtitle={at('الشهر اللي بيتحفظ هنا هو اللي التطبيقات بتقراه، من غير تحديث.')} />
      <LastRead at={lastRead} state={loadState} lang={lang} />
      <Card title={at('الفحص الليلي')}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p>
            {!watch ? at('حالة الفحص مش مقروءة من الخادم. حدّث الصفحة.') : (
              <>
                {watch.enabled === false
                  ? at('الفحص الليلي متوقف — مفيش بيان بيتقرا.')
                  : watch.lastRunAt
                    ? at('الفحص الليلي شغال كل 20 دقيقة في نافذة الليل. آخر فحص: {when}.',{when:arDateTime(new Date(watch.lastRunAt),{lang})})
                    : at('الفحص الليلي مفعّل — لسه ما اشتغلش ولا مرة، وهيروح لوحده في أول نافذة ليل.')}
              </>
            )}
          </p>
          {/* The stop control exists only while there is a check to stop. An unread state used to draw a disabled
              «حالة الفحص مش مقروءة» button and an off check drew a live «إيقاف الفحص» that stopped nothing; both read
              as controls the owner has and does not. Now: on -> stop, off -> start, unread -> no button (the line
              beside it already says the state is unread). */}
          {watch && <Button className="disabled:border-transparent disabled:bg-slate-200 disabled:text-slate-500 disabled:hover:bg-slate-200 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:disabled:hover:bg-night-line" disabled={busy} onClick={toggleWatch}>{watch.enabled === false ? at('تشغيل الفحص') : at('إيقاف الفحص')}</Button>}
        </div>
      </Card>
      {missed && <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">{at('البيان ماجاش في ليلة {night}. الشهر لسه مش محدد.',{night:arDate(missed.night,lang)})}</div>}
      <Card title={at('الشهور المحفوظة')}>
        <CardState lang={lang}
          state={loadState}
          empty={rows.length === 0}
          text={loadState === 'loading' ? at('جاري تحميل الشهور من الخادم…') : loadState === 'error' ? at('الشهور مش مقروءة من الخادم — القراءة فشلت.') : at('مفيش شهور محفوظة لحد الآن.')}
          next={loadState === 'error' ? at('حدّث الصفحة وجرّب تاني.') : at('أول شهر بتحفظه من الفورم اللي تحت هيظهر هنا.')}
        />
        {rows.length > 0 && <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line bg-paper text-xs font-bold text-slate-700 dark:border-night-line dark:bg-night dark:text-slate-200">
                <th scope="col" className="px-2 py-1.5 text-start">{at('الشهر')}</th>
                <th scope="col" className="px-2 py-1.5 text-start">{at('التاريخ')}</th>
                <th scope="col" className="px-2 py-1.5 text-start">{at('البيان')}</th>
                <th scope="col" className="px-2 py-1.5 text-start">{at('طريقة التحديد')}</th>
                <th scope="col" className="px-2 py-1.5 text-start">{at('بواسطة')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                // The owner reads a month by its name, not by «7/1448». The name comes from the same table the app uses,
                // and a stored name from the statement still wins over it.
                const monthName = row.monthName || HIJRI_MONTHS_AR[Number(row.hm) - 1] || ''
                return (
                  <tr key={`${row.hy}-${row.hm}`} className="border-t border-line align-middle dark:border-night-line">
                    <th scope="row" className="px-2 py-1.5 text-start align-middle font-bold">{monthName ? `${at(monthName)} ${row.hy}` : `${row.hm}/${row.hy}`}</th>
                    <td className="px-2 py-1.5 align-middle">{arDate(row.start, lang)}</td>
                    {/* The statement link is stored with the row and was never shown, so nobody could check where a
                        month came from. Every link reads «البيان», so its accessible name carries the month. */}
                    <td className="px-2 py-1.5 align-middle">{row.source && /^https?:\/\//.test(row.source) && <a className="inline-flex min-h-11 items-center text-brand underline" href={row.source} target="_blank" rel="noreferrer" aria-label={at('بيان {month} {year}', { month: monthName ? at(monthName) : row.hm, year: row.hy })} title={at('بيان {month} {year}', { month: monthName ? at(monthName) : row.hm, year: row.hy })}>{at('البيان')}</a>}</td>
                    <td className="px-2 py-1.5 align-middle text-slate-500 dark:text-slate-400">{row.sourceKind === 'manual' ? at('تحديد يدوي') : at('بيان دار الإفتاء')}</td>
                    <td className="px-2 py-1.5 align-middle text-slate-500 dark:text-slate-400"><bdi>{row.confirmedBy || at('مش مسجّل')}</bdi></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>}

      </Card>
      <Card title={at('تحديد شهر يدويًا')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{at('الشهر')}
            <select className={inputCls} value={form.hm} onChange={event => setForm({ ...form, hm: event.target.value })}>
              <option value="">{at('اختار الشهر')}</option>
              {HIJRI_MONTHS_AR.map((name, index) => <option key={name} value={String(index + 1)}>{at(name)}</option>)}
            </select>
          </label>
          <label className="text-sm">{at('السنة الهجرية')}<input className={inputCls} inputMode="numeric" placeholder="1448" value={form.hy} onChange={event => setForm({ ...form, hy: event.target.value.replace(/[^0-9]/g, '').slice(0, 4) })} /></label>
          <label className="text-sm">{at('أول يوم')}<DateInput lang={lang} className={inputCls} aria-label={at('أول يوم في الشهر')} value={dmyToIso(form.start)} onChange={event => setForm({ ...form, start: isoToDmy(event.target.value) })} /></label>
          <label className="text-sm sm:col-span-2">{at('لينك البيان')}<input className={inputCls} inputMode="url" placeholder="https://www.dar-alifta.org/ar/articles/details/…" value={form.source} onChange={event => setForm({ ...form, source: event.target.value })} /></label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={save} disabled={busy || !!gate}>{at('احفظ الشهر')}</Button>
          {selected && selected.sourceKind === 'manual' && <Button variant="secondary" onClick={revert} disabled={busy}>{at('رجّع لبيان دار الإفتاء')}</Button>}
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{preview}</p>
        {loadState === 'ready' && !revision && !firstWrite && <p className="mt-1 text-xs font-bold text-amber-700 dark:text-amber-300">{at(REVISION_UNREAD)}</p>}
        {message && <p className="mt-3 text-sm text-emerald-700">{message}</p>}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>
    </div>
  )
}

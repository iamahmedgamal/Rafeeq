// The two tables the panel could not reach until 19 Dec 2026: the numbers the device computes prayer times
// with, and the prices the transport screen prints.
//
// Both are corrections of a row the build already ships. The method id and the trip id are looked up before
// anything is proposed, so this screen can fix a figure but cannot invent a method or a departure the app has
// no screen for. Nothing here writes: it proposes a document, the same review-and-publish path the rest of
// «محتوى التطبيق» uses, and the publication carries the audit entry and the version history.
import { useEffect, useMemo, useState } from 'react'
import { CONTENT_KINDS, upsertContentItem } from '../utils/appContent'
import { todayIso } from '../utils/dateFormat.js'
import { PRAYER_METHOD_PARAMS } from '../data/prayerMethodParams'
import transportIndex from '../data/transportPrices.index.json'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import DateInput from '../components/ui/DateInput.jsx'
import { adminDir, adminText } from './adminI18n'

const PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
const METHOD_IDS = Object.keys(PRAYER_METHOD_PARAMS).filter(id => PRAYER_METHOD_PARAMS[id].local !== false)
// A machine date for a data field, from the shared helper, so this file carries no date formatting of its own.
const today = () => todayIso(new Date(), 'Africa/Cairo')
const num = value => (value === '' || value === null || value === undefined ? undefined : Number(value))
const hitFor = (items, kind, ids) => (items || []).find(item => item.kind === kind && CONTENT_KINDS[kind].key.every(key => item[key] === ids[key]))

// One row of the shipped table beside what the panel published for it, so the screen shows the figure that is
// live now and not only the one in the repository.
function prayerRow(items, id) {
  const shipped = PRAYER_METHOD_PARAMS[id] || {}
  const hit = hitFor(items, 'prayerMethod', { itemId: id })
  const patch = hit?.patch || {}
  const offsets = { ...(shipped.offsets || {}) }
  for (const prayer of PRAYERS) {
    const value = patch['offset' + prayer]
    if (Number.isInteger(value)) { if (value === 0) delete offsets[prayer]; else offsets[prayer] = value }
  }
  const row = { ...shipped, ...Object.fromEntries(Object.entries(patch).filter(([key]) => !key.startsWith('offset'))) }
  if (Number.isFinite(patch.ishaMinutes)) delete row.ishaAngle
  if (Number.isFinite(patch.ishaAngle)) delete row.ishaMinutes
  if (Number.isFinite(patch.maghribMinutes)) delete row.maghribAngle
  return { row, offsets, hit }
}

export function PrayerTableEditor({ items = [], ready, busy, propose, setMessage, abandon, markDirty, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [pick, setPick] = useState(''), [form, setForm] = useState(null)
  const current = useMemo(() => (pick ? prayerRow(items, pick) : null), [pick, items])
  useEffect(() => {
    if (!pick) { setForm(null); return }
    const { row, offsets } = prayerRow(items, pick)
    setForm({
      fajrAngle: String(row.fajrAngle ?? ''), ishaAngle: String(row.ishaAngle ?? ''), ishaMinutes: String(row.ishaMinutes ?? ''),
      maghribAngle: String(row.maghribAngle ?? ''), maghribMinutes: String(row.maghribMinutes ?? ''),
      name: String(row.name ?? ''),
      ...Object.fromEntries(PRAYERS.map(prayer => ['offset' + prayer, String(offsets[prayer] ?? '')])),
      sourceUrl: hitFor(items, 'prayerMethod', { itemId: pick })?.sourceUrl || '', sourceDate: hitFor(items, 'prayerMethod', { itemId: pick })?.sourceDate || ''
    })
  }, [pick, items])
  const set = (key, value) => { markDirty(); setForm(old => ({ ...old, [key]: value })) }
  const review = () => {
    const patch = {}
    for (const key of ['fajrAngle', 'ishaAngle', 'ishaMinutes', 'maghribAngle', 'maghribMinutes']) {
      const value = num(form[key])
      if (value !== undefined && Number.isFinite(value)) patch[key] = value
    }
    if (form.name.trim() && form.name.trim() !== String(current?.row?.name || '')) patch.name = form.name.trim()
    for (const prayer of PRAYERS) {
      const raw = form['offset' + prayer]
      if (raw === '' || raw === undefined) continue
      const value = num(raw)
      if (Number.isFinite(value) && value !== Number(current?.offsets?.[prayer] ?? 0)) patch['offset' + prayer] = value
    }
    const next = pick && upsertContentItem(items, { kind: 'prayerMethod', itemId: pick, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate.trim() })
    if (!next) { setMessage(at('راجع الأرقام: زاوية الفجر والعشاء مطلوبة، والزوايا بين 0 و30، والدقائق أعداد صحيحة، ومصدر HTTPS بتاريخ.')); return }
    propose({ schemaVersion: 1, items: next.items }, at('جدول حساب الصلاة: طريقة {id}', { id: pick }))
  }
  return <Card title={at('جدول حساب الصلاة')} subtitle={at('زوايا الطريقة وتصحيحات الدقائق اللي التطبيق بيحسب بيها على الجهاز. التعديل بيمشي على طريقة موجودة في النسخة، والطريقة اللي بتتحسب عند المزوّد مش بتتعدل من هنا.')}>
    <select className={inputCls} value={pick} disabled={busy} aria-label={at('طريقة الحساب')} onChange={event => { if (abandon()) setPick(event.target.value) }}>
      <option value="">{at('اختار طريقة الحساب...')}</option>
      {METHOD_IDS.map(id => <option key={id} value={id}>{id} · {PRAYER_METHOD_PARAMS[id].name}</option>)}
    </select>
    {pick && form && <div className="mt-3 grid gap-2">
      {/* A method with no published angle prints no line at all: the guard that bans a placeholder value is right that
          «غير محدد» on a screen is worse than the missing line, and the two angles are required to save this table. */}
      {(() => {
        const row = current?.row
        const fajr = Number.isFinite(row?.fajrAngle) ? row.fajrAngle : null
        const isha = Number.isFinite(row?.ishaAngle) ? row.ishaAngle + '°'
          : row?.ishaMinutes !== undefined ? at('{n} دقيقة بعد المغرب', { n: row.ishaMinutes }) : null
        if (fajr === null || isha === null) return null
        return <p data-testid="prayer-method-live" className="rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{at('المحسوب دلوقتي: فجر {fajr}° · عشاء {isha}', { fajr, isha })}</p>
      })()}
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label={at('زاوية الفجر')}><input type="number" step="0.1" min="0" max="30" className={inputCls} value={form.fajrAngle} onChange={event => set('fajrAngle', event.target.value)} /></Field>
        <Field label={at('زاوية العشاء')}><input type="number" step="0.1" min="0" max="30" className={inputCls} value={form.ishaAngle} onChange={event => set('ishaAngle', event.target.value)} /></Field>
        <Field label={at('العشاء بالدقائق بعد المغرب')}><input type="number" step="1" min="0" max="180" className={inputCls} value={form.ishaMinutes} onChange={event => set('ishaMinutes', event.target.value)} /></Field>
        <Field label={at('زاوية المغرب')}><input type="number" step="0.1" min="0" max="30" className={inputCls} value={form.maghribAngle} onChange={event => set('maghribAngle', event.target.value)} /></Field>
        <Field label={at('المغرب بالدقائق بعد الغروب')}><input type="number" step="1" min="0" max="180" className={inputCls} value={form.maghribMinutes} onChange={event => set('maghribMinutes', event.target.value)} /></Field>
        <Field label={at('اسم الطريقة كما تنشره الجهة')}><input className={inputCls} value={form.name} onChange={event => set('name', event.target.value)} /></Field>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">{at('العشاء إما زاوية أو عدد دقائق: لو كتبت الاتنين، الزاوية هي اللي بتتحسب والملف بيشيل الدقائق. تصحيحات الدقائق بالسالب أو الموجب، وصفر معناه رجوع لدقائق الطريقة نفسها.')}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {PRAYERS.map(prayer => <Field key={prayer} label={at('تصحيح {prayer} (دقيقة)', { prayer })}><input type="number" step="1" min="-30" max="30" className={inputCls} value={form['offset' + prayer]} onChange={event => set('offset' + prayer, event.target.value)} /></Field>)}
      </div>
      <Field label={at('رابط المصدر (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl} onChange={event => set('sourceUrl', event.target.value)} /></Field>
      <Field label={at('تاريخ قراءة المصدر')}><DateInput lang={lang} className={inputCls} value={form.sourceDate} onChange={event => set('sourceDate', event.target.value)} /></Field>
      <div><Button variant="primary" disabled={busy || !ready} onClick={review}>{at('مراجعة تعديل الجدول قبل النشر')}</Button></div>
    </div>}
  </Card>
}

const dateOptions = mode => (mode === 'train' ? (transportIndex.trains?.dates || []) : Object.keys(transportIndex.buses?.sets || {}))
const originsFor = (mode, date) => (mode === 'train' ? (transportIndex.trains?.origins || []) : (transportIndex.buses?.sets?.[date]?.origins || []))

export function TransportPriceEditor({ items = [], ready, busy, propose, setMessage, abandon, markDirty, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [mode, setMode] = useState('bus')
  const [date, setDate] = useState(() => dateOptions('bus')[0] || '')
  const [origin, setOrigin] = useState('')
  const [rows, setRows] = useState(null), [rowsState, setRowsState] = useState('idle')
  const [search, setSearch] = useState(''), [pick, setPick] = useState('')
  const [form, setForm] = useState(null)
  useEffect(() => { setDate(dateOptions(mode)[0] || ''); setOrigin(''); setRows(null); setRowsState('idle'); setPick('') }, [mode])
  const entry = useMemo(() => originsFor(mode, date).find(row => row.origin === origin) || null, [mode, date, origin])
  useEffect(() => {
    if (!entry) { setRows(null); setRowsState('idle'); return }
    let alive = true
    setRows(null); setRowsState('loading')
    fetch(`/data/transportPrices/${mode}/${encodeURIComponent(entry.file)}`, { cache: 'no-store' })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error('rows'))))
      .then(list => { if (alive && Array.isArray(list)) { setRows(list); setRowsState('ready') } else if (alive) setRowsState('error') })
      .catch(() => { if (alive) setRowsState('error') })
    return () => { alive = false }
  }, [entry, mode])
  const matches = useMemo(() => {
    if (!Array.isArray(rows)) return []
    const needle = search.trim().toLowerCase()
    return rows.filter(row => !needle || [row.destinationAr, row.destination, row.operator, row.serviceClass].some(value => String(value || '').toLowerCase().includes(needle))).slice(0, 30)
  }, [rows, search])
  const chosen = useMemo(() => (rows || []).find(row => row.id === pick) || null, [rows, pick])
  useEffect(() => {
    if (!chosen) { setForm(null); return }
    const hit = hitFor(items, 'transportPriceRow', { itemId: chosen.id })
    setForm({
      price: String(hit?.patch?.price ?? chosen.startFrom ?? ''),
      departure: String(hit?.patch?.departure ?? chosen.earliestDeparture ?? ''),
      note: String(hit?.patch?.note ?? ''),
      sourceUrl: hit?.sourceUrl || String(chosen.sourceUrl || ''),
      sourceDate: hit?.sourceDate || String(chosen.priceTravelDate || chosen.priceFetchedAt || '')
    })
  }, [chosen, items])
  const set = (key, value) => { markDirty(); setForm(old => ({ ...old, [key]: value })) }
  const review = () => {
    const patch = { price: num(form.price) }
    if (form.departure.trim() && form.departure.trim() !== String(chosen.earliestDeparture || '')) patch.departure = form.departure.trim()
    if (form.note.trim()) patch.note = form.note.trim()
    const next = chosen && upsertContentItem(items, { kind: 'transportPriceRow', itemId: chosen.id, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate.trim() })
    if (!next) { setMessage(at('راجع السعر: رقم صحيح بالجنيه، والمواعيد بالشكل HH:MM، ومصدر HTTPS بتاريخ مش في المستقبل.')); return }
    propose({ schemaVersion: 1, items: next.items }, at('سعر نقل: {route}', { route: `${chosen.originAr || chosen.origin} → ${chosen.destinationAr || chosen.destination}` }))
  }
  return <Card title={at('أسعار ومواعيد النقل')} subtitle={at('تصحيح سعر صف من snapshot المنشور: السعر بالجنيه، ووقت أول رحلة، وملاحظة تظهر جنب السعر. الصف بيفضل بنفس المشغّل والمسار وتاريخ القراءة، والتصحيح بيوصل للتطبيق من غير نسخة جديدة.')}>
    <div className="grid gap-2 sm:grid-cols-3">
      <Field label={at('النوع')}><select className={inputCls} value={mode} disabled={busy} onChange={event => { if (abandon()) setMode(event.target.value) }}><option value="bus">{at('أتوبيسات')}</option><option value="train">{at('قطارات')}</option></select></Field>
      <Field label={at('يوم السفر')}><select className={inputCls} value={date} disabled={busy} onChange={event => { if (abandon()) { setDate(event.target.value); setOrigin(''); setPick('') } }}>{dateOptions(mode).map(day => <option key={day} value={day}>{day}</option>)}</select></Field>
      <Field label={at('نقطة القيام')}><select className={inputCls} value={origin} disabled={busy || !date} onChange={event => { if (abandon()) { setOrigin(event.target.value); setPick('') } }}><option value="">{at('اختار نقطة القيام...')}</option>{originsFor(mode, date).map(row => <option key={row.origin} value={row.origin}>{row.origin} · {row.rows}</option>)}</select></Field>
    </div>
    {rowsState === 'loading' && <p role="status" className="mt-2 text-xs">{at('بيقرأ صفوف المجموعة...')}</p>}
    {rowsState === 'error' && <p role="alert" className="mt-2 text-xs">{at('الصفوف ما اتقرأتش من الموقع. جرّب تاني، أو اختار نقطة قيام تانية.')}</p>}
    {rowsState === 'ready' && <div className="mt-3 space-y-2">
      <Field label={at('بحث بالوجهة أو المشغّل أو الدرجة')}><input type="search" className={inputCls} value={search} onChange={event => setSearch(event.target.value)} placeholder={at('مثال: الإسكندرية')} /></Field>
      <p role="status" className="text-xs">{at('{n} صف ظاهر من {total} في المجموعة.', { n: matches.length, total: rows?.length || 0 })}</p>
      <ul className="max-h-64 space-y-1 overflow-y-auto">
        {matches.map(row => <li key={row.id}>
          <button type="button" disabled={busy} onClick={() => { if (abandon()) setPick(row.id) }} className={'min-h-11 w-full rounded-xl border p-2 text-start text-xs ' + (row.id === pick ? 'border-brand bg-paper dark:bg-night' : 'border-line dark:border-night-line')}>
            <span className="block font-bold">{row.originAr || row.origin} → {row.destinationAr || row.destination} · {row.serviceClass}</span>
            <span className="block">{at('من {price} ج · أول رحلة {time}', { price: row.startFrom, time: row.earliestDeparture || at('غير مذكور') })}</span>
            <bdi dir="ltr" className="block text-slate-500">{row.id}</bdi>
          </button>
        </li>)}
      </ul>
    </div>}
    {chosen && form && <div className="mt-3 grid gap-2 rounded-xl border border-line p-3 dark:border-night-line">
      <p data-testid="transport-row-identity" className="break-all text-xs font-bold" dir="ltr">{chosen.id}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label={at('السعر (جنيه)')}><input type="number" step="1" min="1" max="100000" className={inputCls} value={form.price} onChange={event => set('price', event.target.value)} /></Field>
        <Field label={at('أول رحلة (HH:MM)')}><input dir="ltr" className={inputCls} value={form.departure} onChange={event => set('departure', event.target.value)} placeholder="07:30" /></Field>
      </div>
      <Field label={at('ملاحظة تظهر جنب السعر')}><textarea className={textareaCls} rows={2} value={form.note} onChange={event => set('note', event.target.value)} /></Field>
      <Field label={at('رابط المصدر (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl} onChange={event => set('sourceUrl', event.target.value)} /></Field>
      <Field label={at('تاريخ قراءة المصدر')}><DateInput lang={lang} className={inputCls} value={form.sourceDate} onChange={event => set('sourceDate', event.target.value)} /></Field>
      <p className="text-xs text-slate-600 dark:text-slate-300">{at('تاريخ قراءة المصدر ميفضلش بعد النهاردة ({today}). الصف بيتحفظ بتصحيحه وبيوصل مع أول قراءة محتوى على الجهاز.', { today: today() })}</p>
      <div><Button variant="primary" disabled={busy || !ready} onClick={review}>{at('مراجعة تصحيح السعر قبل النشر')}</Button></div>
    </div>}
  </Card>
}

export default function LiveTableEditor({ kind = 'prayerMethod', ...rest }) {
  return kind === 'transportPriceRow' ? <TransportPriceEditor {...rest} /> : <PrayerTableEditor {...rest} />
}

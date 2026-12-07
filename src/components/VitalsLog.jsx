import { useMemo, useState } from 'react'
import { Activity, AlertTriangle, Droplet, Gauge, HeartPulse, Plus, Scale, Thermometer, Trash2, Wind } from 'lucide-react'
import { READINGS_PAGE, VITAL_DISCLAIMER, VITAL_TYPES, addReading, classifyReading, formatReading, formatReadingTime, readingsFor, seriesOf, typeOf, visibleReadings } from '../utils/vitals'

const ICONS = { bp: Gauge, sugar: Droplet, temp: Thermometer, spo2: Wind, pulse: HeartPulse, weight: Scale }
const TONE = {
  ok: { chip: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300', line: '#10b981' },
  watch: { chip: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300', line: '#f59e0b' },
  high: { chip: 'bg-orange-100 text-orange-900 dark:bg-orange-500/15 dark:text-orange-300', line: '#f97316' },
  red: { chip: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300', line: '#ef4444' },
  none: { chip: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300', line: '#64748b' }
}

function Spark({ values, color }) {
  if (values.length < 2) return <div className="h-8" aria-hidden="true"/>
  const w = 100, h = 32, min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 4 - ((v - min) / span) * (h - 8)])
  return <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-full" preserveAspectRatio="none" aria-hidden="true">
    <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill={color}/>
  </svg>
}

const localInput = ms => { const d = new Date(ms), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }

export default function VitalsLog({ member, adult, ageMonths = null, vitals, setVitals, readOnly = false }) {
  const [typeId, setTypeId] = useState('bp')
  const [form, setForm] = useState({})
  const [when, setWhen] = useState(() => localInput(Date.now()))
  const [error, setError] = useState('')
  const [confirmId, setConfirmId] = useState('')
  const [showAll, setShowAll] = useState(false)
  const type = typeOf(typeId)
  const mine = useMemo(() => readingsFor(vitals, member.id), [vitals, member.id])
  const rows = useMemo(() => mine.filter(r => r.type === typeId), [mine, typeId])
  const latestOf = id => mine.find(r => r.type === id)
  const field = 'w-full rounded-xl border border-line bg-paper p-2.5 text-sm tabular-nums dark:border-night-line dark:bg-night'
  const submit = event => {
    event.preventDefault()
    if (readOnly) return
    const at = Date.parse(when)
    const next = addReading(vitals, { ...form, ctx: form.ctx || 'fasting', type: typeId, memberId: member.id, at: Number.isFinite(at) ? Math.min(at, Date.now() + 60000) : Date.now() })
    if (!next) { setError('راجع الأرقام، في قيمة ناقصة أو خارج المدى المعقول.'); return }
    setVitals(next); setForm({}); setError(''); setWhen(localInput(Date.now()))
  }
  const latest = rows[0], verdict = latest ? classifyReading(latest, { adult, ageMonths }) : null
  return <div className="space-y-4">
    <div className="rounded-2xl bg-gradient-to-br from-brand to-emerald-700 p-4 text-white shadow-sm">
      <div className="flex items-center gap-2 text-sm font-extrabold"><Activity size={18} aria-hidden="true"/> قراءات {member.name}</div>
      <p className="mt-1 text-xs leading-5 text-white/85">{VITAL_DISCLAIMER} القراءات محفوظة على موبايلك بس.</p>
    </div>
    <div className="flex flex-wrap gap-1.5">
      {VITAL_TYPES.map(t => { const active = t.id === typeId; return <button key={t.id} type="button" onClick={() => { setTypeId(t.id); setForm({}); setError('') }} aria-pressed={active} className={'rounded-xl px-2.5 py-1.5 text-xs font-bold ' + (active ? 'bg-brand text-white' : 'border border-line bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300')}>{t.label}</button> })}
    </div>
    {!mine.length && <p className="rounded-2xl border border-line bg-paper p-3 text-xs leading-6 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">لسه مفيش قراءات. اختار اللي عايز تسجله فوق، وأول قراءة هتظهر هنا كبطاقة.</p>}
    {!!mine.length && <div className="grid grid-cols-2 gap-2.5">
      {VITAL_TYPES.filter(t => latestOf(t.id)).map(t => {
        const last = latestOf(t.id), v = last ? classifyReading(last, { adult, ageMonths }) : null, Icon = ICONS[t.id], tone = TONE[v?.level || 'none'], active = t.id === typeId
        return <button key={t.id} type="button" onClick={() => { setTypeId(t.id); setForm({}); setError('') }} aria-pressed={active}
          className={'rounded-2xl border p-3 text-start shadow-sm transition ' + (active ? 'border-brand bg-mint-wash ring-2 ring-brand/30 dark:bg-brand/15' : 'border-line bg-white dark:border-night-line dark:bg-night-2')}>
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400"><span>{t.label}</span><Icon size={15} aria-hidden="true"/></div>
          <div className="mt-1 flex items-baseline gap-1"><span className="text-2xl font-extrabold tabular-nums text-nile dark:text-white">{last ? formatReading(last) : '--'}</span><span className="text-xs text-slate-500">{t.unit}</span></div>
          <Spark values={seriesOf(readingsFor(vitals, member.id, t.id))} color={tone.line}/>
          {v?.label ? <span className={'mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold ' + tone.chip}>{v.label}</span> : <span className="mt-1 inline-block text-xs text-slate-400">{last ? '' : 'مفيش قراءات'}</span>}
        </button>
      })}
    </div>}
    {verdict?.level === 'red' && <div role="alert" className="flex gap-2 rounded-2xl border border-red-300 bg-red-50 p-3 text-xs leading-6 text-red-900 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-100">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true"/><div><b>{verdict.label}.</b> {verdict.note} <b>{verdict.red}</b></div>
    </div>}
    {verdict && verdict.level !== 'red' && verdict.note && <p className="rounded-2xl bg-paper p-3 text-xs leading-6 dark:bg-night"><b>{verdict.label}:</b> {verdict.note}</p>}
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2">
      <h3 className="text-sm font-extrabold text-nile dark:text-white">سجّل قراءة {type.label}</h3>
      <fieldset disabled={readOnly} className="grid grid-cols-2 gap-2">
        {type.fields.map(([key, label]) => <label key={key} className="grid gap-1 text-xs font-bold">{label}
          <input inputMode="decimal" value={form[key] ?? ''} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className={field} placeholder={type.unit}/></label>)}
        {type.pulse && <label className="col-span-2 grid gap-1 text-xs font-bold">النبض (اختياري)<input inputMode="numeric" value={form.pulse ?? ''} onChange={e => setForm(f => ({ ...f, pulse: e.target.value }))} className={field}/></label>}
        {type.contexts && <label className="col-span-2 grid gap-1 text-xs font-bold">وقت القياس
          <select value={form.ctx || 'fasting'} onChange={e => setForm(f => ({ ...f, ctx: e.target.value }))} className={field}>{type.contexts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
        <label className="col-span-2 grid gap-1 text-xs font-bold">التاريخ والوقت<input type="datetime-local" value={when} max={localInput(Date.now() + 60000)} onChange={e => setWhen(e.target.value)} className={field}/></label>
        <label className="col-span-2 grid gap-1 text-xs font-bold">ملاحظة (اختياري)<input value={form.note ?? ''} maxLength={120} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} className={field} placeholder="مثال: بعد المشي"/></label>
      </fieldset>
      {error && <p role="alert" className="text-xs font-bold text-red-700 dark:text-red-300">{error}</p>}
      <button type="submit" disabled={readOnly} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Plus size={16} aria-hidden="true"/> حفظ القراءة</button>
    </form>
    <div className="space-y-2">
      <h3 className="text-sm font-extrabold text-nile dark:text-white">السجل ({rows.length})</h3>
      {!rows.length && <p className="rounded-xl bg-paper p-3 text-xs text-slate-500 dark:bg-night">لسه مفيش قراءات {type.label}.</p>}
      {visibleReadings(rows, showAll).map(r => { const v = classifyReading(r, { adult, ageMonths }), tone = TONE[v.level]
        return <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white p-2.5 dark:border-night-line dark:bg-night-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1"><span className="text-lg font-extrabold tabular-nums">{formatReading(r)}</span><span className="text-xs text-slate-500">{type.unit}</span>{r.pulse ? <span className="text-xs text-slate-500 tabular-nums">· نبض {r.pulse}</span> : null}</div>
            <p className="text-xs text-slate-500 tabular-nums">{formatReadingTime(r.at)}{r.ctx ? ' · ' + (type.contexts.find(([k]) => k === r.ctx)?.[1] || '') : ''}{r.note ? ' · ' + r.note : ''}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {v.label && <span className={'rounded-full px-2 py-0.5 text-xs font-bold ' + tone.chip}>{v.label}</span>}
            {!readOnly && <button type="button" aria-label="حذف القراءة" onClick={() => { if (confirmId === r.id) { setVitals(vitals.filter(x => x.id !== r.id)); setConfirmId('') } else setConfirmId(r.id) }} className={'rounded-lg p-1.5 ' + (confirmId === r.id ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-red-600')}>{confirmId === r.id ? <span className="px-1 text-xs font-bold">تأكيد الحذف</span> : <Trash2 size={15}/>}</button>}
          </div>
        </div> })}
      {rows.length > READINGS_PAGE && <button type="button" onClick={() => setShowAll(v => !v)} className="w-full rounded-xl border border-line bg-white py-2.5 text-xs font-bold text-brand dark:border-night-line dark:bg-night-2">{showAll ? `اعرض آخر ${READINGS_PAGE} بس` : `عرض كل القراءات (${rows.length})`}</button>}
    </div>
  </div>
}

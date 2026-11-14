import { useState } from 'react'
import { ExternalLink, MapPin, Phone, GraduationCap } from 'lucide-react'
import { SCHOOLS, SCHOOLS_META, SCHOOL_PORTALS } from '../data/schools'

export default function Schools() {
  const [filter, setFilter] = useState('الكل')
  const [q, setQ] = useState('')
  const types = ['الكل', 'مدارس النيل', 'المصرية اليابانية', 'STEM للمتفوقين']

  const list = SCHOOLS.filter(s =>
    (filter === 'الكل' || s.type === filter) &&
    (!q.trim() || s.name.includes(q.trim()) || s.area.includes(q.trim()) || s.address.includes(q.trim()))
  )

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
        <h3 className="mb-3 flex items-center gap-2 font-bold"><GraduationCap size={18} className="text-emerald" />بوابات التقديم الرسمية</h3>
        <div className="space-y-2">
          {SCHOOL_PORTALS.map((p, i) => (
            <a key={i} href={p.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-700/60">
              <span>{p.name}</span>
              <ExternalLink size={15} className="shrink-0 text-emerald" />
            </a>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
        <input
          type="text"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="ابحث بالمنطقة أو اسم المدرسة..."
          className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700"
        />
        <div className="flex flex-wrap gap-2">
          {types.map(t => (
            <button key={t} onClick={() => setFilter(t)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (filter === t ? 'bg-[#047857] text-white' : 'bg-slate-100 dark:bg-slate-700')}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {list.map((s, i) => (
          <div key={i} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
            <div className="mb-1 flex items-start justify-between gap-2">
              <h4 className="font-bold">{s.name}</h4>
              <span className="shrink-0 rounded-xl bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-[#047857] dark:text-emerald">{s.area}</span>
            </div>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{s.address}</p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white"
              >
                <MapPin size={14} />الموقع
              </a>
              {s.phone && (
                <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700" dir="ltr">
                  <Phone size={14} />{s.phone}
                </a>
              )}
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700">
                  <ExternalLink size={14} />الموقع الرسمي
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {SCHOOLS_META.note}<br />المصدر: {SCHOOLS_META.source} · آخر مراجعة: {SCHOOLS_META.verifiedAt}
      </p>
    </div>
  )
}

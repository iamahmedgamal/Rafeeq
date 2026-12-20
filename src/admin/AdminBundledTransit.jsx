// The three bundled transport tables (microbus, the Giza documents, the CTA printed routes) have no cloud collection of
// their own: they ship inside the app. This screen shows exactly what the app carries and lets the owner search it.
// Two of the three can now be corrected from here (BundledTransitEditor): a correction is a transitData row layered
// over the bundled row, so the document's own text stays what the document said. The microbus table is still read
// only, and the screen says which is which in words instead of looking editable and refusing.
import { useMemo, useState } from 'react'
import { BUNDLED_TRANSIT_KINDS, bundledTransitRows, bundledTransitCounts, filterBundledTransit, sourceLabel } from './bundledTransitRows.js'
import { Card, DataTable } from './ui.jsx'
import BundledTransitEditor from './bundledTransitEditor.jsx'
import { adminDir, adminText } from './adminI18n'

const inputCls = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm dark:border-night-line dark:bg-night dark:text-slate-100'

const KIND_LABELS = {
  microbus: 'خطوط الميكروباص',
  giza: 'خطوط الجيزة (وثائق المحافظة)',
  cta: 'خطوط هيئة النقل العام (CTA)',
}

export default function AdminBundledTransit({ lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [kind, setKind] = useState(BUNDLED_TRANSIT_KINDS[0])
  const [query, setQuery] = useState('')
  const counts = useMemo(() => bundledTransitCounts(), [])
  const all = useMemo(() => bundledTransitRows(kind), [kind])
  const shown = useMemo(() => filterBundledTransit(all, query), [all, query])
  const hasStops = useMemo(() => all.some(row => row.stops > 0), [all])

  // The microbus fare is deliberately absent from this screen. Whether the app shows it is not this screen's call,
  // so the row keeps the value and the screen prints no number and no explanation.
  const columns = [
    { key: 'title', label: at('الخط'), render: r => r.title || r.id, sort: r => r.title || r.id },
    { key: 'detail', label: at('المسار'), render: r => r.detail || '—', sort: r => r.detail || '' },
    { key: 'place', label: at('الموقف / الطرفان'), render: r => r.place || '—', sort: r => r.place || '' },
    // A column that is a dash in every row is noise: the stops count appears only for a table that has one.
    ...(hasStops ? [{ key: 'stops', label: at('المواقف'), render: r => (r.stops ? String(r.stops) : '—'), sort: r => r.stops || 0 }] : []),
    ...(kind === 'microbus' ? [] : [{ key: 'fare', label: at('الأجرة'), render: r => r.fare || '—', sort: r => r.fare || '' }]),
    { key: 'source', label: at('المصدر'), render: r => (r.source ? <a href={r.source} target="_blank" rel="noreferrer noopener" title={r.source} className="text-xs font-bold underline decoration-dotted underline-offset-4">{sourceLabel(r.source)}</a> : '—'), sort: r => sourceLabel(r.source) },
    { key: 'id', label: at('الهوية'), render: r => <span dir="ltr" className="block max-w-[12rem] truncate text-xs">{r.id}</span> },
  ]

  return <Card
    title={at('الجداول المدمجة مع التطبيق')}
    subtitle={at('الميكروباص وخطوط الجيزة وخطوط CTA بتوصل مع نسخة التطبيق نفسها، مفيش لهم مجموعة سحابية خاصة. الجدول هنا بيعرض اللي التطبيق شايله فعلًا؛ تصحيح خط جيزة أو خط CTA بيتحفظ كطبقة فوق الصف المدمج من غير بناء نسخة، والميكروباص لسه قراءة بس.')}
  >
    <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label={at('الجداول المدمجة')}>
      {BUNDLED_TRANSIT_KINDS.map(name => <button
        key={name}
        type="button"
        role="tab"
        aria-selected={kind === name}
        className={'inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-bold ' + (kind === name ? 'border-brand bg-brand/10 text-brand dark:border-brand dark:text-brand-light' : 'border-line dark:border-night-line')}
        onClick={() => setKind(name)}
      >{at(KIND_LABELS[name])} · {counts[name]}</button>)}
    </div>
    <label className="grid gap-1 text-sm">{at('ابحث في {label}', { label: at(KIND_LABELS[kind]) })}
      <input aria-label={at('ابحث في الجداول المدمجة')} className={inputCls} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={at('اسم الموقف أو الوجهة أو رقم الخط')} />
    </label>
    <p role="status" className="my-2 text-xs">{at('{total} خط · {shown} صف مطابق', { total: all.length, shown: shown.length })}</p>
    <DataTable
      lang={lang}
      label={at('جدول {label}', { label: at(KIND_LABELS[kind]) })}
      rows={shown}
      rowKey={r => r.id}
      empty={at(all.length ? 'مفيش صف مطابق للبحث.' : 'الجدول ده فاضي في النسخة الحالية.')}
      columns={columns}
      cardRender={r => <div className="space-y-1">
        <p className="font-bold">{r.title || r.id}</p>
        <p className="text-xs">{r.detail || '—'}</p>
        {r.place && <p className="text-xs">{r.place}</p>}
        <p dir="ltr" className="break-all text-xs text-slate-500 dark:text-slate-400">{r.id}</p>
      </div>}
    />
    <p className="mt-3 rounded-xl border border-line bg-paper px-3 py-2 text-xs leading-6 dark:border-night-line dark:bg-night" dir={adminDir(lang)}>
      {at('أجرة الميكروباص مش بتتعرض دلوقتي، والتصحيح في المسار مش بيشيل ولا بيضيف أجرة في أي جدول من التلاتة.')}
    </p>
    {kind === 'microbus'
      ? <p role="status" className="mt-3 text-xs leading-6">{at('خطوط الميكروباص لسه قراءة بس: مالهاش مسار تصحيح بعد.')}</p>
      : <div className="mt-4"><BundledTransitEditor lang={lang} kind={kind} /></div>}
  </Card>
}

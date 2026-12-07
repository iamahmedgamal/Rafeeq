// Rafeeq admin design system — shared building blocks for every dashboard page.
// One card style, one table style, one stat style, one chart style, so pages look like one product.
import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, Inbox } from 'lucide-react'

export const cx = (...a) => a.filter(Boolean).join(' ')

export function PageHeader({ title, subtitle, actions, equalActions = false }) {
  return (
    <div className="rf-admin-page-header mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="hidden text-[clamp(21px,3vw,28px)] font-bold leading-snug text-nile dark:text-white md:block">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] leading-6 text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className={cx('flex flex-wrap items-center gap-2', equalActions && 'w-full max-sm:grid max-sm:grid-cols-2 max-sm:[&>button]:w-full max-sm:[&>button]:whitespace-normal sm:w-auto')}>{actions}</div>}
    </div>
  )
}

export function Card({ title, subtitle, actions, children, className = '', pad = true }) {
  return (
    <section className={cx('rf-a-card rounded-2xl border border-line bg-white dark:border-night-line dark:bg-night-2', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-3.5 dark:border-night-line">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-bold text-nile dark:text-white">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

export function Button({ variant = 'secondary', size = 'md', className = '', ...p }) {
  const v = {
    primary: 'bg-brand text-white hover:bg-brand/90 disabled:bg-slate-200 disabled:text-slate-500 disabled:hover:bg-slate-200 disabled:opacity-100 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:disabled:hover:bg-night-line',
    dark: 'bg-nile text-white hover:bg-nile/90 dark:bg-brand disabled:bg-slate-200 disabled:text-slate-500 disabled:hover:bg-slate-200 disabled:opacity-100 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:disabled:hover:bg-night-line',
    secondary: 'border border-line bg-white text-nile hover:bg-paper dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:hover:bg-night',
    ghost: 'text-nile hover:bg-nile/5 dark:text-slate-200 dark:hover:bg-white/5',
    danger: 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300'
  }[variant]
  const s = size === 'sm' ? 'min-h-11 px-3 py-2 text-xs sm:min-h-8 sm:py-1' : 'min-h-11 px-3.5 py-2 text-[13px] sm:min-h-9 sm:py-1.5'
  return <button type="button" className={cx('inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50', v, s, className)} {...p} />
}

const TONES = {
  neutral: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  brand: 'bg-mint-wash text-brand dark:bg-brand/20 dark:text-brand-light',
  good: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-mint',
  warn: 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
  bad: 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
  pro: 'bg-brass/15 text-brass-deep dark:text-brass'
}
export function Badge({ tone = 'neutral', children, className = '' }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', TONES[tone], className)}>{children}</span>
}

const nf = new Intl.NumberFormat('en-US')
export const fmtNum = n => (n === null || n === undefined || Number.isNaN(n) ? '—' : nf.format(Math.round(n)))

// A KPI tile: label, big number, optional delta vs previous period and a footnote.
export function Stat({ label, value, delta, deltaLabel, foot, icon: Icon, tone = 'brand', onClick }) {
  const up = typeof delta === 'number' && delta > 0
  const down = typeof delta === 'number' && delta < 0
  const Tag = onClick ? 'button' : 'div'
  // A value that was never read is a state, not a number: a dashed card and a named placeholder, not a dash.
  const unread = value === '\u2014'
  return (
    <Tag onClick={onClick} className={cx(unread && 'rf-a-stat-empty border-dashed', 'rf-a-card rf-a-stat flex h-full min-h-[112px] flex-col justify-between rounded-2xl border border-line bg-white p-4 text-start dark:border-night-line dark:bg-night-2', onClick && 'transition-colors hover:border-brand/40')}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {Icon && <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg', tone === 'warn' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' : tone === 'bad' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' : 'bg-mint-wash text-brand dark:bg-brand/20 dark:text-brand-light')}><Icon size={16} /></span>}
      </div>
      <div>
        {/* A number gets the big type; a word gets one that fits on one line in the same cell. A state word broken
            across two lines reads as a headline, not as the value of a stat. */}
        {unread
          ? <p className="mt-2 inline-flex items-center whitespace-nowrap rounded-lg border border-dashed border-slate-400 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:border-slate-500 dark:text-slate-300">لسه ما اتحمّلش</p>
          : <p className={cx('mt-2 break-words font-bold leading-none text-nile rf-num rf-a-stat-num dark:text-white', /^[\d.,%+\-\u2014\s]+$/.test(String(value ?? '')) ? 'text-[clamp(20px,6.4vw,26px)]' : 'whitespace-nowrap text-[clamp(15px,4.2vw,20px)]')} dir="ltr" style={{ textAlign: 'start' }}>{value}</p>}
        {(delta !== undefined || foot) && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {typeof delta === 'number' && <span className={cx('font-semibold rf-num', up && 'text-emerald-700 dark:text-mint', down && 'text-rose-700 dark:text-rose-300')} dir="ltr">{up ? '▲' : down ? '▼' : '•'} {Math.abs(delta)}{deltaLabel || ''}</span>}
            {foot && <span>{unread && typeof foot === 'string' ? foot.replace(/^لسه ما اتحمّلش\s*·\s*/, '') : foot}</span>}
          </p>
        )}
      </div>
    </Tag>
  )
}

export function Empty({ title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-paper text-slate-400 dark:bg-night"><Inbox size={20} /></span>
      <p className="text-sm font-semibold text-nile dark:text-white">{title}</p>
      {body && <p className="max-w-sm text-xs leading-6 text-slate-500 dark:text-slate-400">{body}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={cx('animate-pulse rounded-lg bg-slate-200/70 dark:bg-white/10', className)} />
}

// Sortable, searchable table. columns: [{key, label, render?, sort?, align?, width?}]
export function DataTable({ label = 'جدول البيانات', columns, rows, rowKey = r => r.id, onRowClick, empty, initialSort, pageSize = 25, dense = false, cardRender }) {
  const [sort, setSort] = useState(initialSort || null)
  const [page, setPage] = useState(0)
  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find(c => c.key === sort.key)
    const val = col?.sort || (r => r[sort.key])
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b)
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'ar')
      return sort.dir === 'asc' ? c : -c
    })
  }, [rows, sort, columns])
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(page, pages - 1)
  useEffect(() => setPage(previous => Math.min(previous, pages - 1)), [pages])
  const view = sorted.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  if (!rows.length) return empty || <Empty title="لا توجد بيانات بعد" />
  return (
    <div>
      {cardRender&&<ul className="divide-y divide-line/70 md:hidden dark:divide-night-line/70" aria-label={label} data-testid="data-cards">
        {view.map(r=><li key={rowKey(r)}><div role={onRowClick?'button':undefined} tabIndex={onRowClick?0:undefined} onClick={onRowClick?()=>onRowClick(r):undefined} onKeyDown={onRowClick?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onRowClick(r)}}:undefined} className={cx('px-4 py-3',onRowClick&&'cursor-pointer active:bg-paper dark:active:bg-night')}>{cardRender(r)}</div></li>)}
      </ul>}
      <div role="region" aria-label={label} tabIndex={0} className={cx(cardRender&&'hidden md:block','max-w-full overflow-x-auto focus-visible:outline-offset-[-2px]')}>
        <table className="w-full min-w-[640px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line text-xs text-slate-500 dark:border-night-line dark:text-slate-400">
              {columns.map(c => (
                <th key={c.key} scope="col" aria-sort={sort?.key===c.key?(sort.dir==='asc'?'ascending':'descending'):undefined} className={cx('whitespace-nowrap px-4 py-2.5 font-semibold', c.align === 'end' ? 'text-end' : 'text-start')} style={c.width ? { width: c.width } : undefined}>
                  {c.sortable === false ? c.label : (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-nile dark:hover:text-white" onClick={() => {setPage(0);setSort(s => ({ key: c.key, dir: s?.key === c.key && s.dir === 'desc' ? 'asc' : 'desc' }))}}>
                      {c.label}<ArrowDownUp size={11} aria-hidden="true" className={sort?.key === c.key ? 'text-brand' : 'opacity-40'} />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map(r => (
              <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx('border-b border-line/70 last:border-0 dark:border-night-line/70', onRowClick && 'rf-press-row cursor-pointer hover:bg-paper dark:hover:bg-night')}>
                {columns.map(c => <td key={c.key} className={cx('px-4 text-nile dark:text-slate-200', dense ? 'py-2' : 'py-3', c.align === 'end' && 'text-end')}>{c.render ? c.render(r) : (r[c.key] ?? '—')}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs text-slate-500 dark:border-night-line">
          <span role="status" className="rf-num">{fmtNum(currentPage * pageSize + 1)}–{fmtNum(Math.min(sorted.length, (currentPage + 1) * pageSize))} من {fmtNum(sorted.length)}</span>
          <div className="flex gap-1">
            <Button size="sm" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0}>السابق</Button>
            <Button size="sm" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pages - 1}>التالي</Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ----- charts (single series: one hue, the brand color; values on hover) -----

// Daily column chart. data: [{x:'2026-11-01', y:3}]
export function ColumnChart({ data, height = 168, label = '', valueLabel = '', emptyText = 'لا توجد بيانات في الفترة دي' }) {
  const [hover, setHover] = useState(null)
  if (!data.length || data.every(d => !d.y)) return <Empty title={emptyText} />
  const max = Math.max(1, ...data.map(d => d.y))
  const W = 640, H = height, padB = 22, padT = 10, padX = 4, padL = 30
  const bw = (W - padL - padX) / data.length
  const gap = Math.min(4, bw * 0.25)
  const y = v => padT + (H - padT - padB) * (1 - v / max)
  const ticks = [0, Math.ceil(max / 2), max]
  const total = data.reduce((s, d) => s + d.y, 0)
  return (
    <figure className="relative" aria-label={label}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" dir="ltr">
        {[...new Set(ticks)].map(t => <g key={t}><line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="stroke-line dark:stroke-night-line" strokeWidth="1" /><text x={padL - 6} y={y(t) + 3} textAnchor="end" className="fill-slate-400 text-[10px]">{fmtNum(t)}</text></g>)}
        {data.map((d, i) => {
          const h = Math.max(d.y ? 2 : 0, H - padB - y(d.y))
          const x = padL + i * bw + gap / 2
          return (
            <g key={d.x} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={padL + i * bw} y={padT} width={bw} height={H - padT - padB} fill="transparent" />
              <rect x={x} y={H - padB - h} width={Math.max(1, bw - gap)} height={h} rx={Math.min(4, (bw - gap) / 2)} className={hover === i ? 'fill-nile dark:fill-white' : 'fill-brand dark:fill-brand-light'} />
            </g>
          )
        })}
        {data.map((d, i) => (i % Math.ceil(data.length / 6) === 0 || i === data.length - 1) && <text key={'l' + d.x} x={padL + i * bw + bw / 2} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[10px]">{String(d.x).slice(5)}</text>)}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg dark:border-night-line dark:bg-night" style={{ left: `${Math.min(78, Math.max(4, (hover / data.length) * 100))}%` }}>
          <p className="font-semibold text-nile dark:text-white rf-num" dir="ltr">{data[hover].x}</p>
          <p className="text-slate-500 dark:text-slate-400"><span className="font-bold text-nile dark:text-white rf-num">{fmtNum(data[hover].y)}</span> {valueLabel}</p>
        </div>
      )}
      <figcaption className="sr-only">{label}: {fmtNum(total)}</figcaption>
    </figure>
  )
}

// Sorted horizontal bars for a breakdown. items: [{label, value, hint?}]
export function BarList({ items, total, emptyText = 'لا توجد بيانات', format = fmtNum, sort = true, scaleToTotal = false }) {
  const rows = sort ? items.filter(i => i.value > 0).sort((a, b) => b.value - a.value) : items.filter(i => i.value >= 0)
  if (!rows.length || rows.every(r => !r.value)) return <Empty title={emptyText} />
  const sum = total ?? rows.reduce((s, r) => s + r.value, 0)
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`} title={`${r.label}: ${format(r.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
            <span className="truncate font-medium text-nile dark:text-slate-200">{r.label}{r.hint && <span className="ms-1.5 text-xs font-normal text-slate-400">{r.hint}</span>}</span>
            <span className="shrink-0 text-slate-500 rf-num dark:text-slate-400" dir="ltr"><b className="font-semibold text-nile dark:text-white">{format(r.value)}</b> · {sort ? `${sum ? Math.round((r.value / sum) * 100) : 0}%` : `${Math.round((r.value / max) * 100)}%`}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-paper dark:bg-night"><div className="h-full rounded-full bg-brand dark:bg-brand-light" style={{ width: `${scaleToTotal ? Math.min(100, Math.max(0, sum ? (r.value / sum) * 100 : 0)) : Math.max(2, (r.value / max) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-nile dark:text-slate-200">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] leading-5 text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  )
}

export const inputCls = 'h-10 w-full rounded-xl border border-line bg-white px-3 text-[13px] text-nile outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 dark:border-night-line dark:bg-night dark:text-slate-100'
export const textareaCls = 'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[13px] leading-6 text-nile outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 dark:border-night-line dark:bg-night dark:text-slate-100'

export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-1">
      <span><span className="block text-[13px] font-semibold text-nile dark:text-slate-100">{label}</span>{hint && <span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">{hint}</span>}</span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={!!checked} onChange={e => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 dark:bg-white/20" />
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all [inset-inline-start:2px] peer-checked:[inset-inline-start:22px]" />
      </span>
    </label>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-xl border border-line bg-paper p-0.5 dark:border-night-line dark:bg-night" role="tablist">
      {options.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={cx('rounded-[10px] px-3 py-1.5 text-xs font-semibold transition', value === k ? 'bg-white text-nile shadow-sm dark:bg-night-2 dark:text-white' : 'text-slate-500 hover:text-nile dark:text-slate-400')}>{l}</button>
      ))}
    </div>
  )
}

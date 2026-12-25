// Rafeeq admin design system — shared building blocks for every dashboard page.
// One card style, one table style, one stat style, one chart style, so pages look like one product.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownUp, Inbox } from 'lucide-react'
import { adminText } from './adminI18n'

export const cx = (...a) => a.filter(Boolean).join(' ')

// The screen's name is printed once, in the shell's own bar above every page (which carries it as the page's h1).
// Muse's dashboard review: that bar and this banner both said the name, so the page said it twice. The banner keeps
// what the bar cannot carry — the sentence that explains the screen and the actions that belong to it. `title` is
// still accepted so no call site has to change, and it is deliberately not drawn.
export function PageHeader({ title, subtitle, actions, equalActions = false }) {
  void title
  // A screen that brings neither a sentence nor an action has nothing for the banner to hold, and an empty banner is
  // a band of colour with no meaning. The shell bar already names the screen, so the header simply is not drawn.
  if (!subtitle && !actions) return null
  return (
    <div className={cx('rf-admin-page-header mb-4 flex min-w-0 flex-wrap items-center justify-between gap-3', !subtitle && 'rf-page-header--bare')}>
      {actions && <div className={cx('rf-admin-header-actions flex min-w-0 max-w-full flex-wrap items-center gap-2', equalActions && 'w-full max-sm:grid max-sm:grid-cols-2 max-sm:[&>button]:w-full max-sm:[&>button]:whitespace-normal sm:w-auto')}>{actions}</div>}
      {subtitle && <p className="min-w-0 flex-1 basis-[18rem] max-w-3xl text-[13px] leading-6 text-slate-600 dark:text-slate-300">{subtitle}</p>}
    </div>
  )
}

export function Card({ title, subtitle, actions, children, className = '', pad = true, dir }) {
  return (
    <section dir={dir} className={cx('rf-a-card min-w-0 rounded-xl border border-line bg-white dark:border-night-line dark:bg-night-2', className)}>
      {(title || subtitle || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3 dark:border-night-line">
          <div className="min-w-0">
            {title && <h2 className="rf-card-title text-[14px] font-semibold text-nile dark:text-white">{title}</h2>}
            {subtitle && <p className="rf-card-sub mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">{actions}</div>}
        </header>
      )}
      {children != null ? <div className={pad ? 'min-w-0 p-3 sm:p-4' : 'min-w-0'}>{children}</div> : null}
    </section>
  )
}

export function Button({ variant = 'secondary', size = 'md', className = '', ...p }) {
  const v = {
    primary: 'bg-brand text-white hover:bg-brand/90 disabled:bg-slate-200 disabled:text-slate-700 disabled:hover:bg-slate-200 disabled:opacity-100 dark:disabled:bg-night-line dark:disabled:text-slate-200 dark:disabled:hover:bg-night-line',
    dark: 'bg-nile text-white hover:bg-nile/90 dark:bg-brand disabled:bg-slate-200 disabled:text-slate-700 disabled:hover:bg-slate-200 disabled:opacity-100 dark:disabled:bg-night-line dark:disabled:text-slate-200 dark:disabled:hover:bg-night-line',
    secondary: 'border border-line bg-white text-nile hover:bg-paper disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-700 disabled:hover:bg-slate-100 dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:hover:bg-night dark:disabled:border-night-line dark:disabled:bg-night dark:disabled:text-slate-200 dark:disabled:hover:bg-night',
    ghost: 'text-nile hover:bg-nile/5 disabled:bg-slate-100 disabled:text-slate-700 dark:text-slate-200 dark:hover:bg-white/5 dark:disabled:bg-night dark:disabled:text-slate-200',
    danger: 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 dark:disabled:border-night-line dark:disabled:bg-night dark:disabled:text-slate-200'
  }[variant]
  const s = size === 'sm' ? 'min-h-11 px-3 py-2 text-xs sm:min-h-8 sm:py-1' : 'min-h-11 px-3.5 py-2 text-[13px] sm:min-h-9 sm:py-1.5'
  return <button type="button" className={cx('inline-flex min-w-0 max-w-full items-center justify-center gap-1.5 break-words rounded-lg text-center font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-100', v, s, className)} {...p} />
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
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>{children}</span>
}

const nf = new Intl.NumberFormat('en-US')
// An unread number says «لسه», never a dash: a dash reads as zero or as nothing-to-see (dashboard rule, 16 Dec).
export const fmtNum = (n, lang = 'ar') => (n === null || n === undefined || Number.isNaN(n) ? adminText(lang, 'لسه') : nf.format(Math.round(n)))

// A KPI tile: label, big number, optional delta vs previous period and a footnote.
export function Stat({ label, value, sample, delta, deltaLabel, foot, icon: Icon, tone = 'brand', onClick, lang = 'ar' }) {
  const up = typeof delta === 'number' && delta > 0
  const down = typeof delta === 'number' && delta < 0
  const Tag = onClick ? 'button' : 'div'
  // A value that was never read is a state, not a number: a dashed card and a named placeholder, not a dash.
  const unread = value === '\u2014' || value == null || value === adminText(lang, 'لسه')
  const numeric = /^[\d.,%+\-\u2014\s]+$/.test(String(value ?? ''))
  return (
    <Tag {...(onClick?{type:'button'}:{})} onClick={onClick} className={cx('rf-a-stat flex h-full min-w-0 min-h-[108px] flex-col justify-start gap-2 rounded-xl border border-line bg-white p-4 text-start dark:border-night-line dark:bg-night-2', unread && 'rf-a-stat-empty border-dashed', onClick && 'rf-a-card transition-colors hover:border-brand/40')}>
      <div className="flex min-h-10 items-start gap-1.5">
        {Icon && <Icon size={22} aria-hidden="true" className="shrink-0 rounded-lg bg-mint-wash p-1 text-brand dark:bg-brand/20 dark:text-brand-light" />}
        <p className="rf-a-stat-label text-[13px] font-medium text-slate-600 dark:text-slate-300">{label}</p>
      </div>
      {/* Equal heights are kept on purpose: a row of cards that ends ragged reads as broken. The free space is
          shared above and below the number (my-auto) instead of collecting under the foot, which is what made a
          216px card with 142px of content look empty. */}
      <div className="mt-1 min-w-0">
        {unread
          ? <p className="inline-flex max-w-full items-center break-words rounded-lg border border-dashed border-slate-400 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:border-slate-500 dark:text-slate-300">{adminText(lang, 'لسه ما اتحمّلش')}</p>
          : <p className={cx('rf-num rf-a-stat-num font-bold text-nile dark:text-white', numeric ? 'text-[30px] leading-none' : 'whitespace-nowrap text-[19px] leading-tight rf-a-stat-text')}><bdi dir={numeric?'ltr':'auto'}>{value}</bdi></p>}
        {sample && <p className="rf-a-stat-sample mt-1 text-[13px] font-medium leading-tight text-slate-500 dark:text-slate-400">{adminText(lang, 'عينة من {sample}', { sample })}</p>}
        {(delta !== undefined || foot) && (
          <p className="rf-a-stat-foot mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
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
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/20 dark:text-brand-light"><Inbox size={20} aria-hidden="true" /></span>
      <p className="text-sm font-semibold text-nile dark:text-white">{title}</p>
      {body && <p className="max-w-sm text-xs leading-6 text-slate-500 dark:text-slate-400">{body}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={cx('animate-pulse motion-reduce:animate-none rounded-lg bg-slate-200/70 dark:bg-white/10', className)} />
}

// Sortable, searchable table. columns: [{key, label, render?, sort?, align?, width?}]
export function DataTable({ lang = 'ar', label, columns, rows, rowKey = r => r.id, onRowClick, empty, initialSort, pageSize = 25, dense = false, cardRender, loading = false }) {
  const [sort, setSort] = useState(initialSort || null)
  const [page, setPage] = useState(0)
  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find(c => c.key === sort.key)
    const val = col?.sort || (r => r[sort.key])
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b)
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), lang === 'en' ? 'en' : 'ar')
      return sort.dir === 'asc' ? c : -c
    })
  }, [rows, sort, columns, lang])
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage = Math.min(page, pages - 1)
  useEffect(() => setPage(previous => Math.min(previous, pages - 1)), [pages])
  // A new row set (a filter or search changed) starts at page one: staying on page three of a
  // different list hides its first rows. The signature is the row keys, so a re-render carrying
  // the same rows - the common inline-array case - never resets the page under the reader.
  const rowSignature = useMemo(() => { try { return rows.map(r => String(rowKey(r))).join('\u0001') } catch { return '' } }, [rows, rowKey])
  const lastSignature = useRef(rowSignature)
  useEffect(() => {
    if (lastSignature.current !== rowSignature) { lastSignature.current = rowSignature; setPage(0) }
  }, [rowSignature])
  const view = sorted.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  // A first load is not an empty table. Until rows arrive the table draws its own shape as skeleton rows, so the
  // page never flashes «no data» and the layout does not jump when the rows land (same rule the rest of the admin
  // follows: loading, content, empty and error are separate states, one at a time).
  if (!rows.length) {
    if (loading) return (
      <div role="status" aria-busy="true" data-testid="data-skeleton" className="w-full">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[13px]" aria-hidden="true">
            <thead>
              <tr className="border-b border-line text-xs text-slate-500 dark:border-night-line dark:text-slate-400">
                {columns.map(c => <th key={c.key} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold text-start">{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-line/70 dark:border-night-line/70">
                  {columns.map((c, ci) => <td key={c.key} className="px-4 py-3"><span className="block h-3 rounded bg-slate-200/70 dark:bg-white/10" style={{ width: `${55 + ((i * 7 + ci * 11) % 35)}%` }} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">{adminText(lang,'بيتحمّل…')}</p>
      </div>
    )
    return empty || <Empty title={adminText(lang,'لا توجد بيانات بعد')} />
  }
  return (
    <div>
      {cardRender&&<ul className="divide-y divide-line/70 md:hidden dark:divide-night-line/70" aria-label={label || adminText(lang,'جدول البيانات')} data-testid="data-cards">
        {view.map(r=><li key={rowKey(r)}><div role={onRowClick?'button':undefined} tabIndex={onRowClick?0:undefined} onClick={onRowClick?()=>onRowClick(r):undefined} onKeyDown={onRowClick?e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onRowClick(r)}}:undefined} className={cx('px-4 py-3',onRowClick&&'cursor-pointer active:bg-paper dark:active:bg-night')}>{cardRender(r)}</div></li>)}
      </ul>}
      <div role="region" aria-label={label || adminText(lang,'جدول البيانات')} tabIndex={0} className={cx(cardRender&&'hidden md:block','max-w-full overflow-x-auto focus-visible:outline-offset-[-2px]')}>
        <table className="w-full min-w-[640px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line text-xs text-slate-500 dark:border-night-line dark:text-slate-400">
              {columns.map(c => (
                <th key={c.key} scope="col" aria-sort={sort?.key===c.key?(sort.dir==='asc'?'ascending':'descending'):undefined} className={cx('whitespace-nowrap px-4 py-2.5 font-semibold', c.align === 'end' ? 'text-end' : 'text-start')} style={c.width ? { width: c.width } : undefined}>
                  {c.sortable === false ? c.label : (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-nile dark:hover:text-white" onClick={() => {setPage(0);setSort(s => ({ key: c.key, dir: s?.key === c.key && s.dir === 'desc' ? 'asc' : 'desc' }))}}>
                      {c.label}<ArrowDownUp size={13} aria-hidden="true" className={sort?.key === c.key ? 'shrink-0 text-brand dark:text-mint' : 'shrink-0 text-slate-500 dark:text-slate-300'} />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map(r => (
              <tr key={rowKey(r)} tabIndex={onRowClick?0:undefined} onKeyDown={onRowClick?event=>{if(event.target===event.currentTarget&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onRowClick(r)}}:undefined} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cx('border-b border-line/70 last:border-0 dark:border-night-line/70', onRowClick && 'rf-press-row cursor-pointer hover:bg-paper dark:hover:bg-night')}>
                {columns.map(c => <td key={c.key} className={cx('px-4 text-nile dark:text-slate-200', dense ? 'py-2' : 'py-3', c.align === 'end' && 'text-end')}>{c.render ? c.render(r) : (r[c.key] === null || r[c.key] === undefined || r[c.key] === '' ? adminText(lang, 'لسه') : r[c.key])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2.5 sm:px-4 text-xs text-slate-500 dark:border-night-line">
          <span role="status" className="rf-num">{fmtNum(currentPage * pageSize + 1)}–{fmtNum(Math.min(sorted.length, (currentPage + 1) * pageSize))} {lang==='en'?'of':'من'} {fmtNum(sorted.length)}</span>
          <div className="flex gap-1">
            <Button size="sm" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0}>{adminText(lang,'السابق')}</Button>
            <Button size="sm" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pages - 1}>{adminText(lang,'التالي')}</Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ----- charts (single series: one hue, the brand color; values on hover) -----

// Daily column chart. data: [{x:'2026-11-01', y:3}]
export function ColumnChart({ lang = 'ar', data, height = 168, label = '', valueLabel = '', emptyText }) {
  const [hover, setHover] = useState(null)
  if (!data.length) return <Empty title={emptyText || adminText(lang,'لا توجد بيانات في الفترة دي')} />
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
        {[...new Set(ticks)].map(t => <g key={t}><line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="stroke-line dark:stroke-night-line" strokeWidth="1" /><text x={padL - 6} y={y(t) + 3} textAnchor="end" className="fill-slate-400 text-xs">{fmtNum(t)}</text></g>)}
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
        {data.map((d, i) => (i % Math.ceil(data.length / 6) === 0 || i === data.length - 1) && <text key={'l' + d.x} x={padL + i * bw + bw / 2} y={H - 6} textAnchor="middle" className="fill-slate-400 text-xs">{String(d.x).slice(5)}</text>)}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg dark:border-night-line dark:bg-night" style={{ left: `${Math.min(78, Math.max(4, (hover / data.length) * 100))}%` }}>
          <p className="font-semibold text-nile dark:text-white rf-num" dir="ltr">{data[hover].x}</p>
          <p className="text-slate-500 dark:text-slate-400"><span className="font-bold text-nile dark:text-white rf-num">{fmtNum(data[hover].y)}</span> {valueLabel}</p>
        </div>
      )}
      <figcaption className="sr-only">{label}: {fmtNum(total)}{data.map(d => ` · ${d.x}: ${fmtNum(d.y)}`).join('')}</figcaption>
    </figure>
  )
}

// Sorted horizontal bars for a breakdown. items: [{label, value, hint?}]
export function BarList({ lang = 'ar', items, total, emptyText, format = fmtNum, sort = true, scaleToTotal = false }) {
  const positive = items.filter(i => i.value > 0)
  const rows = sort ? (positive.length ? positive.sort((a, b) => b.value - a.value) : items.filter(i => i.value >= 0)) : items.filter(i => i.value >= 0)
  if (!rows.length) return <Empty title={emptyText || adminText(lang,'لا توجد بيانات')} />
  const sum = total ?? rows.reduce((s, r) => s + r.value, 0)
  const max = Math.max(1, ...rows.map(r => r.value))
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`} title={`${r.label}: ${format(r.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
            <span className="truncate font-medium text-nile dark:text-slate-200">{r.label}{r.hint && <span className="ms-1.5 text-xs font-normal text-slate-600 dark:text-slate-400">{r.hint}</span>}</span>
            <span className="shrink-0 text-slate-500 rf-num dark:text-slate-400" dir="ltr"><b className="font-semibold text-nile dark:text-white">{format(r.value)}</b> · {sum ? Math.round((r.value / sum) * 100) : 0}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-paper dark:bg-night"><div className="h-full rounded-full bg-brand dark:bg-brand-light" style={{ width: `${scaleToTotal ? Math.min(100, Math.max(0, sum ? (r.value / sum) * 100 : 0)) : r.value ? Math.max(2, (r.value / max) * 100) : 0}%` }} /></div>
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
      {hint && <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  )
}

export const inputCls = 'h-11 w-full rounded-xl border border-line bg-white px-3 text-[13px] text-nile outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 dark:border-night-line dark:bg-night dark:text-slate-100'
export const textareaCls = 'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[13px] leading-6 text-nile outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 dark:border-night-line dark:bg-night dark:text-slate-100'

export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start justify-between gap-4 py-1">
      <span><span className="block text-[13px] font-semibold text-nile dark:text-slate-100">{label}</span>{hint && <span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">{hint}</span>}</span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={!!checked} onChange={e => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand dark:bg-white/20" />
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all [inset-inline-start:2px] peer-checked:[inset-inline-start:22px]" />
      </span>
    </label>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex max-w-full flex-wrap items-stretch rounded-xl border border-line bg-paper p-1 dark:border-night-line dark:bg-night" role="group">
      {options.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={cx('min-h-11 rounded-md px-3 py-1.5 text-xs font-semibold transition sm:min-h-9', value === k ? 'bg-white text-nile shadow-sm dark:bg-white/10 dark:text-white' : 'text-slate-500 hover:text-nile dark:text-slate-400')}>{l}</button>
      ))}
    </div>
  )
}

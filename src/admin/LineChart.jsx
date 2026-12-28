import { arDateTime } from '../utils/dateFormat'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Empty, fmtNum } from './ui'
import { fittedLabels, lineGeometry } from './chartGeometry'

// Same data shape and empty rule as ColumnChart, drawn as a line: [{ x: '2026-12-02', y: 12 }].
// A gap in the record is dropped, never drawn as zero, so a missing day cannot look like a
// day with no activity. No Firebase here: the caller owns loading and the source state.
export function LineChart({ data, height = 168, label = '', valueLabel = '', emptyText = 'لا توجد بيانات في الفترة دي', lang = 'ar' }) {
  const box = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(entries => {
      const next = entries[0] && entries[0].contentRect ? entries[0].contentRect.width : 0
      setWidth(w => (Math.abs(w - next) < 0.5 ? w : next))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const dateLabel = d => arDateTime(d.key, { time: false, year: false, lang }) || String(d.key)
  const g = useMemo(() => lineGeometry(data, { height, width, labelText: dateLabel }), [data, height, width, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const dateLabelWidth = useMemo(() => Math.max((g.text && g.text.labelW) || 0, g.dateLabelW || 0), [g])
  const [hover, setHover] = useState(null)
  if (g.empty) return <Empty title={emptyText} />
  // The fitter was told how wide a tick number is, but the labels under the line are dates («17 ديسمبر»),
  // which are three times wider — so on a short range the last two dates printed on top of each other.
  // Measure the date labels instead, and keep the tick width as the floor.
  const shown = fittedLabels(g.dots, { labelWidth: dateLabelWidth })
  const total = g.dots.reduce((s, d) => s + d.value, 0)
  return (
    <figure ref={box} className="relative" aria-label={label}>
      <svg viewBox={`0 0 ${g.width} ${g.height}`} className="h-auto w-full" role="img" dir="ltr" style={{ direction: 'ltr' }}>
        {g.ticks.map(t => (
          <g key={t}>
            <line x1={g.padL} x2={g.width} y1={g.y(t)} y2={g.y(t)} className="stroke-line dark:stroke-night-line" strokeWidth="1" />
            <text x={g.padL - 6} y={g.y(t) + 3} textAnchor="end" fontSize={g.fontSize} className="fill-slate-400">{fmtNum(t)}</text>
          </g>
        ))}
        <polyline points={g.points} fill="none" className="stroke-brand dark:stroke-brand-light" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {g.dots.map((d, i) => (
          <g key={d.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={d.x - 8} y={g.padT} width={16} height={g.height - g.padT - g.padB} fill="transparent" />
            <circle cx={d.x} cy={d.y} r={hover === i ? 4 : 2.5} className={hover === i ? 'fill-nile dark:fill-white' : 'fill-brand dark:fill-brand-light'} />
          </g>
        ))}
        {shown.map(i => (
          <text key={'l' + g.dots[i].key} x={g.dots[i].labelX} y={g.height - 6} textAnchor='middle' fontSize={g.fontSize} className='fill-slate-400'>{dateLabel(g.dots[i])}</text>
        ))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg dark:border-night-line dark:bg-night" style={{ left: `${Math.min(78, Math.max(4, (hover / g.dots.length) * 100))}%` }}>
          <p className="font-semibold text-nile dark:text-white rf-num" dir="ltr">{g.dots[hover].key}</p>
          <p className="text-slate-500 dark:text-slate-400"><span className="font-bold text-nile dark:text-white rf-num">{fmtNum(g.dots[hover].value)}</span> {valueLabel}</p>
        </div>
      )}
      <figcaption className="sr-only">{label}: {fmtNum(total)}</figcaption>
    </figure>
  )
}

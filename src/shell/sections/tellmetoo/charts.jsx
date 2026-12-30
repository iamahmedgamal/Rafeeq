import { useEffect, useId, useRef, useState } from 'react'
import { count, dayName } from './words'

// The values are in section.css, one set for each look, both checked for colour blindness and contrast. Order is fixed;
// red is kept for trouble and never used here.
export const INK = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']
const REST = 'var(--rest)'

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  return [ref, width]
}

// A round number at the top, so the lines behind the chart can be read. Counts are whole, so the smallest top is 4.
export function ceiling(top) {
  if (top <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(top))
  return [1, 2, 4, 6, 8, 10].map(n => n * step).find(n => n >= top)
}

// A smooth line that never rises above or dips below the days it joins (monotone cubic).
export function curve(points) {
  if (points.length < 2) return points.length ? `M${points[0].join(' ')}` : ''
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const lean = points.map((_, i) => {
    const a = slope[i - 1] ?? slope[i]
    const b = slope[i] ?? slope[i - 1]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  const n = value => Math.round(value * 100) / 100
  return points.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = points[i]
    const third = (x - px) / 3
    return `${path}C${n(px + third)} ${n(py + lean[i] * third)} ${n(x - third)} ${n(y - lean[i + 1] * third)} ${n(x)} ${n(y)}`
  }, `M${n(points[0][0])} ${n(points[0][1])}`)
}

// Lines on one scale. Time runs left to right, as people read a chart whatever language is around it.
// `name` says what a point stands for when it is not a calendar day.
export function Lines({ title, days, series, height = 220, name = day => dayName(day.day), unit = '' }) {
  const [box, width] = useWidth()
  const [at, setAt] = useState(null)
  const fill = useId()
  const pad = { top: 12, right: 12, bottom: 26, left: 40 }
  const inner = Math.max(0, width - pad.left - pad.right)
  const base = height - pad.bottom
  const top = ceiling(Math.max(...series.flatMap(line => days.map(day => day[line.field]))))
  const x = i => pad.left + (inner * i) / Math.max(1, days.length - 1)
  const y = value => base - ((base - pad.top) * value) / top
  const ticks = [...new Set([0, Math.floor((days.length - 1) / 2), days.length - 1])]
  const point = event => {
    const { left } = box.current.getBoundingClientRect()
    setAt(Math.min(days.length - 1, Math.max(0, Math.round(((event.clientX - left - pad.left) / inner) * (days.length - 1)))))
  }
  const keys = event => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!move) return
    event.preventDefault()
    setAt(old => Math.min(days.length - 1, Math.max(0, (old ?? days.length - 1) + move)))
  }
  const shown = at === null ? null : days[at]
  return (
    <div className="tmt-chart" dir="ltr" ref={box} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" tabIndex={0} aria-label={`${title}. ${series.map(line => `${line.label}: ${unit ? days.map(day => `${name(day)} ${count(day[line.field])}${unit}`).join('، ') : count(days.reduce((sum, day) => sum + day[line.field], 0))}`).join('، ')}`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onKeyDown={keys} onBlur={() => setAt(null)}>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc815" stopOpacity=".42" /><stop offset="1" stopColor="#ffc815" stopOpacity="0" /></linearGradient>
          {[0, 0.5, 1].map(part => (
            <g key={part}>
              <line className="tmt-grid" x1={pad.left} x2={width - pad.right} y1={y(top * part)} y2={y(top * part)} />
              <text x={pad.left - 8} y={y(top * part) + 4} textAnchor="end">{count(top * part)}{unit}</text>
            </g>
          ))}
          {ticks.map(i => <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'}>{`\u2067${name(days[i])}\u2069`}</text>)}
          {series.map((line, i) => {
            const path = curve(days.map((day, index) => [x(index), y(day[line.field])]))
            return (
              <g key={line.field}>
                {i === 0 && <path className="tmt-area" d={`${path}L${x(days.length - 1)} ${base}L${x(0)} ${base}Z`} fill={`url(#${fill})`} />}
                <path className="tmt-stroke" d={path} stroke={line.color} pathLength="1" />
              </g>
            )
          })}
          {shown && <line className="tmt-hair" x1={x(at)} x2={x(at)} y1={pad.top} y2={base} />}
          {series.map(line => <circle key={line.field} cx={x(at ?? days.length - 1)} cy={y(days[at ?? days.length - 1][line.field])} r="4.5" fill={line.color} stroke="var(--card)" strokeWidth="2" />)}
        </svg>
      )}
      {shown && (
        <div className="tmt-tip" dir="rtl" style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }}>
          <span>{name(shown)}</span>
          {series.map(line => <p key={line.field}><i style={{ background: line.color }} /><b>{count(shown[line.field])}{unit}</b> {line.label}</p>)}
        </div>
      )}
    </div>
  )
}

export const Legend = ({ series }) => <p className="tmt-legend">{series.map(line => <span key={line.field}><i style={{ background: line.color }} />{line.label}</span>)}</p>

export function Spark({ days, field }) {
  const top = Math.max(1, ...days.map(day => day[field]))
  const points = days.map((day, i) => [(i / Math.max(1, days.length - 1)) * 116 + 2, 30 - (day[field] / top) * 26])
  return <svg className="tmt-spark" viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true"><path d={`${curve(points)}L118 34L2 34Z`} fill="#ffc815" opacity=".28" /><path d={curve(points)} fill="none" stroke={INK[0]} strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
}

// Past four slices a ring stops being readable, so the small ones become one.
export function slices(parts, most = 4) {
  const full = parts.filter(part => part.n > 0)
  if (full.length <= most) return full
  const rest = full.slice(most - 1)
  return [...full.slice(0, most - 1), { label: 'غير كده', n: rest.reduce((sum, part) => sum + part.n, 0), rest: true }]
}

export function Ring({ title, parts, unit, empty }) {
  const [on, setOn] = useState(null)
  const shown = slices(parts)
  const total = shown.reduce((sum, part) => sum + part.n, 0)
  if (!total) return <p className="tmt-quiet">{empty}</p>
  const round = 2 * Math.PI * 42
  const gap = shown.length > 1 ? 3 : 0
  let turned = 0
  const share = part => { const percent = (part.n / total) * 100; return percent < 1 ? 'أقل من 1%' : `${count(Math.round(percent))}%` }
  const now = on === null ? null : shown[on]
  return (
    <div className="tmt-ring">
      <div>
        <svg viewBox="0 0 110 110" role="img" aria-label={`${title}. ${shown.map(part => `${part.label}: ${share(part)}`).join('، ')}`} onPointerLeave={() => setOn(null)}>
          {shown.map((part, i) => {
            const size = (part.n / total) * round
            const from = turned
            turned += size
            return <circle key={part.label} cx="55" cy="55" r="42" fill="none" stroke={part.rest ? REST : INK[i]} strokeWidth={on === i ? 18 : 14} strokeDasharray={`${Math.max(1, size - gap)} ${round}`} strokeDashoffset={-from} transform="rotate(-90 55 55)" onPointerEnter={() => setOn(i)} />
          })}
        </svg>
        <p><b>{now ? share(now) : count(total)}</b><span>{now ? now.label : unit}</span></p>
      </div>
      <ul>{shown.map((part, i) => <li key={part.label} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}><i style={{ background: part.rest ? REST : INK[i] }} /><span>{part.label}</span><b>{count(part.n)}</b><em>{share(part)}</em></li>)}</ul>
    </div>
  )
}

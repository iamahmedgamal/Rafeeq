import { useCallback, useEffect, useState } from 'react'
import { explain } from './api'
import { Problem } from './parts'
import { count, dayName } from './words'

const SERIES = [['accounts', 'حسابات جديدة'], ['messages', 'رسايل'], ['reports', 'بلاغات']]

// One measure per chart and one scale per chart: accounts and messages differ by a hundred times, and sharing an axis
// would flatten the smaller one to nothing. Time runs right to left, like the page.
function Bars({ title, days, field }) {
  const [at, setAt] = useState(null)
  const top = Math.max(1, ...days.map(day => day[field]))
  const total = days.reduce((sum, day) => sum + day[field], 0)
  const shown = at === null ? null : days[at]
  return (
    <figure className="tmt-bars">
      <figcaption><b>{title}</b> <span>{shown ? `${dayName(shown.day)}: ${count(shown[field])}` : `المجموع ${count(total)}، وأعلى يوم ${count(Math.max(...days.map(day => day[field])))}`}</span></figcaption>
      <div role="img" aria-label={`${title}: المجموع ${count(total)} في ${count(days.length)} يوم`} onPointerLeave={() => setAt(null)}>
        {days.map((day, index) => (
          <i key={day.day} data-on={at === index || undefined} onPointerEnter={() => setAt(index)} onPointerDown={() => setAt(index)}>
            <u style={{ height: `${(day[field] / top) * 100}%` }} />
          </i>
        ))}
      </div>
      <p><span>{dayName(days[0].day)}</span><span>{dayName(days.at(-1).day)}</span></p>
    </figure>
  )
}

export default function Daily({ desk }) {
  const [span, setSpan] = useState(30)
  const [days, setDays] = useState(null)
  const [failed, setFailed] = useState('')
  const load = useCallback(() => {
    let live = true
    setFailed('')
    desk.daily(span).then(data => live && setDays(data.days), problem => live && setFailed(explain(problem)))
    return () => { live = false }
  }, [desk, span])
  useEffect(() => load(), [load])
  return (
    <>
      <div className="tmt-tabs">{[7, 30, 90].map(value => <button key={value} type="button" aria-pressed={span === value} onClick={() => setSpan(value)}>آخر {count(value)} يوم</button>)}</div>
      <Problem retry={load}>{failed}</Problem>
      {!days && !failed && <p className="tmt-quiet">ثانية…</p>}
      {days?.length > 0 && (
        <>
          {SERIES.map(([field, title]) => <Bars key={field} title={title} days={days} field={field} />)}
          <p className="tmt-quiet">بنعدّ اللي لسه موجود. الرسالة أو الحساب اللي اتمسح بيخرج من العدد.</p>
          <details className="tmt-table">
            <summary>الأرقام في جدول</summary>
            <table>
              <thead><tr><th scope="col">اليوم</th>{SERIES.map(([field, title]) => <th key={field} scope="col">{title}</th>)}</tr></thead>
              <tbody>{[...days].reverse().map(day => <tr key={day.day}><th scope="row">{dayName(day.day)}</th>{SERIES.map(([field]) => <td key={field}>{count(day[field])}</td>)}</tr>)}</tbody>
            </table>
          </details>
        </>
      )}
    </>
  )
}

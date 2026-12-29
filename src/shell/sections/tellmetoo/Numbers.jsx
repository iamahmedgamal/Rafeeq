import { useCallback, useState } from 'react'
import { INK, Lines, Ring } from './charts'
import { Change } from './Home'
import { useFetched } from './hooks'
import { Loading, Panel, Problem, Tabs } from './parts'
import { REASONS, ago, count, countries, csv, dayName, fullness, megabytes } from './words'

const SERIES = [['active', 'نشطين'], ['accounts', 'حسابات جديدة'], ['visits', 'زيارات'], ['messages', 'رسايل'], ['replies', 'ردود'], ['published', 'ردود اتنشرت'], ['likes', 'لايكات'], ['follows', 'متابعات'], ['reports', 'بلاغات']]

function Space({ space }) {
  return fullness(space).map(({ name, used, percent }) => (
    <div className="tmt-space" key={name}>
      <p><b>{name}</b> <span>{megabytes(used)} ميجا من {megabytes(space.limit)}</span></p>
      <div role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><u data-full={percent >= 80 || undefined} style={{ width: `${Math.min(100, Math.max(percent, 0.5))}%` }} /></div>
    </div>
  ))
}

function download(data) {
  const url = URL.createObjectURL(new Blob([csv(SERIES, data.days)], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: `tellmetoo-${data.days.at(-1).day}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// One measure to a chart: accounts and messages differ by a hundred times, and sharing a scale would flatten the smaller.
export default function Numbers({ desk, space }) {
  const [span, setSpan] = useState(30)
  const { data, failed, stale, reload } = useFetched(useCallback(() => desk.overview(span), [desk, span]))
  return (
    <>
      <div className="tmt-bar">
        <Tabs label="الفترة" tabs={[[7, 'آخر 7 أيام'], [30, 'آخر 30 يوم'], [90, 'آخر 90 يوم']]} value={span} onChange={setSpan} />
        {data && <span className="tmt-soft">اتحسبت {ago(data.at)}</span>}
        {data && <button type="button" className="tmt-line" onClick={() => download(data)}>نزّلها ملف Excel</button>}
      </div>
      <Problem retry={reload}>{failed}</Problem>
      {!data && !failed && <Loading />}
      {data && (
        <div className="tmt-fresh" data-stale={stale || undefined}>
          <div className="tmt-board">
            {SERIES.map(([field, label]) => (
              <Panel key={field} title={label}>
                <p className="tmt-total">{field === 'active' ? <><b>{count(Math.round((data.total.active / span) * 10) / 10)}</b> في اليوم</> : <b>{count(data.total[field])}</b>} <Change now={data.total[field]} before={data.before[field]} /></p>
                <Lines title={label} days={data.days} series={[{ field, label, color: INK[0] }]} height={170} />
              </Panel>
            ))}
            <Panel title="أسباب البلاغات"><Ring title="أسباب البلاغات" unit="بلاغ" empty="مفيش بلاغات في الفترة دي." parts={data.reasons.map(row => ({ label: REASONS[row.reason] || row.reason, n: row.n }))} /></Panel>
            <Panel title="الرسايل جاية من أنهي بلد"><Ring title="البلاد" unit="رسالة" empty="لسه مفيش رسايل اتعدّت. العد بدأ مع النسخة دي." parts={countries(data.countries)} /></Panel>
            {space && <Panel title="المساحة المجانية"><Space space={space} /></Panel>}
          </div>
          <p className="tmt-quiet">الرسايل والحسابات واللايكات بنعدّ منها اللي لسه موجود. النشط هو اللي فتح حسابه في اليوم ده. النشطين والزيارات بيتعدّوا من يوم ما النسخة دي نزلت.</p>
          <details className="tmt-table">
            <summary>الأرقام في جدول</summary>
            <div><table>
              <thead><tr><th scope="col">اليوم</th>{SERIES.map(([field, label]) => <th key={field} scope="col">{label}</th>)}</tr></thead>
              <tbody>{[...data.days].reverse().map(day => <tr key={day.day}><th scope="row">{dayName(day.day)}</th>{SERIES.map(([field]) => <td key={field}>{count(day[field])}</td>)}</tr>)}</tbody>
            </table></div>
          </details>
        </div>
      )}
    </>
  )
}

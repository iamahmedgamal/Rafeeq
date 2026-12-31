import { useCallback } from 'react'
import { INK, Legend, Lines, Ring } from './charts'
import { useFetched } from './hooks'
import { Loading, Panel, Problem } from './parts'
import { ago, count, dayName, hourName, percent, returning } from './words'

const BUSY = [{ field: 'messages', label: 'رسايل', color: INK[0] }, { field: 'replies', label: 'ردود', color: INK[1] }]
const Share = ({ rows, all }) => <dl className="tmt-pairs">{rows.map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{count(n)} <small>{percent(n, all)}</small></dd></div>)}</dl>

// Everyone who signed up on a day that is over: of them, how many opened the app again the next day, or a week or more later.
function cameBack(days, field) {
  const done = days.filter(day => day[field] !== null)
  const joined = done.reduce((sum, day) => sum + day.joined, 0), back = done.reduce((sum, day) => sum + day[field], 0)
  return [{ label: 'رجعوا', n: back }, { label: 'مرجعوش', n: joined - back }]
}

function Retention({ days }) {
  // A week at a time, so one quiet day with two signups does not swing the line from 0 to 100.
  const done = days.filter(day => day.d1 !== null)
  const next = done.map((day, i) => {
    const week = done.slice(Math.max(0, i - 6), i + 1).filter(other => other.day > new Date(Date.parse(day.day) - 7 * 864e5).toISOString().slice(0, 10))
    const joined = week.reduce((sum, other) => sum + other.joined, 0)
    return { day: day.day, share: joined ? Math.round((week.reduce((sum, other) => sum + other.d1, 0) / joined) * 100) : 0 }
  })
  return (
    <Panel title="بيرجعوا تاني يوم وبعد أسبوع؟" wide>
      <p className="tmt-soft">من اللي سجّلوا في آخر 30 يوم، من غير حسابات اختبار جوجل. اليوم بيدخل في الحساب لما يخلص، والأسبوع لما يعدّي أسبوع على التسجيل.</p>
      <div className="tmt-two">
        <div><h4 className="tmt-caption">تاني يوم</h4><Ring title="رجعوا تاني يوم" unit="سجّلوا" empty="لسه محدش سجّل من يوم كامل." parts={cameBack(days, 'd1')} /></div>
        <div><h4 className="tmt-caption">بعد أسبوع</h4><Ring title="رجعوا بعد أسبوع" unit="سجّلوا" empty="لسه محدش عدّى عليه أسبوع من تسجيله." parts={cameBack(days, 'd7')} /></div>
      </div>
      <p className="tmt-soft"><b>تاني يوم</b> يعني فتح التطبيق اليوم اللي بعد تسجيله. <b>بعد أسبوع</b> يعني فتحه في اليوم السابع أو بعده.</p>
      {next.length > 1 && <><h4 className="tmt-caption">تاني يوم، على مدار الشهر (متوسط كل 7 أيام)</h4><Lines title="نسبة اللي رجعوا تاني يوم، متوسط آخر 7 أيام تسجيل" unit="%" days={next} series={[{ field: 'share', label: 'رجعوا تاني يوم', color: INK[0] }]} /></>}
    </Panel>
  )
}

export default function Usage({ desk }) {
  const { data, failed, reload } = useFetched(useCallback(() => desk.usage(), [desk]))
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  const { steps, month, hours, cohorts } = data
  const back = returning(cohorts)
  const top = hours.reduce((best, hour) => (hour.messages + hour.replies > best.messages + best.replies ? hour : best))
  const busy = top.messages + top.replies > 0
  return (
    <>
      <p className="tmt-soft">آخر 30 يوم، واتحسبت {ago(data.at)}. بتتحدّث كل ربع ساعة.</p>
      <div className="tmt-board tmt-halves">
        {data.days && <Retention days={data.days} />}
        <Panel title="بيرجعوا أسبوع ورا أسبوع؟">
          {back.length > 1
            ? <><p className="tmt-total"><b>{count(back[1].share)}%</b> رجعوا في الأسبوع اللي بعد تسجيلهم</p><Lines title="نسبة اللي رجعوا" unit="%" days={back} name={week => `الأسبوع ${count(week.week + 1)}`} series={[{ field: 'share', label: 'رجعوا', color: INK[0] }]} /></>
            : <p className="tmt-quiet">محتاجين أسبوعين من التسجيلات على الأقل عشان الرقم ده يبقى له معنى.</p>}
        </Panel>
        <Panel title="إمتى التطبيق مشغول">
          {busy && <p className="tmt-total">أكتر وقت: <b>{hourName(top.hour)}</b></p>}
          <Legend series={BUSY} />
          <Lines title="الرسايل والردود على مدار اليوم" days={hours} name={hour => hourName(hour.hour)} series={BUSY} />
        </Panel>
        <Panel title="الحسابات الجديدة وصلت لفين">
          <Share all={steps.joined} rows={[['عملوا حساب', steps.joined], ['جاتلهم أول رسالة', steps.got], ['ردوا', steps.answered], ['نشروا رد', steps.shared]]} />
        </Panel>
        <Panel title="بيستخدموا إيه وهما بيردوا">
          <Share all={month.replies} rows={[['ردود', month.replies], ['اتنشرت', month.published], ['فيها صورة', month.pictures], ['صوتية', month.voices], ['على حد سأل باسمه', month.named], ['على أسئلة التطبيق', month.bank]]} />
          <p className="tmt-soft">{count(data.streaks)} عندهم ستريك شغال دلوقتي.</p>
        </Panel>
      </div>
      <details className="tmt-table">
        <summary>كل أسبوع تسجيل لوحده</summary>
        <div><table>
          <thead><tr><th scope="col">سجّلوا في أسبوع</th><th scope="col">عددهم</th>{cohorts.map((_, i) => <th key={i} scope="col">{i ? `بعد ${count(i)}` : 'نفس الأسبوع'}</th>)}</tr></thead>
          <tbody>{[...cohorts].reverse().map(row => <tr key={row.from}><th scope="row">{dayName(row.from)}</th><td>{count(row.joined)}</td>{cohorts.map((_, i) => <td key={i}>{i < row.weeks.length && row.joined ? percent(row.weeks[i], row.joined) : ''}</td>)}</tr>)}</tbody>
        </table></div>
      </details>
    </>
  )
}

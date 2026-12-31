import { useCallback, useContext, useState } from 'react'
import { INK, Legend, Lines, Ring, Spark } from './charts'
import { May, useAction, useFetched } from './hooks'
import { Answer, Empty, Face, Loading, Marks, Name, Panel, Problem, Tabs } from './parts'
import { ACTIONS, ago, change, count, detail, fullness, openedIn, percent } from './words'

const SPANS = [[7, 'آخر 7 أيام'], [30, 'آخر 30 يوم'], [90, 'آخر 90 يوم']]
const TILES = [['active', 'نشطين'], ['accounts', 'حسابات جديدة'], ['visits', 'زيارات للصفحات'], ['messages', 'رسايل'], ['replies', 'ردود'], ['likes', 'لايكات']]
const CHARTS = {
  messages: ['الرسايل والردود', [{ field: 'messages', label: 'رسايل', color: INK[0] }, { field: 'replies', label: 'ردود', color: INK[1] }]],
  people: ['الناس', [{ field: 'active', label: 'نشطين', color: INK[0] }, { field: 'accounts', label: 'حسابات جديدة', color: INK[1] }]],
  visits: ['الزيارات', [{ field: 'visits', label: 'زيارات', color: INK[0] }]],
  social: ['المتابعة واللايكات', [{ field: 'likes', label: 'لايكات', color: INK[0] }, { field: 'follows', label: 'متابعات', color: INK[1] }]],
}

export function Change({ now, before }) {
  const moved = change(now, before)
  if (!moved) return <span className="tmt-change">{now ? 'مفيش قبلها نقارن بيه' : ''}</span>
  return <span className="tmt-change" data-way={moved.way}>{moved.way === 'same' ? 'زي الفترة اللي قبلها' : <><b>{moved.way === 'up' ? 'زاد' : 'قل'} {count(Math.abs(moved.percent))}%</b> عن اللي قبلها</>}</span>
}

// What is waiting for a person, worst first. When nothing is, it says so.
function needs(summary, go) {
  const { reports, held, pics, support, crashes, space, switches, paused } = summary
  const list = []
  if (reports?.minor > 0) list.push(['bad', `${count(reports.minor)} بلاغ فيه خطر على طفل`, 'راجعه دلوقتي', () => go('reports')])
  if (reports?.open > (reports.minor || 0)) list.push(['do', `${count(reports.open - (reports.minor || 0))} بلاغ مستني قرار`, `أقدمهم ${ago(reports.oldest)}`, () => go('reports')])
  if (held?.open > 0) list.push(['do', `${count(held.open)} رسالة مستنية مراجعة`, `أقدمهم ${ago(held.oldest)}`, () => go('held')])
  if (pics?.open > 0) list.push(['do', `${count(pics.open)} صورة مستنية مراجعة`, `أقدمهم ${ago(pics.oldest)}`, () => go('held')])
  if (support?.open > 0) list.push(['do', `${count(support.open)} مستني رد من الدعم`, `أقدمهم ${ago(support.oldest)}`, () => go('support')])
  if (crashes?.open > 0) list.push(['info', `${count(crashes.open)} عطل في التطبيق`, `آخرهم ${ago(crashes.last)}`, () => go('crashes')])
  for (const part of space ? fullness(space) : []) if (part.percent >= 80) list.push(['bad', `${part.name} واصلة ${count(part.percent)}% من المساحة`, 'لو اتملت التطبيق هيقف', () => go('daily')])
  if (switches && !switches.sending) list.push(['do', 'إرسال الرسايل مقفول', 'محدش يقدر يبعت', () => go('controls')])
  if (switches && !switches.signups) list.push(['do', 'التسجيل مقفول', 'مفيش حسابات جديدة', () => go('controls')])
  if (paused > 0) list.push(['info', `${count(paused)} جهاز واقف أوتوماتيك`, 'بيرجعوا لوحدهم في ميعادهم', () => go('bans')])
  return list
}

// Google Play asks for this many testers who stay in the closed test for this many days before the app can go public.
// This counts the ones who really opened the app on Android since the test started; Google's own accounts are left out.
const DAY = 86400
function Testing({ desk, readOnly, onOpen }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.testing(), [desk]))
  const { busy, error, run } = useAction()
  const [back, setBack] = useState('')
  if (!data) return failed ? <Panel title="الاختبار المقفول"><Problem retry={reload}>{failed}</Problem></Panel> : null
  const begin = async at => { if (await run(() => desk.saveSettings({ testStart: at }), 'اتحفظ')) set(await desk.testing()) }
  const backDays = Number(back), fine = back.trim() !== '' && Number.isInteger(backDays) && backDays >= 0 && backDays <= 60
  const fromDay = () => begin(Math.floor(Date.now() / 1000) - backDays * DAY)
  const picker = (
    <form className="tmt-inline" onSubmit={event => { event.preventDefault(); fromDay() }}>
      <label>بدأ من كام يوم<input type="number" inputMode="numeric" min={0} max={60} value={back} disabled={readOnly} onChange={event => setBack(event.target.value)} /></label>
      <button className="tmt-plain" disabled={busy || readOnly || !fine}>احفظ</button>
    </form>
  )
  if (!data.start) {
    return (
      <Panel title="الاختبار المقفول على Google Play">
        <p className="tmt-soft">جوجل محتاجة {count(data.goal)} مختبر يفضلوا في الاختبار {count(data.days)} يوم قبل ما التطبيق ينزل للكل. قولّي الاختبار بدأ إمتى، وأنا أعدّلك اللي دخلوا والأيام.</p>
        <div className="tmt-actions">
          <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={() => begin(Math.floor(Date.now() / 1000))}>بدأ النهارده</button>
          {picker}
        </div>
        <Problem>{error}</Problem>
      </Panel>
    )
  }
  const n = data.testers.length, passed = Math.floor((Date.now() / 1000 - data.start) / DAY), left = Math.max(0, data.days - passed)
  const enough = n >= data.goal
  return (
    <Panel title="الاختبار المقفول على Google Play" more={<span className="tmt-soft">بدأ {ago(data.start)}</span>}>
      <dl className="tmt-tiles tmt-testing">
        <div><dt>مختبرين دخلوا التطبيق</dt><dd>{count(n)} من {count(data.goal)}</dd><dd><meter min={0} max={data.goal} value={Math.min(n, data.goal)} aria-label="المختبرين" /></dd></div>
        <div><dt>{left ? 'فاضل' : 'الأيام'}</dt><dd>{left ? `${count(left)} يوم` : 'خلصت'}</dd><dd><meter min={0} max={data.days} value={Math.min(passed, data.days)} aria-label="الأيام" /></dd></div>
      </dl>
      <p className="tmt-soft">{enough && !left ? 'العدد والأيام كملوا. تقدر تطلب النشر للكل من Play Console.' : enough ? 'العدد كمل. فاضل بس الأيام.' : `محتاج ${count(data.goal - n)} كمان يفتحوا التطبيق.`} اللي بيتعدّوا هنا هم اللي فتحوا التطبيق على أندرويد بعد ما الاختبار بدأ، من غير حسابات جوجل.</p>
      {n > 0 && (
        <ol className="tmt-rank">
          {data.testers.map(user => (
            <li key={user.id}><button type="button" onClick={() => onOpen(user.id)}><Face user={user} /><Name user={user} /><span className="tmt-end">أول مرة {ago(user.first)}</span></button></li>
          ))}
        </ol>
      )}
      <details className="tmt-more"><summary>غيّر يوم البداية</summary>{picker}</details>
      <Problem>{error}</Problem>
    </Panel>
  )
}

export default function Home({ desk, summary, go, readOnly }) {
  const may = useContext(May)
  const [span, setSpan] = useState(30)
  const [chart, setChart] = useState('messages')
  const load = useCallback(() => desk.overview(span), [desk, span])
  const { data, failed, stale, reload } = useFetched(load)
  const recent = useFetched(useCallback(() => Promise.all([may('owner') ? desk.log() : { items: [] }, may('content') ? desk.answers('new') : { items: [] }]).then(([log, answers]) => ({ log: log.items.slice(0, 6), answers: answers.items.slice(0, 3) })), [desk, may]))
  const open = id => go('people', { id })
  const waiting = summary ? needs(summary, go) : null
  const [title, series] = CHARTS[chart]
  return (
    <>
      <div className="tmt-bar">
        <Tabs label="الفترة" tabs={SPANS} value={span} onChange={setSpan} />
        {data && <span className="tmt-soft">اتحسبت {ago(data.at)}</span>}
      </div>
      <Problem retry={reload}>{failed}</Problem>
      {waiting && (
        <Panel title="محتاج منك">
          {waiting.length
            ? <ul className="tmt-needs">{waiting.map(([kind, what, why, act]) => <li key={what}><button type="button" data-kind={kind} onClick={act}><b>{what}</b><span>{why}</span></button></li>)}</ul>
            : <Empty text="مفيش حاجة مستنياك. كل البلاغات متقفلة والتطبيق شغال." />}
        </Panel>
      )}
      {may('numbers') && <Testing desk={desk} readOnly={readOnly} onOpen={open} />}
      {!data && !failed && <Loading />}
      {data && (
        <div className="tmt-fresh" data-stale={stale || undefined}>
          <dl className="tmt-tiles">
            {TILES.map(([field, label]) => {
              // Someone who came every day is one person, so days are never added up for this one.
              const mean = field === 'active' ? (total => Math.round((total / span) * 10) / 10) : null
              return (
                <div key={field}>
                  <dt>{label}{mean && ' في اليوم'}</dt>
                  <dd>{mean ? count(mean(data.total[field])) : count(data.total[field])}</dd>
                  <dd><Change now={data.total[field]} before={data.before[field]} /></dd>
                  <dd><Spark days={data.days} field={field} /></dd>
                </div>
              )
            })}
          </dl>
          <div className="tmt-board">
            <Panel wide title={title} more={<Tabs label="الرسم" tabs={[['messages', 'الرسايل'], ['people', 'الناس'], ['visits', 'الزيارات'], ['social', 'اللايكات']]} value={chart} onChange={setChart} />}>
              {series.length > 1 && <Legend series={series} />}
              <Lines key={chart} title={title} days={data.days} series={series} height={260} />
            </Panel>
            <Panel title="الرسايل بيحصل فيها إيه">
              <Ring title="حالة الرسايل" unit="رسالة" empty="مفيش رسايل في الفترة دي." parts={[{ label: 'اترد عليها علني', n: data.answered.public }, { label: 'اترد عليها خاص', n: data.answered.private }, { label: 'من غير رد', n: data.answered.waiting }]} />
            </Panel>
            <Panel title="اللينك بيتفتح منين">
              <Ring title="مصدر الرسايل" unit="رسالة" empty="لسه مفيش رسايل اتعدّت. العد بدأ مع النسخة دي." parts={openedIn(data.devices)} />
            </Panel>
            <Panel title="الناس بترجع؟">
              <dl className="tmt-pairs">
                <div><dt>النهارده</dt><dd>{count(data.people.day)}</dd></div>
                <div><dt>آخر 7 أيام</dt><dd>{count(data.people.week)}</dd></div>
                <div><dt>آخر 30 يوم</dt><dd>{count(data.people.month)}</dd></div>
                <div><dt>سجّلوا من أسبوع ورجعوا</dt><dd>{percent(data.returning.stayed, data.returning.joined)}</dd></div>
                <div><dt>رسايل اترد عليها</dt><dd>{percent(data.answered.public + data.answered.private, data.answered.total)}</dd></div>
              </dl>
              {data.tests && (data.tests.out > 0 || data.tests.maybe > 0) && <p className="tmt-soft">مش محسوب في الأرقام: {count(data.tests.out)} حساب اختبار جوجل.{data.tests.maybe > 0 ? ` و${count(data.tests.maybe)} إيميلهم شكله زيهم بس محسوبين لحد ما تقرر، تلاقيهم في الناس تحت "ممكن اختبار".` : ''}</p>}
            </Panel>
            {may('owner') && <Panel title="آخر اللي اتعمل من هنا" more={<button type="button" className="tmt-plain" onClick={() => go('log')}>السجل</button>}>
              <Problem retry={recent.reload}>{recent.failed}</Problem>
              {recent.data && (recent.data.log.length ? <ul className="tmt-brief">{recent.data.log.map(row => <li key={row.id}><b>{ACTIONS[row.action] || row.action}</b>{row.handle && <bdi dir="ltr">/{row.handle}</bdi>}{row.detail && <span>{detail(row.detail)}</span>}<time>{ago(row.at)}</time></li>)}</ul> : <Empty text="لسه مفيش حاجة اتعملت." />)}
            </Panel>}
            <Panel title="أكتر صفحات وصلها رسايل">
              {data.pages.length ? <ol className="tmt-rank">{data.pages.map(user => <li key={user.id}><button type="button" onClick={() => open(user.id)}><Face user={user} /><Name user={user} /><span className="tmt-end"><b>{count(user.messages)}</b> رسالة<br />{count(user.visits)} زيارة</span></button></li>)}</ol> : <Empty text="مفيش رسايل في الفترة دي." />}
            </Panel>
            <Panel title="آخر ناس سجّلت" more={<button type="button" className="tmt-plain" onClick={() => go('people')}>كل الناس</button>}>
              {data.joined.length ? <ol className="tmt-rank">{data.joined.map(user => <li key={user.id}><button type="button" onClick={() => open(user.id)}><Face user={user} /><Name user={user} /><Marks user={user} /><span className="tmt-end">{ago(user.created)}</span></button></li>)}</ol> : <Empty text="لسه مفيش حسابات." />}
            </Panel>
            {may('content') && <Panel title="آخر ردود اتنشرت" more={<button type="button" className="tmt-plain" onClick={() => go('answers')}>كل المنشور</button>}>
              {recent.data && (recent.data.answers.length ? <ul >{recent.data.answers.map(item => <Answer key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={open} onGone={recent.reload} />)}</ul> : <Empty text="محدش نشر رد لسه." />)}
            </Panel>}
          </div>
        </div>
      )}
    </>
  )
}

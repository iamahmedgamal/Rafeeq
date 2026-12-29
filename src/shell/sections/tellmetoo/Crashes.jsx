import { useCallback, useState } from 'react'
import { INK, Legend, Lines } from './charts'
import { useAction, useFetched } from './hooks'
import { Empty, Loading, Panel, Problem, Tabs } from './parts'
import { ago, count, versionName } from './words'

const SERIES = [{ field: 'android', label: 'أندرويد', color: INK[0] }, { field: 'web', label: 'الموقع', color: INK[1] }]

function Crash({ item, names, desk, readOnly, onMoved }) {
  const { busy, error, run } = useAction()
  const flip = async () => { if (await run(() => desk.markCrash(item.id, item.fixed === null), item.fixed === null ? 'اتعلّم إنه اتصلح' : 'رجع لللي لسه')) onMoved() }
  const web = item.app === 'web'
  return (
    <li className="tmt-crash">
      <p><b dir="ltr">{item.title}</b>{item.back && <i className="tmt-mark" data-kind="stopped">رجع بعد التصليح</i>}</p>
      <footer>
        <span>{web ? 'الموقع' : 'أندرويد'}</span>
        <span>حصل {count(item.hits)} مرة</span>
        <span>آخر مرة {ago(item.last)}</span>
        {!web && <span>{item.since === item.version ? `في نسخة ${versionName(item.version, names)}` : `من نسخة ${versionName(item.since, names)} لـ${versionName(item.version, names)}`}</span>}
        {(item.device || item.os) && <bdi>{[item.device, item.os].filter(Boolean).join('، ')}</bdi>}
        <button type="button" className="tmt-plain" disabled={busy || readOnly} onClick={flip}>{item.fixed === null ? 'اتصلح' : 'رجّعه'}</button>
      </footer>
      <details><summary>مكانه في الكود</summary><pre dir="ltr">{item.stack}</pre></details>
      <Problem>{error}</Problem>
    </li>
  )
}

export default function Crashes({ desk, readOnly, onChanged }) {
  const [state, setState] = useState('open')
  const { data, failed, reload } = useFetched(useCallback(() => Promise.all([desk.crashes(state), desk.versions()]).then(([page, { items }]) => ({ ...page, names: items })), [desk, state]))
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  const moved = () => { reload(); onChanged() }
  return (
    <>
      <p className="tmt-soft">التقرير فيه مكان العطل ونوع الجهاز بس، من غير اسم اليوزر أو كلامه. لو علّمت إنه اتصلح، هيرجع هنا لوحده لو حصل في نسخة أحدث.</p>
      <Panel title="آخر 30 يوم"><Legend series={SERIES} /><Lines title="الأعطال في اليوم" days={data.days} series={SERIES} height={190} /></Panel>
      <Tabs label="الحالة" tabs={[['open', 'لسه'], ['fixed', 'اتصلح']]} value={state} onChange={setState} />
      <Problem retry={reload}>{failed}</Problem>
      {data.items.length
        ? <ul className="tmt-panel tmt-crashes">{data.items.map(item => <Crash key={item.id} item={item} names={data.names} desk={desk} readOnly={readOnly} onMoved={moved} />)}</ul>
        : <Empty text={state === 'open' ? 'مفيش أعطال وصلتنا.' : 'لسه ما علّمتش على عطل إنه اتصلح.'} />}
    </>
  )
}

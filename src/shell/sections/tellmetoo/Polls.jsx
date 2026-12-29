import { useCallback } from 'react'
import { useAction, usePaged } from './hooks'
import { Confirm, Face, Marks, Name, Paged, Picture, Problem } from './parts'
import { ago, count, percent } from './words'

function Poll({ item, desk, readOnly, onOpen, onChanged }) {
  const { busy, error, run } = useAction()
  const off = busy || readOnly
  return (
    <li className="tmt-panel">
      {onOpen && <button type="button" className="tmt-by-line" onClick={() => onOpen(item.by.id)}><Face user={item.by} /><Name user={item.by} /><Marks user={item.by} /></button>}
      <p className="tmt-replied" dir="auto">{item.title}</p>
      <ul className="tmt-votes">
        {item.options.map((option, i) => (
          <li key={i}>
            {option.pic ? <><Picture className="" src={option.pic} alt={`الاختيار ${count(i + 1)}`} /><span>صورة {count(i + 1)}</span></> : <span dir="auto">{option.text}</span>}
            <b>{percent(option.n, item.total)}</b><small>{count(option.n)}</small>
            <i style={{ width: `${item.total ? (option.n / item.total) * 100 : 0}%` }} />
          </li>
        ))}
      </ul>
      <div className="tmt-foot">
        <span>صوّت {count(item.total)}</span><span>{ago(item.at)}</span>
        {item.closed ? <b>اتقفل {ago(item.closed)}</b> : <Confirm plain label="اقفل التصويت" warn="النتيجة هتفضل ظاهرة، ومحدش هيقدر يصوّت تاني." disabled={off} onYes={async () => { if (await run(() => desk.closePoll(item.id), 'التصويت اتقفل')) onChanged() }} />}
        <Confirm plain danger label="امسحه" warn="الاستطلاع وأصواته هيتمسحوا ومش هيرجعوا." disabled={off} onYes={async () => { if (await run(() => desk.dropPoll(item.id), 'الاستطلاع اتمسح')) onChanged() }} />
      </div>
      <Problem>{error}</Problem>
    </li>
  )
}

export default function Polls({ desk, readOnly, uid, onOpen }) {
  const list = usePaged(useCallback(cursor => desk.polls(uid, cursor), [desk, uid]))
  return (
    <Paged list={list} empty={uid ? 'مش عامل استطلاعات.' : 'لسه محدش عمل استطلاع.'}>
      <ul className="tmt-polls">{list.items?.map(item => <Poll key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onChanged={list.reload} />)}</ul>
    </Paged>
  )
}

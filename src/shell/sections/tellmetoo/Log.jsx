import { useCallback, useEffect, useState } from 'react'
import { usePaged } from './hooks'
import { Paged, Who } from './parts'
import { ACTIONS, detail, when } from './words'

const by = (row, me) => (row.staff === 'auto' ? 'أوتوماتيك' : row.staff === me ? 'إنت' : row.staff.startsWith('@') ? <bdi dir="ltr">/{row.staff.slice(1)}</bdi> : row.name || 'مشرف تاني')
export function LogRows({ desk, rows, onUser }) {
  const [me, setMe] = useState('')
  useEffect(() => { desk.myId().then(setMe) }, [desk])
  return (
    <ul className="tmt-log">
      {rows?.map(row => (
        <li key={row.id}>
          <time dateTime={new Date(row.at * 1000).toISOString()}>{when(row.at)}</time>
          <b>{ACTIONS[row.action] || row.action}</b>
          {onUser && row.handle && (row.action === 'user_delete' ? <bdi dir="ltr">/{row.handle}</bdi> : <Who handle={row.handle} onUser={onUser} />)}
          {row.detail && <span className="tmt-detail">{detail(row.detail)}</span>}
          <span className="tmt-detail tmt-by">{by(row, me)}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Log({ desk, start, onUser }) {
  const [staff, setStaff] = useState(start)
  const [action, setAction] = useState('')
  const [who, setWho] = useState([])
  useEffect(() => {
    let live = true
    // Without the names the log still works, only unfiltered by person.
    Promise.all([desk.myId(), desk.team()]).then(([me, team]) => { if (live) setWho([[me, 'إنت'], ...team.items.filter(item => item.id).map(item => [item.id, item.name]), ['auto', 'أوتوماتيك']]) }, () => {})
    return () => { live = false }
  }, [desk])
  const list = usePaged(useCallback(cursor => desk.log(cursor, '', { staff, action }), [desk, staff, action]))
  return (
    <>
      <div className="tmt-bar tmt-filters">
        <label>مين <select value={staff} onChange={event => setStaff(event.target.value)}><option value="">أي حد</option>{who.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>عمل إيه <select value={action} onChange={event => setAction(event.target.value)}><option value="">أي حاجة</option>{Object.entries(ACTIONS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      </div>
      <Paged list={list} empty={staff || action ? 'مفيش حاجة بالاختيار ده.' : 'لسه مفيش حاجة اتعملت من هنا.'}><div className="tmt-panel"><LogRows desk={desk} rows={list.items} onUser={onUser} /></div></Paged>
      <p className="tmt-quiet">كل حاجة اتعملت من الداشبورد بتتسجّل هنا وبتفضل سنة.</p>
    </>
  )
}

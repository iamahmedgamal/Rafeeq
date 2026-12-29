import { useCallback, useEffect, useState } from 'react'
import { usePaged } from './hooks'
import { Paged, Who } from './parts'
import { ACTIONS, detail, when } from './words'

export default function Log({ desk, onUser }) {
  const [me, setMe] = useState('')
  useEffect(() => { desk.myId().then(setMe) }, [desk])
  const load = useCallback(cursor => desk.log(cursor), [desk])
  const list = usePaged(load)
  return (
    <Paged list={list} empty="لسه مفيش حاجة اتعملت من هنا.">
      <ul className="tmt-log">
        {list.items?.map(row => (
          <li key={row.id}>
            <time dateTime={new Date(row.at * 1000).toISOString()}>{when(row.at)}</time>
            <b>{ACTIONS[row.action] || row.action}</b>
            {row.handle && (row.action === 'user_delete' ? <bdi dir="ltr">/{row.handle}</bdi> : <Who handle={row.handle} onUser={onUser} />)}
            {row.detail && <span className="tmt-detail">{detail(row.detail)}</span>}
            <span className="tmt-detail tmt-by">{row.staff === 'auto' ? 'أوتوماتيك' : row.staff === me ? 'إنت' : 'مشرف تاني'}</span>
          </li>
        ))}
      </ul>
    </Paged>
  )
}

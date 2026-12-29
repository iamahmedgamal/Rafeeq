import { useCallback } from 'react'
import { usePaged } from './hooks'
import { Paged } from './parts'
import { ACTIONS, detail, when } from './words'

export default function Log({ desk }) {
  const load = useCallback(cursor => desk.log(cursor), [desk])
  const list = usePaged(load)
  return (
    <Paged list={list} empty="لسه مفيش حاجة اتعملت من هنا.">
      <ul className="tmt-log">
        {list.items?.map(row => (
          <li key={row.id}>
            <time dateTime={new Date(row.at * 1000).toISOString()}>{when(row.at)}</time>
            <b>{ACTIONS[row.action] || row.action}</b>
            {row.handle && <bdi dir="ltr">/{row.handle}</bdi>}
            {row.detail && <span className="tmt-detail">{detail(row.detail)}</span>}
          </li>
        ))}
      </ul>
    </Paged>
  )
}

import { useCallback, useState } from 'react'
import { usePaged } from './hooks'
import { Answer, Paged, Tabs } from './parts'

// Everything anyone can read in the app, in one place, so a bad answer is found before someone reports it.
export default function Answers({ desk, readOnly, onOpen }) {
  const [sort, setSort] = useState('new')
  const [pics, setPics] = useState(false)
  const list = usePaged(useCallback(cursor => desk.answers(sort, pics, cursor), [desk, sort, pics]))
  return (
    <>
      <div className="tmt-bar">
        <Tabs label="الترتيب" tabs={[['new', 'الأحدث'], ['top', 'الأكتر لايكات في 30 يوم']]} value={sort} onChange={setSort} />
        <label className="tmt-check"><input type="checkbox" checked={pics} onChange={event => setPics(event.target.checked)} /> اللي فيها صور بس</label>
      </div>
      <Paged list={list} empty="مفيش ردود منشورة هنا.">
        <ul className="tmt-wall tmt-panel">{list.items?.map(item => <Answer key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onGone={() => list.remove(item.id)} />)}</ul>
      </Paged>
    </>
  )
}

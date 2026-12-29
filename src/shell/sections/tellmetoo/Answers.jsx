import { useCallback, useState } from 'react'
import { usePaged } from './hooks'
import { Answer, Paged, Tabs } from './parts'
import Polls from './Polls'

export default function Published(props) {
  const [what, setWhat] = useState('answers')
  return (
    <>
      <Tabs label="نوع المنشور" tabs={[['answers', 'ردود'], ['polls', 'استطلاعات']]} value={what} onChange={setWhat} />
      {what === 'polls' ? <Polls {...props} /> : <Answers {...props} />}
    </>
  )
}

// Everything anyone can read in the app, in one place, so a bad answer is found before someone reports it.
function Answers({ desk, readOnly, onOpen }) {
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

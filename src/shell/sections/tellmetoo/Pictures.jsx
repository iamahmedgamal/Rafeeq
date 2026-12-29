import { useCallback } from 'react'
import { useAction, usePaged } from './hooks'
import { Face, Name, Paged, Problem } from './parts'
import { ago } from './words'

const WHERE = { avatar: 'صورة البروفايل', reply: 'صورة في رد منشور', poll: 'صورة في استطلاع' }
const WHY = { sexual: 'ممكن يكون فيها عُري', violent: 'ممكن يكون فيها عنف', hate: 'ممكن يكون فيها رمز كراهية' }

function Shot({ item, desk, readOnly, onOpen, onDone }) {
  const { busy, error, run } = useAction()
  const decide = (decision, done) => async () => { if (await run(() => desk.decidePicture(item.id, decision), done)) onDone() }
  return (
    <li className="tmt-panel">
      <button type="button" className="tmt-by-line" onClick={() => onOpen(item.by.id)}><Face user={item.by} /><Name user={item.by} /></button>
      <details className="tmt-hidden"><summary>{WHY[item.reason] || 'محتاجة مراجعة'}. دوس عشان تشوفها</summary><img src={item.src} alt="الصورة المستنية مراجعة" /></details>
      <p className="tmt-soft">{WHERE[item.kind]}، {ago(item.at)}</p>
      <div className="tmt-actions">
        <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={decide('keep', 'الصورة رجعت')}>مفيهاش حاجة</button>
        <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={decide('remove', item.kind === 'poll' ? 'الاستطلاع اتمسح' : 'الصورة اتمسحت')}>{item.kind === 'poll' ? 'امسح الاستطلاع' : 'امسحها'}</button>
      </div>
      <Problem>{error}</Problem>
    </li>
  )
}

export default function Pictures({ desk, readOnly, onOpen, onChanged }) {
  const list = usePaged(useCallback(cursor => desk.pictures(cursor), [desk]))
  return (
    <>
      <p className="tmt-soft">كل صورة الناس بتشوفها بيبص عليها برنامج أوتوماتيك. لو شك فيها بتستخبى من التطبيق لحد ما تقرر. البرنامج بيغلط ساعات، فلو شفت صورة وحشة ما مسكهاش، امسحها من صفحة صاحبها.</p>
      <Paged list={list} empty="مفيش صور مستنية مراجعة.">
        <ul className="tmt-shots">{list.items?.map(item => <Shot key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onDone={() => { list.remove(item.id); onChanged() }} />)}</ul>
      </Paged>
    </>
  )
}

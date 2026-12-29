import { useCallback, useState } from 'react'
import { useAction, usePaged } from './hooks'
import { Confirm, Face, Name, Paged, Problem, Tabs } from './parts'
import Pictures from './Pictures'
import { ago, count, within } from './words'

function Message({ item, desk, readOnly, onOpen, onDone }) {
  const { busy, error, run } = useAction()
  const off = busy || readOnly
  const { sent, waiting, reports } = item.sender
  const decide = (decision, done) => async () => { if (await run(() => desk.decideHeld(item.id, decision), done)) onDone(decision) }
  return (
    <li className="tmt-panel">
      <div className="tmt-about">
        <button type="button" className="tmt-by-line" onClick={() => onOpen(item.to.id)}><span>لـ</span><Face user={item.to} /><Name user={item.to} /></button>
        <time dateTime={new Date(item.at * 1000).toISOString()}>{ago(item.at)}</time>
      </div>
      <p className="tmt-text" dir="auto">{item.text}</p>
      <p className="tmt-soft">
        {item.named ? 'بعتها باسمه. ' : ''}الجهاز ده بعت {count(sent)} رسالة وصلت، واتبلّغ عنه {count(reports)} مرة{waiting > 1 ? `، وليه ${count(waiting)} مستنيين هنا` : ''}. لو سيبتها هتروح للمتفلتر {within(item.until)}.
      </p>
      <div className="tmt-actions">
        <button type="button" className="tmt-solid" disabled={off} onClick={decide('inbox', 'الرسالة وصلت')}>وصّلها</button>
        <button type="button" className="tmt-line" disabled={off} onClick={decide('filtered', 'راحت للمتفلتر')}>وديها المتفلتر</button>
        <button type="button" className="tmt-line" disabled={off} onClick={decide('delete', 'الرسالة اتمسحت')}>امسحها</button>
        <Confirm danger quiet label="امنع الجهاز" yes="أيوه، امنعه" warn="مش هيقدر يبعت لأي حد، وكل رسايله اللي مستنية هنا هتتمسح." disabled={off} onYes={decide('ban', 'الجهاز اتمنع')} />
      </div>
      <Problem>{error}</Problem>
    </li>
  )
}

function Messages({ desk, readOnly, onOpen, onChanged }) {
  const list = usePaged(useCallback(cursor => desk.held(cursor), [desk]))
  // Stopping a device takes its other messages with it, so the list is read again.
  const done = id => decision => { if (decision === 'ban') list.reload(); else list.remove(id); onChanged() }
  return (
    <>
      <p className="tmt-soft">الرسايل اللي فيها شتيمة أو كلمة من قايمتك بتقف هنا قبل ما توصل. صاحب الصفحة مش بيعرف عنها حاجة لحد ما تقرر، واللي بعتها كمان مش بيتقاله. من التحكم تقدر تقفل المراجعة وتخليها تروح للمتفلتر على طول.</p>
      <Paged list={list} empty="مفيش رسايل مستنية مراجعة.">
        <ul className="tmt-held">{list.items?.map(item => <Message key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onDone={done(item.id)} />)}</ul>
      </Paged>
    </>
  )
}

export default function Held({ summary, ...shared }) {
  const messages = summary?.held?.open || 0
  const pictures = summary?.pics?.open || 0
  const [what, setWhat] = useState(!messages && pictures ? 'pictures' : 'messages')
  return (
    <>
      {summary?.pics && <Tabs label="النوع" tabs={[['messages', 'رسايل', messages], ['pictures', 'صور', pictures]]} value={what} onChange={setWhat} />}
      {what === 'pictures' ? <Pictures {...shared} /> : <Messages {...shared} />}
    </>
  )
}

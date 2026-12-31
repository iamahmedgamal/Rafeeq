import { useCallback, useEffect, useRef, useState } from 'react'
import { useAction, useFetched, usePaged } from './hooks'
import { Confirm, Face, Loading, Marks, Name, Paged, Problem, Tabs } from './parts'
import { ago, when } from './words'

function Talk({ id, desk, readOnly, onOpen, onChanged }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.talk(id), [desk, id]))
  const [text, setText] = useState('')
  const [mail, setMail] = useState(false)
  const [missed, setMissed] = useState(false)
  const { busy, error, run } = useAction()
  const end = useRef(null)
  const last = data?.items.at(-1)?.id
  // The newest message is the one to answer, so a long conversation opens at its end.
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight }, [last])
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  const send = async event => {
    event.preventDefault()
    const fresh = await run(() => desk.answerTalk(id, { text: text.trim(), ...(mail && data.canMail ? { email: true } : {}) }), mail && data.canMail ? 'الرد اتبعت في التطبيق وعلى الإيميل' : 'الرد اتبعت')
    setMissed(fresh?.mailed === false)
    if (fresh) { set(fresh); setText(''); onChanged() }
  }
  const close = async () => { const fresh = await run(() => desk.answerTalk(id, { close: true }), 'الكلام اتقفل'); if (fresh) { set(fresh); onChanged() } }
  return (
    <>
      <button type="button" className="tmt-by-line" onClick={() => onOpen(id)}><Face user={data.by} /><Name user={data.by} /><Marks user={data.by} /></button>
      <ol className="tmt-chat" ref={end}>
        {data.items.map(item => (
          <li key={item.id} data-staff={item.staff ? '' : undefined}>
            <p dir="auto">{item.text}</p>
            <small>{when(item.at)}{item.staff && (item.seen ? '، شافه' : '، لسه ما شافهوش')}</small>
          </li>
        ))}
      </ol>
      <form className="tmt-write" onSubmit={send}>
        <label>الرد<textarea dir="auto" rows={3} maxLength={1000} value={text} onChange={event => setText(event.target.value)} /></label>
        <div className="tmt-actions">
          <button className="tmt-solid" disabled={busy || readOnly || !text.trim()}>ابعت الرد</button>
          {data.open && <Confirm label="اقفل الكلام" warn="هيتنقل للمقفول. لو كتب تاني هيرجع لوحده." disabled={busy || readOnly} onYes={close} />}
        </div>
        {data.canMail && <label className="tmt-check"><input type="checkbox" checked={mail} onChange={event => setMail(event.target.checked)} />ابعت الرد على إيميله كمان</label>}
        <p className="tmt-soft">هيوصله إشعار إنك رديت، والكلام نفسه بيقراه جوه التطبيق.</p>
        {missed && <p className="tmt-red">الرد وصل في التطبيق، بس الإيميل ماتبعتش. شوف صفحة الإيميل في التحكم.</p>}
        <Problem>{error}</Problem>
      </form>
    </>
  )
}

const STATES = { waiting: ['مستني رد', 'محدش مستني رد.'], answered: ['رديت عليه', 'مفيش كلام مفتوح رديت عليه.'], closed: ['مقفول', 'مفيش كلام مقفول.'] }
export default function Support({ desk, readOnly, summary, onOpen, onChanged }) {
  const [state, setState] = useState('waiting')
  const [picked, setPicked] = useState(null)
  const list = usePaged(useCallback(cursor => desk.talks(state, cursor), [desk, state]))
  const shown = picked || list.items?.[0]?.id
  return (
    <>
      <Tabs label="الحالة" tabs={Object.entries(STATES).map(([id, [label]]) => [id, label, id === 'waiting' ? summary?.support?.open : 0])} value={state} onChange={value => { setState(value); setPicked(null) }} />
      <Paged list={list} empty={STATES[state][1]}>
        <div className="tmt-desk">
          <ol className="tmt-queue tmt-panel" aria-label="الرسايل">
            {list.items?.map(item => (
              <li key={item.id}>
                <button type="button" aria-current={item.id === shown || undefined} onClick={() => setPicked(item.id)}>
                  <b>{item.by.name}</b><time>{ago(item.at)}</time><span dir="auto">{item.mine ? 'إنت: ' : ''}{item.last}</span>
                </button>
              </li>
            ))}
          </ol>
          {/* An answered conversation leaves this list on the next visit, not from under the person reading it. */}
          {shown && <div className="tmt-panel tmt-case"><Talk key={shown} id={shown} desk={desk} readOnly={readOnly} onOpen={onOpen} onChanged={() => { setPicked(shown); onChanged() }} /></div>}
        </div>
      </Paged>
    </>
  )
}

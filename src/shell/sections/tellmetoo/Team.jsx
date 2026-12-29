import { useCallback, useState } from 'react'
import { useAction, useFetched } from './hooks'
import { Confirm, Empty, Face, Loading, Marks, Name, Panel, Problem } from './parts'
import { PARTS, ago } from './words'

const NEW = { email: '', name: '', can: [] }
function Form({ start, desk, readOnly, onSaved, onClose }) {
  const [form, setForm] = useState(start)
  const { busy, error, run } = useAction()
  const old = start.email !== ''
  const flip = part => setForm({ ...form, can: form.can.includes(part) ? form.can.filter(other => other !== part) : [...form.can, part] })
  const save = async event => {
    event.preventDefault()
    const fresh = await run(() => desk.saveModerator({ email: form.email.trim(), name: form.name.trim(), can: form.can }), old ? 'الصلاحيات اتحفظت' : 'المشرف اتضاف')
    if (fresh) { onSaved(fresh); if (old) onClose(); else setForm(NEW) }
  }
  return (
    <form className="tmt-form" onSubmit={save}>
      <label>الاسم<input maxLength={40} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
      <label>إيميل جوجل بتاعه<input type="email" dir="ltr" autoComplete="off" value={form.email} readOnly={old} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
      <fieldset className="tmt-parts tmt-wide">
        <legend>يقدر يعمل إيه</legend>
        {Object.entries(PARTS).map(([id, [title, about]]) => <label key={id} className="tmt-check"><input type="checkbox" checked={form.can.includes(id)} onChange={() => flip(id)} /><span><b>{title}</b><small>{about}</small></span></label>)}
      </fieldset>
      <div className="tmt-actions tmt-wide">
        <button className="tmt-solid" disabled={busy || readOnly || !form.email.trim() || !form.name.trim() || !form.can.length}>{old ? 'احفظ الصلاحيات' : 'ضيف المشرف'}</button>
        {old && <button type="button" className="tmt-plain" onClick={onClose}>ارجع</button>}
      </div>
      <Problem>{error}</Problem>
    </form>
  )
}

function Row({ person, desk, readOnly, onSaved, onLog }) {
  const [editing, setEditing] = useState(false)
  const { busy, error, run } = useAction()
  if (editing) return <li><Form start={person} desk={desk} readOnly={readOnly} onSaved={onSaved} onClose={() => setEditing(false)} /></li>
  return (
    <li>
      <p><b>{person.name}</b> <bdi dir="ltr">{person.email}</bdi></p>
      <p>{person.can.map(part => PARTS[part]?.[0] || part).join('، ')}</p>
      <footer>
        <span>{person.seen ? `آخر دخول ${ago(person.seen)}` : 'لسه ما دخلش'}</span>
        <button type="button" className="tmt-plain" onClick={() => setEditing(true)}>غيّر الصلاحيات</button>
        {person.id && <button type="button" className="tmt-plain" onClick={() => onLog(person.id)}>عمل إيه</button>}
        <Confirm plain label="شيله" warn="مش هيعرف يفتح الداشبورد من دلوقتي. اللي عمله هيفضل في السجل." disabled={busy || readOnly} onYes={async () => { const fresh = await run(() => desk.dropModerator(person.email), 'المشرف اتشال'); if (fresh) onSaved(fresh) }} />
      </footer>
      <Problem>{error}</Problem>
    </li>
  )
}

// The app's account inside the app, and whoever carries the staff mark there.
function Accounts({ desk, readOnly, onOpen }) {
  const { data, failed, reload } = useFetched(useCallback(() => desk.users('', 'team'), [desk]))
  const [form, setForm] = useState({ handle: 'tellmetoo', name: 'TellMeToo' })
  const { busy, error, run } = useAction()
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  const make = async event => { event.preventDefault(); const made = await run(() => desk.makeOfficial({ handle: form.handle.trim().toLowerCase(), name: form.name.trim() }), 'حساب التطبيق اتعمل'); if (made) reload() }
  return (
    <>
      {data.items.length > 0 && <ol className="tmt-rank">{data.items.map(user => <li key={user.id}><button type="button" onClick={() => onOpen(user.id)}><Face user={user} /><Name user={user} /><Marks user={user} /></button></li>)}</ol>}
      {!data.items.some(user => user.official) && (
        <form className="tmt-form" onSubmit={make}>
          <p className="tmt-wide">التطبيق لسه مالوش حساب رسمي. الحساب ده بيبان للناس بعلامة خاصة بيه، ومحدش بيسجّل دخوله: إنت بتختار مين يتصرف باسمه من حسابه هو.</p>
          <label>الاسم<input maxLength={40} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
          <label>اللينك<input dir="ltr" maxLength={24} spellCheck={false} value={form.handle} onChange={event => setForm({ ...form, handle: event.target.value })} /></label>
          <button className="tmt-solid" disabled={busy || readOnly || !form.handle.trim() || !form.name.trim()}>اعمل الحساب الرسمي</button>
          <Problem>{error}</Problem>
        </form>
      )}
      <p className="tmt-soft tmt-gap">عشان تدّي حد علامة الفريق أو تخليه يتصرف باسم التطبيق: افتح صفحته من الناس، وبعدين تعديل وتحكم.</p>
    </>
  )
}

export default function Team({ desk, readOnly, onLog, onOpen }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.team(), [desk]))
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  return (
    <>
      <p className="tmt-soft">المشرف بيدخل من نفس العنوان ده بحساب جوجل، وبيشوف الصفحات اللي اخترتهاله بس. السجل والمشرفين ومسح الحسابات والتوثيق وPlus ليك إنت بس.</p>
      <div className="tmt-board tmt-halves">
        <div className="tmt-stack">
        <Panel title="المشرفين على الداشبورد">
          {data.items.length ? <ul className="tmt-notes">{data.items.map(person => <Row key={person.email} person={person} desk={desk} readOnly={readOnly} onSaved={set} onLog={onLog} />)}</ul> : <Empty text="لسه مفيش مشرفين غيرك." />}
        </Panel>
        <Panel title="حسابات الفريق في التطبيق"><Accounts desk={desk} readOnly={readOnly} onOpen={onOpen} /></Panel>
        </div>
        <Panel title="مشرف جديد"><Form start={NEW} desk={desk} readOnly={readOnly} onSaved={set} /></Panel>
      </div>
    </>
  )
}

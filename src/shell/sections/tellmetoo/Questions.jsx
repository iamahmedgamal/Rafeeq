import { useCallback, useEffect, useState } from 'react'
import { useAction, usePaged } from './hooks'
import { Confirm, Paged, Panel, Problem, Tabs } from './parts'
import { KINDS, count, pairs, percent } from './words'

const KindPicker = ({ value, onChange, all }) => (
  <select aria-label="النوع" value={value} onChange={event => onChange(event.target.value)}>
    {all && <option value="">كل الأنواع</option>}
    {Object.entries(KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
  </select>
)

// One at a time, or a whole list pasted at once. Each question is kept in both languages, because the app shows it in
// the reader's own.
function Add({ desk, readOnly, onAdded }) {
  const [how, setHow] = useState('one')
  const [kind, setKind] = useState('me')
  const [ar, setAr] = useState('')
  const [en, setEn] = useState('')
  const [text, setText] = useState('')
  const [told, setTold] = useState('')
  const { busy, error, run } = useAction()
  const many = pairs(text)
  const items = how === 'one' ? (ar.trim() && en.trim() ? [{ ar: ar.trim(), en: en.trim() }] : []) : many.items
  const add = async event => {
    event.preventDefault()
    setTold('')
    const done = await run(() => desk.addQuestions(items.map(item => ({ kind, ...item }))))
    if (!done) return
    setAr(''); setEn(''); setText('')
    setTold(`اتضاف ${count(done.added)}.${done.repeated ? ` ${count(done.repeated)} كانوا موجودين قبل كده.` : ''}`)
    if (done.added) onAdded()
  }
  return (
    <Panel title="ضيف أسئلة">
      <form className="tmt-form" onSubmit={add}>
        <div className="tmt-wide"><Tabs label="الطريقة" tabs={[['one', 'سؤال واحد'], ['many', 'قايمة مرة واحدة']]} value={how} onChange={setHow} /></div>
        {how === 'one' ? (
          <>
            <label className="tmt-wide">بالعربي<input dir="rtl" maxLength={140} value={ar} onChange={event => setAr(event.target.value)} /></label>
            <label className="tmt-wide">بالإنجليزي<input dir="ltr" maxLength={140} value={en} onChange={event => setEn(event.target.value)} /></label>
          </>
        ) : (
          <label className="tmt-wide">كل سؤال في سطر: العربي، وبعده | وبعدها الإنجليزي<textarea dir="auto" rows={7} placeholder={'إيه أحلى حاجة حصلتلك السنة دي؟ | What was the best part of your year?'} value={text} onChange={event => setText(event.target.value)} /></label>
        )}
        {how === 'many' && many.wrong.length > 0 && <p className="tmt-wide tmt-red">السطور دي ناقصها لغة أو أطول من 140 حرف: {many.wrong.slice(0, 8).map(count).join('، ')}</p>}
        {how === 'many' && many.items.length > 100 && <p className="tmt-wide tmt-red">100 سؤال في المرة بالكتير.</p>}
        <label>النوع<KindPicker value={kind} onChange={setKind} /></label>
        <button className="tmt-solid" disabled={busy || readOnly || !items.length || items.length > 100 || (how === 'many' && many.wrong.length > 0)}>{items.length > 1 ? `ضيف ${count(items.length)} سؤال` : 'ضيف السؤال'}</button>
        {told && <p className="tmt-wide" role="status">{told}</p>}
        <Problem>{error}</Problem>
      </form>
    </Panel>
  )
}

function Row({ item, desk, readOnly, onGone, onSaved }) {
  const [form, setForm] = useState(null)
  const { busy, error, run } = useAction()
  const off = busy || readOnly
  const save = async (changes, done) => { if (await run(() => desk.editQuestion(item.id, changes), done)) { onSaved({ ...item, ...changes }); setForm(null) } }
  if (form) return (
    <li>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); save({ kind: form.kind, ar: form.ar.trim(), en: form.en.trim() }, 'السؤال اتعدّل') }}>
        <label className="tmt-wide">بالعربي<input dir="rtl" maxLength={140} value={form.ar} onChange={event => setForm({ ...form, ar: event.target.value })} /></label>
        <label className="tmt-wide">بالإنجليزي<input dir="ltr" maxLength={140} value={form.en} onChange={event => setForm({ ...form, en: event.target.value })} /></label>
        <label>النوع<KindPicker value={form.kind} onChange={kind => setForm({ ...form, kind })} /></label>
        <div className="tmt-actions"><button className="tmt-solid" disabled={off || !form.ar.trim() || !form.en.trim()}>احفظ</button><button type="button" className="tmt-plain" onClick={() => setForm(null)}>إلغاء</button></div>
        <Problem>{error}</Problem>
      </form>
    </li>
  )
  return (
    <li data-off={item.live ? undefined : ''}>
      <p><b dir="rtl">{item.ar}</b></p>
      <p dir="ltr" className="tmt-en">{item.en}</p>
      <footer>
        <span>{KINDS[item.kind]}</span>
        <span>{item.given ? `راح لـ ${count(item.given)}، ورد عليه ${percent(item.answered, item.given)}` : 'لسه ما راحش لحد'}</span>
        {item.skipped > 0 && <span>عدّاه {count(item.skipped)}</span>}
        {!item.live && <b>واقف</b>}
        <button type="button" className="tmt-plain" disabled={off} onClick={() => setForm({ ar: item.ar, en: item.en, kind: item.kind })}>عدّل</button>
        <button type="button" className="tmt-plain" disabled={off} onClick={() => save({ live: !item.live }, item.live ? 'السؤال وقف' : 'السؤال رجع')}>{item.live ? 'وقّفه' : 'شغّله'}</button>
        <Confirm plain label="امسحه" warn="هيختفي من عند اللي لسه ما ردش عليه. الردود اللي اتكتبت بتفضل." disabled={off} onYes={async () => { if (await run(() => desk.dropQuestion(item.id), 'السؤال اتمسح')) onGone() }} />
      </footer>
      <Problem>{error}</Problem>
    </li>
  )
}

const STATES = [['', 'الكل'], ['1', 'شغال'], ['0', 'واقف']]
export default function Questions({ desk, readOnly }) {
  const [typed, setTyped] = useState('')
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [live, setLive] = useState('')
  const [counts, setCounts] = useState(null)
  useEffect(() => { const timer = setTimeout(() => setQ(typed.trim()), 250); return () => clearTimeout(timer) }, [typed])
  const list = usePaged(useCallback(async cursor => { const page = await desk.questions(q, kind, live, cursor); setCounts(page.counts); return page }, [desk, q, kind, live]))
  const total = counts?.reduce((sum, row) => sum + row.n, 0)
  const on = counts?.reduce((sum, row) => sum + row.live, 0)
  return (
    <>
      <p className="tmt-soft">كل واحد بيجيله سؤال جديد كل يوم من هنا، ومختلف عن غيره. اللي ما ردش عليه بيفضل مستنيه، ولما يخلّص الأسئلة كلها بتلف عليه من الأول.{counts && ` عندك ${count(total)} سؤال، ${count(on)} منهم شغالين.`}</p>
      <div className="tmt-board tmt-split">
        <Panel wide title="الأسئلة">
          <div className="tmt-bar tmt-gap-end">
            <input className="tmt-search" type="search" dir="auto" aria-label="دوّر في الأسئلة" placeholder="دوّر بكلمة" value={typed} onChange={event => setTyped(event.target.value)} />
            <KindPicker all value={kind} onChange={setKind} />
            <Tabs label="الحالة" tabs={STATES} value={live} onChange={setLive} />
          </div>
          <Paged list={list} empty="مفيش أسئلة كده."><ul className="tmt-notes">{list.items?.map(item => <Row key={item.id} item={item} desk={desk} readOnly={readOnly} onGone={() => list.remove(item.id)} onSaved={list.change} />)}</ul></Paged>
        </Panel>
        <div className="tmt-stack">
          <Add desk={desk} readOnly={readOnly} onAdded={list.reload} />
          {counts && <Panel title="حسب النوع"><dl className="tmt-facts">{counts.map(row => <div key={row.kind}><dt>{KINDS[row.kind]}</dt><dd>{count(row.live)}{row.live < row.n && ` من ${count(row.n)}`}</dd></div>)}</dl></Panel>}
        </div>
      </div>
    </>
  )
}

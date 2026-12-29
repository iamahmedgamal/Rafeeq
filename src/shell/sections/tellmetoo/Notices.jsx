import { useCallback, useEffect, useState } from 'react'
import { useAction, usePaged } from './hooks'
import { Confirm, Empty, Face, Marks, Name, Paged, Panel, Problem, Tabs } from './parts'
import { ago, count, noticeLink, percent } from './words'

const PLACES = [['', 'صفحة الإشعارات'], ['/explore', 'Explore'], ['/settings', 'الإعدادات'], ['page', 'صفحة حد'], ['answer', 'رد منشور']]
const ASKS = { page: ['لينك الصفحة', 'mona.s'], answer: ['لينك الرد', 'tellmetoo.pages.dev/a/120'] }

// Whoever is picked stays on screen as a person, not as typed text, so a notification cannot go to the wrong page.
function Pick({ desk, start, user, onPick }) {
  const [typed, setTyped] = useState(start)
  const [found, setFound] = useState(null)
  const { error, run } = useAction()
  useEffect(() => {
    const q = typed.trim().replace(/^[/@]/, '')
    if (user || !q) { setFound(null); return undefined }
    let live = true
    const timer = setTimeout(async () => {
      const page = await run(() => desk.users(q, 'active'))
      if (!live || !page) return
      const exact = q === start && page.items.find(item => item.handle === q)
      if (exact) onPick(exact)
      else setFound(page.items.slice(0, 6))
    }, 250)
    return () => { live = false; clearTimeout(timer) }
  }, [typed, user, start, desk, run, onPick])
  if (user) return <div className="tmt-picked tmt-wide"><Face user={user} /><Name user={user} /><Marks user={user} /><button type="button" className="tmt-plain" onClick={() => { setTyped(''); onPick(null) }}>غيّره</button></div>
  return (
    <div className="tmt-wide">
      <label>لمين؟<input type="search" dir="auto" placeholder="اسم أو لينك أو إيميل" value={typed} onChange={event => setTyped(event.target.value)} /></label>
      {found && (found.length
        ? <ol className="tmt-rank">{found.map(item => <li key={item.id}><button type="button" onClick={() => onPick(item)}><Face user={item} /><Name user={item} /><Marks user={item} /></button></li>)}</ol>
        : <Empty text="مفيش حساب شغال كده." />)}
      <Problem>{error}</Problem>
    </div>
  )
}

const BLANK = { title: '', text: '', place: '', where: '' }
function Compose({ desk, readOnly, start, onSent }) {
  const [to, setTo] = useState(start ? 'one' : 'all')
  const [user, setUser] = useState(null)
  const [form, setForm] = useState(BLANK)
  const { busy, error, run } = useAction()
  const set = key => event => setForm(old => ({ ...old, [key]: event.target.value }))
  const title = form.title.trim()
  const text = form.text.trim()
  const link = noticeLink(form.place, form.where)
  const ready = title && text && link !== undefined && (to === 'all' || user)
  const send = async () => {
    const sent = await run(() => desk.notify({ uid: to === 'all' ? null : user.id, title, text, link }), 'الإشعار اتبعت')
    if (sent) { setForm(BLANK); onSent() }
  }
  return (
    <Panel wide title="إشعار جديد">
      <form className="tmt-form" onSubmit={event => event.preventDefault()}>
        <div className="tmt-wide"><Tabs label="لمين" tabs={[['all', 'كل الناس'], ['one', 'حد معيّن']]} value={to} onChange={setTo} /></div>
        {to === 'one' && <Pick desk={desk} start={start} user={user} onPick={setUser} />}
        <label className="tmt-wide">العنوان<input dir="auto" maxLength={50} value={form.title} onChange={set('title')} /></label>
        <label className="tmt-wide">الكلام<textarea dir="auto" rows={3} maxLength={200} value={form.text} onChange={set('text')} /></label>
        <label>لما يدوس عليه يفتح<select value={form.place} onChange={event => setForm(old => ({ ...old, place: event.target.value, where: '' }))}>{PLACES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        {ASKS[form.place] && <label>{ASKS[form.place][0]}<input dir="ltr" spellCheck={false} placeholder={ASKS[form.place][1]} value={form.where} onChange={set('where')} /></label>}
        {form.where.trim() && link === undefined && <p className="tmt-wide tmt-red">اللينك ده مش بتاع {form.place === 'page' ? 'صفحة' : 'رد'} على TellMeToo.</p>}
        <div className="tmt-actions tmt-wide">
          <Confirm key={`${to}${user?.id}${title}${text}${link}`} danger label={to === 'all' ? 'ابعت لكل الناس' : 'ابعت الإشعار'} yes="أيوه، ابعت" warn={to === 'all' ? 'هيوصل لكل الحسابات الشغالة. اقرا المعاينة مرة أخيرة قبل ما تبعت.' : `هيوصل لـ ${user?.name} بس.`} disabled={busy || readOnly || !ready} onYes={send} />
        </div>
        <Problem>{error}</Problem>
      </form>
      <Preview title={title} text={text} />
    </Panel>
  )
}

// Close to how a phone draws it: a long text is cut there, so it is judged here first.
const Preview = ({ title, text }) => (
  <div className="tmt-phone" aria-hidden="true">
    <svg viewBox="0 0 100 100"><path d="M14 12H86V88H42L14 60Z" /><path d="M14 60H42V88Z" fill="#fff" /></svg>
    <div><small>TellMeToo · دلوقتي</small><b dir="auto">{title || 'العنوان'}</b><p dir="auto">{text || 'الكلام اللي هتكتبه هيظهر كده على الموبايل'}</p></div>
  </div>
)

function Sent({ item, desk, readOnly, onOpen, onGone }) {
  const { busy, error, run } = useAction()
  const take = async () => { if (await run(() => desk.unsend(item.id), 'الإشعار اتسحب')) onGone() }
  return (
    <li data-gone={item.gone ? '' : undefined}>
      <p><b dir="auto">{item.title}</b></p>
      <p dir="auto">{item.text}</p>
      <footer>
        {item.to ? <button type="button" className="tmt-plain" onClick={() => onOpen(item.to.id)}>لـ {item.to.name}</button> : <span>لكل الناس ({count(item.reach)})</span>}
        <span>{ago(item.at)}</span>
        {item.to
          ? <span>{item.opened ? 'فتحه' : item.seen ? 'شافه' : 'لسه ما شافهوش'}</span>
          : <><span>شافه {count(item.seen)} ({percent(item.seen, item.reach)})</span><span>فتحه {count(item.opened)}</span></>}
        {item.link && <bdi dir="ltr">{item.link}</bdi>}
        {item.gone ? <b>اتسحب {ago(item.gone)}</b> : <Confirm plain label="اسحبه" warn="هيختفي من التطبيق عند الكل. اللي وصله على الموبايل خلاص مش هيرجع." disabled={busy || readOnly} onYes={take} />}
      </footer>
      <Problem>{error}</Problem>
    </li>
  )
}

export default function Notices({ desk, readOnly, start = '', onOpen }) {
  const list = usePaged(useCallback(cursor => desk.notices(cursor), [desk]))
  return (
    <>
      <p className="tmt-soft">بيظهر في صفحة الإشعارات جوه التطبيق والموقع على طول، وعلى موبايلات أندرويد في خلال ربع ساعة تقريبًا، للي مشغّل الإشعارات.</p>
      <div className="tmt-board tmt-notices">
        <Compose desk={desk} readOnly={readOnly} start={start} onSent={list.reload} />
        <Panel title="اللي اتبعت"><Paged list={list} empty="لسه ما بعتش إشعارات."><ul className="tmt-notes">{list.items?.map(item => <Sent key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onGone={list.reload} />)}</ul></Paged></Panel>
      </div>
    </>
  )
}

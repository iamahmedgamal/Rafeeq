import { useCallback, useContext, useEffect, useState } from 'react'
import { May, useAction, useFetched, usePaged } from './hooks'
import { Confirm, Empty, Face, Logo, Marks, Name, Paged, Panel, Problem, Tabs } from './parts'
import { CROWDS, ago, cairoClock, cairoTime, count, noticeLink, percent, when } from './words'

const PLACES = [['', 'صفحة الإشعارات'], ['/explore', 'Explore'], ['/settings', 'الإعدادات'], ['page', 'صفحة حد'], ['answer', 'رد منشور']]
const ASKS = { page: ['لينك الصفحة', 'mona.s'], answer: ['لينك الرد', 'tellmetoo.pages.dev/a/120'] }

// A saved path, back as the choice that made it.
export const placeOf = link => (!link ? { place: '', where: '' } : PLACES.some(([id]) => id === link) ? { place: link, where: '' } : link.startsWith('/a/') ? { place: 'answer', where: link } : { place: 'page', where: link })
// `link` is what the choice comes to: undefined while what was typed is not a place in the app.
export const NoticePlace = ({ value: { place, where }, onChange, link, none }) => (
  <>
    <label>لما يدوس عليه يفتح<select value={place} onChange={event => onChange({ place: event.target.value, where: '' })}>{PLACES.map(([id, label]) => <option key={id} value={id}>{(!id && none) || label}</option>)}</select></label>
    {ASKS[place] && <label>{ASKS[place][0]}<input dir="ltr" spellCheck={false} placeholder={ASKS[place][1]} value={where} onChange={event => onChange({ place, where: event.target.value })} /></label>}
    {where.trim() && link === undefined && <p className="tmt-wide tmt-red">اللينك ده مش بتاع {place === 'page' ? 'صفحة' : 'رد'} على TellMeToo.</p>}
  </>
)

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
  const [group, setGroup] = useState('away7')
  const crowd = useFetched(useCallback(() => desk.groups(), [desk])).data
  const may = useContext(May)
  const [form, setForm] = useState(BLANK)
  const [later, setLater] = useState(false)
  const [typed, setTyped] = useState(() => cairoClock(Math.ceil(Date.now() / 36e5) * 3600 + 3600))
  const { busy, error, run } = useAction()
  const set = key => event => setForm(old => ({ ...old, [key]: event.target.value }))
  const title = form.title.trim()
  const text = form.text.trim()
  const link = noticeLink(form.place, form.where)
  const at = later ? cairoTime(typed) : null
  const early = later && !(at > Date.now() / 1000)
  const ready = !early && title && text && link !== undefined && (to === 'one' ? user : to === 'all' || crowd?.groups[group] > 0)
  const send = async () => {
    const sent = await run(() => desk.notify({ uid: to === 'one' ? user.id : null, ...(to === 'group' ? { group } : {}), title, text, link, ...(later ? { at } : {}) }), later ? 'الإشعار اتجدول' : 'الإشعار اتبعت')
    if (sent) { setForm(BLANK); onSent() }
  }
  return (
    <Panel wide title="إشعار جديد">
      <form className="tmt-form" onSubmit={event => event.preventDefault()}>
        <div className="tmt-wide"><Tabs label="لمين" tabs={[['all', 'كل الناس'], ...(crowd ? [['group', 'مجموعة']] : []), ...(may('people') ? [['one', 'حد معيّن']] : [])]} value={to} onChange={setTo} /></div>
        {to === 'group' && crowd && <label className="tmt-wide">المجموعة<select value={group} onChange={event => setGroup(event.target.value)}>{Object.entries(CROWDS).filter(([id]) => id in crowd.groups).map(([id, label]) => <option key={id} value={id}>{label} ({count(crowd.groups[id])})</option>)}</select></label>}
        {to === 'one' && <Pick desk={desk} start={start} user={user} onPick={setUser} />}
        <label className="tmt-wide">العنوان<input dir="auto" maxLength={50} value={form.title} onChange={set('title')} /></label>
        <label className="tmt-wide">الكلام<textarea dir="auto" rows={3} maxLength={200} value={form.text} onChange={set('text')} /></label>
        <NoticePlace value={form} onChange={spot => setForm(old => ({ ...old, ...spot }))} link={link} />
        <div className="tmt-wide"><Tabs label="إمتى" tabs={[[false, 'دلوقتي'], [true, 'في ميعاد']]} value={later} onChange={setLater} /></div>
        {later && <label>الميعاد، بتوقيت القاهرة<input type="datetime-local" dir="ltr" min={cairoClock(Date.now() / 1000)} max={cairoClock(Date.now() / 1000 + 60 * 86400)} value={typed} onChange={event => setTyped(event.target.value)} /></label>}
        {early && <p className="tmt-wide tmt-red">الميعاد ده عدّى.</p>}
        <div className="tmt-actions tmt-wide">
          <Confirm key={`${to}${group}${user?.id}${title}${text}${link}${at}`} danger label={later ? 'جدوله' : to === 'all' ? 'ابعت لكل الناس' : 'ابعت الإشعار'} yes={later ? 'أيوه، جدوله' : 'أيوه، ابعت'} warn={`${later ? `يوم ${when(at)} ` : ''}هيوصل ${to === 'all' ? 'لكل الحسابات الشغالة. اقرا المعاينة مرة أخيرة.' : to === 'group' ? `لـ${count(crowd?.groups[group])} حساب: ${CROWDS[group]}.${later ? ' اللي هيبقوا في المجموعة وقتها هما اللي هيوصلهم.' : ''}` : `لـ ${user?.name} بس.`}`} disabled={busy || readOnly || !ready} onYes={send} />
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
    <Logo />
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
        {item.to ? <button type="button" className="tmt-plain" onClick={() => onOpen(item.to.id)}>لـ {item.to.name}</button> : <span>{item.group ? CROWDS[item.group] || item.group : 'لكل الناس'} ({count(item.reach)})</span>}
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

function Planned({ item, desk, readOnly, onOpen, onGone }) {
  const { busy, error, run } = useAction()
  return (
    <li>
      <p><b dir="auto">{item.title}</b></p>
      <p dir="auto">{item.text}</p>
      <footer>
        <b>{when(item.at)}</b>
        {item.to ? <button type="button" className="tmt-plain" onClick={() => onOpen(item.to.id)}>لـ {item.to.name}</button> : <span>{item.group ? CROWDS[item.group] || item.group : 'لكل الناس'}</span>}
        {item.link && <bdi dir="ltr">{item.link}</bdi>}
        <Confirm plain label="الغيه" warn="مش هيتبعت لحد." disabled={busy || readOnly} onYes={async () => { if (await run(() => desk.unplan(item.id), 'الإشعار اتلغى')) onGone() }} />
      </footer>
      <Problem>{error}</Problem>
    </li>
  )
}

export default function Notices({ desk, readOnly, start = '', onOpen }) {
  const [planned, setPlanned] = useState([])
  const list = usePaged(useCallback(async cursor => { const page = await desk.notices(cursor); if (page.planned) setPlanned(page.planned); return page }, [desk]))
  return (
    <>
      <p className="tmt-soft">بيظهر في صفحة الإشعارات جوه التطبيق والموقع على طول، وعلى موبايلات أندرويد في خلال ربع ساعة تقريبًا، للي مشغّل الإشعارات.</p>
      <div className="tmt-board tmt-notices">
        <Compose desk={desk} readOnly={readOnly} start={start} onSent={list.reload} />
        <div className="tmt-stack">
        {planned.length > 0 && <Panel title="مستني ميعاده"><ul className="tmt-notes">{planned.map(item => <Planned key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onGone={list.reload} />)}</ul></Panel>}
        <Panel title="اللي اتبعت"><Paged list={list} empty="لسه ما بعتش إشعارات."><ul className="tmt-notes">{list.items?.map(item => <Sent key={item.id} item={item} desk={desk} readOnly={readOnly} onOpen={onOpen} onGone={list.reload} />)}</ul></Paged></Panel>
        </div>
      </div>
    </>
  )
}

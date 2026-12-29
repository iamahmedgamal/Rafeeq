import { useCallback, useEffect, useState } from 'react'
import { explain } from './api'
import { usePaged, useAction } from './hooks'
import { Confirm, Loading, Paged, Picture, Problem } from './parts'
import { Report } from './Reports'
import { PLUS_DAYS, ago, count, plusEnd, when } from './words'

const STATES = [['', 'الكل'], ['active', 'شغالين'], ['suspended', 'موقوفين'], ['verified', 'موثّقين'], ['plus', 'معاهم Plus']]
const THEMES = { yellow: 'أصفر', red: 'أحمر', green: 'أخضر', blue: 'أزرق', pink: 'بمبي' }

function Edit({ user, desk, readOnly, onSaved }) {
  const [form, setForm] = useState({ handle: user.handle, name: user.name, prompt: user.prompt, paused: user.paused })
  const { busy, error, run } = useAction()
  const changes = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== user[key]))
  const dirty = Object.keys(changes).length > 0
  const set = key => event => setForm(old => ({ ...old, [key]: event.target.value }))

  const save = async event => {
    event.preventDefault()
    const saved = await run(() => desk.editUser(user.id, changes), 'التعديل اتحفظ')
    if (saved) onSaved(saved)
  }
  return (
    <form className="tmt-form" onSubmit={save}>
      <label>الاسم<input value={form.name} maxLength={40} onChange={set('name')} /></label>
      <label>اللينك<input dir="ltr" value={form.handle} maxLength={24} spellCheck={false} onChange={event => setForm(old => ({ ...old, handle: event.target.value.toLowerCase() }))} /></label>
      <label className="tmt-wide">السؤال اللي على الصفحة<input dir="auto" value={form.prompt} maxLength={100} onChange={set('prompt')} /></label>
      <label className="tmt-check tmt-wide"><input type="checkbox" checked={form.paused} onChange={event => setForm(old => ({ ...old, paused: event.target.checked }))} /> الصفحة مش بتستقبل رسايل دلوقتي</label>
      {form.handle !== user.handle && <p className="tmt-wide">لينكه القديم هيبطل يشتغل، حتى اللي حطه في الستوري.</p>}
      <button className="tmt-solid" disabled={busy || readOnly || !dirty}>{busy ? 'ثانية…' : 'احفظ التعديل'}</button>
      <Problem>{error}</Problem>
    </form>
  )
}

function Marks({ user, desk, readOnly, onSaved }) {
  const [days, setDays] = useState(30)
  const { busy, error, run } = useAction()
  const off = busy || readOnly
  const change = async (changes, done) => { const saved = await run(() => desk.editUser(user.id, changes), done); if (saved) onSaved(saved) }
  const plus = user.plusUntil * 1000 > Date.now()
  return (
    <>
      <p>{user.verified ? 'موثّق، والعلامة ظاهرة جنب اسمه.' : 'مش موثّق.'}</p>
      <div className="tmt-actions">
        {user.verified
          ? <Confirm label="شيل التوثيق" warn="العلامة هتختفي من جنب اسمه." disabled={off} onYes={() => change({ verified: false }, 'التوثيق اتشال')} />
          : <Confirm label="وثّق الحساب" warn="العلامة معناها إنك اتأكدت إن ده هو فعلًا." disabled={off} onYes={() => change({ verified: true }, 'الحساب اتوثّق')} />}
      </div>
      <p className="tmt-gap">{plus ? `معاه Plus لحد ${when(user.plusUntil)}.` : 'مش معاه Plus.'}</p>
      <div className="tmt-actions">
        <select aria-label="مدة Plus" value={days} disabled={off} onChange={event => setDays(Number(event.target.value))}>{PLUS_DAYS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <button type="button" className="tmt-line" disabled={off} onClick={() => change({ plusUntil: plusEnd(user.plusUntil, days) }, plus ? 'المدة زادت' : 'بقى معاه Plus')}>{plus ? 'زوّد المدة' : 'اديله Plus'}</button>
        {plus && <Confirm label="شيل Plus" warn="هيخسر المدة اللي فاضلة كلها." disabled={off} onYes={() => change({ plusUntil: null }, 'Plus اتشال')} />}
      </div>
      <Problem>{error}</Problem>
    </>
  )
}

function Remove({ user, desk, disabled, onGone }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const { busy, error, run } = useAction()
  if (!open) return <button type="button" className="tmt-plain tmt-red" disabled={disabled} onClick={() => setOpen(true)}>امسح الحساب</button>
  const submit = async event => {
    event.preventDefault()
    if (await run(() => desk.deleteUser(user.id, typed), 'الحساب اتمسح')) onGone()
  }
  return (
    <form className="tmt-confirm" onSubmit={submit}>
      <p>الحساب ورسايله وردوده هيتمسحوا على طول ومش هيرجعوا. اكتب <bdi dir="ltr">{user.handle}</bdi> عشان تأكد.</p>
      <input dir="ltr" value={typed} aria-label="اكتب اللينك للتأكيد" autoComplete="off" spellCheck={false} onChange={event => setTyped(event.target.value)} />
      <button className="tmt-ban" disabled={busy || typed !== user.handle}>{busy ? 'ثانية…' : 'امسح نهائي'}</button>
      <button type="button" className="tmt-plain" disabled={busy} onClick={() => setOpen(false)}>لأ، ارجع</button>
      <Problem>{error}</Problem>
    </form>
  )
}

function UserReports({ user, desk, origin, readOnly, onClosed }) {
  const load = useCallback(async cursor => {
    if (cursor) return desk.reportsOf(user.id, 'closed', cursor)
    const [open, closed] = await Promise.all([desk.reportsOf(user.id, 'open'), desk.reportsOf(user.id, 'closed')])
    return { items: [...open.items, ...closed.items], next: closed.next }
  }, [desk, user.id])
  const list = usePaged(load)
  return (
    <Paged list={list} empty="مفيش بلاغات ليها علاقة بالحساب ده.">
      <ul>{list.items?.map(report => <Report key={report.id} report={report} desk={desk} origin={origin} readOnly={readOnly} onClosed={() => { list.reload(); onClosed() }} />)}</ul>
    </Paged>
  )
}

function Answer({ item, desk, readOnly, onGone }) {
  const { busy, error, run } = useAction()
  const take = async () => { if (await run(() => desk.unpublish(item.id), 'الرد اتشال من الصفحة')) onGone() }
  return (
    <li className="tmt-answer">
      <p dir="auto">{item.text}</p>
      {item.reply && <p dir="auto"><b>{item.reply}</b></p>}
      <Picture className="tmt-shot" src={item.pic} alt="الصورة اللي رد بيها" />
      <Confirm label="شيله من الصفحة" warn="هيختفي من صفحته قدام الناس، وهيفضل موجود عنده في رسايله." disabled={busy || readOnly} onYes={take} />
      <Problem>{error}</Problem>
    </li>
  )
}

// Only what anyone with the link can already read. Private messages never reach the dashboard unless reported.
function Published({ user, desk, readOnly, onChanged }) {
  const load = useCallback(cursor => desk.published(user.id, cursor), [desk, user.id])
  const list = usePaged(load)
  return (
    <Paged list={list} empty="مش ناشر أي رد.">
      <ul>{list.items?.map(item => <Answer key={item.id} item={item} desk={desk} readOnly={readOnly} onGone={() => { list.remove(item.id); onChanged() }} />)}</ul>
    </Paged>
  )
}

function Follows({ user, desk, onOpen }) {
  const [side, setSide] = useState('followers')
  const load = useCallback(cursor => desk.follows(user.id, side, cursor), [desk, user.id, side])
  const list = usePaged(load)
  return (
    <>
      <div className="tmt-tabs">
        <button type="button" aria-pressed={side === 'followers'} onClick={() => setSide('followers')}>بيتابعوه ({count(user.followers)})</button>
        <button type="button" aria-pressed={side === 'following'} onClick={() => setSide('following')}>هو بيتابعهم ({count(user.following)})</button>
      </div>
      <Paged list={list} empty={side === 'followers' ? 'محدش بيتابعه لسه.' : 'مش بيتابع حد.'}>
        <ul className="tmt-people">
          {list.items?.map(other => (
            <li key={other.id}>
              <button type="button" onClick={() => onOpen(other.id)}>
                <b>{other.name}</b>
                <bdi dir="ltr">/{other.handle}</bdi>
                <span>{other.status === 'suspended' ? 'موقوف' : ''}</span>
                <span />
                <span>{ago(other.created)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Paged>
    </>
  )
}

function Person({ id, desk, origin, readOnly, onBack, onChanged, onOpen }) {
  const [user, setUser] = useState(null)
  const [failed, setFailed] = useState('')
  const { busy, error, run } = useAction()
  const load = useCallback(() => {
    let live = true
    setFailed('')
    desk.user(id).then(data => live && setUser(data), problem => live && setFailed(explain(problem)))
    return () => { live = false }
  }, [desk, id])
  useEffect(() => load(), [load])

  const back = <button type="button" className="tmt-plain" onClick={onBack}>رجوع للناس</button>
  if (!user) return <>{back}{failed ? <Problem retry={load}>{failed}</Problem> : <Loading />}</>

  const suspended = user.status === 'suspended'
  const set = async status => {
    const saved = await run(() => desk.editUser(id, { status }), status === 'active' ? 'الحساب رجع' : 'الحساب اتوقف')
    if (saved) { setUser(saved); onChanged() }
  }
  const signOut = async () => {
    if (await run(() => desk.signOutUser(id), 'خرج من كل الأجهزة')) setUser(old => ({ ...old, sessions: 0 }))
  }
  const facts = [
    ...(user.email ? [['الإيميل', <bdi key="email" dir="ltr">{user.email}</bdi>]] : []),
    ['عمل الحساب', when(user.created)],
    ['لون الصفحة', THEMES[user.theme] || user.theme],
    ['وصله رسايل', `${count(user.messages.total)}، منهم ${count(user.messages.week)} في آخر 7 أيام`],
    ['آخر رسالة', user.messages.last ? ago(user.messages.last) : 'لسه'],
    ['ما اتقرتش', count(user.messages.unread)],
    ['في المتفلتر', count(user.messages.filtered)],
    ['رد على', `${count(user.messages.replied)}، ونشر ${count(user.messages.published)}`],
    ['حظر عنده', count(user.blocks)],
    ['كلمات مخفية', count(user.hiddenWords)],
    ['داخل من', `${count(user.sessions)} جهاز`],
    ['إشعارات على', `${count(user.devices)} جهاز`],
    ['اتبلّغ عن صفحته', count(user.reports.about)],
    ['بلّغ عن رسايل', count(user.reports.made)],
  ]
  return (
    <div className="tmt-person">
      {back}
      <Picture src={user.avatar} alt="صورة البروفايل" />
      <h3>{user.name} <bdi dir="ltr">/{user.handle}</bdi>{suspended ? <em>موقوف</em> : <a href={`${origin}/${user.handle}`} target="_blank" rel="noreferrer">افتح صفحته</a>}</h3>
      <dl className="tmt-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>

      <div className="tmt-halves">
        <div>
          <h4>تعديل</h4>
          <Edit key={`${user.handle}|${user.name}|${user.prompt}|${user.paused}`} user={user} desk={desk} readOnly={readOnly} onSaved={saved => { setUser(saved); onChanged() }} />

          <h4>التوثيق وPlus</h4>
          <Marks user={user} desk={desk} readOnly={readOnly} onSaved={setUser} />

          <h4>الحساب</h4>
          <div className="tmt-actions">
            {suspended
              ? <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={() => set('active')}>رجّع الحساب</button>
              : <Confirm danger label="وقّف الحساب" warn="صفحته هتتقفل وهيخرج من حسابه، ومش هيعرف يدخل بنفس حساب جوجل لحد ما ترجّعه." disabled={busy || readOnly} onYes={() => set('suspended')} />}
            <Confirm label="خرّجه من كل الأجهزة" warn="هيحتاج يدخل بجوجل تاني على كل جهاز." disabled={busy || readOnly || !user.sessions} onYes={signOut} />
            {user.avatar && <Confirm label="شيل صورته" warn="الصورة هتتمسح، ويقدر يحط غيرها." disabled={busy || readOnly} onYes={async () => { const saved = await run(() => desk.editUser(id, { avatar: null }), 'الصورة اتشالت'); if (saved) setUser(saved) }} />}
            <Remove user={user} desk={desk} disabled={busy || readOnly} onGone={() => { onChanged(); onBack() }} />
          </div>
          <Problem>{error}</Problem>
        </div>
        <div>
          <h4>المتابعة</h4>
          <p className="tmt-small-note">الأسامي دي ليك إنت بس. صاحب الحساب بيشوف العدد من غير ما يعرف مين.</p>
          <Follows user={user} desk={desk} onOpen={onOpen} />

          <h4>اللي ناشره على صفحته</h4>
          <Published user={user} desk={desk} readOnly={readOnly} onChanged={load} />

          <h4>بلاغات</h4>
          <UserReports user={user} desk={desk} origin={origin} readOnly={readOnly} onClosed={() => { load(); onChanged() }} />
        </div>
      </div>
    </div>
  )
}

// The first letter stands in for a picture nobody uploaded.
const Face = ({ user }) => <span className="tmt-mini" aria-hidden="true">{[...user.name][0]}<Picture className="" src={user.avatar} alt="" /></span>
const marks = user => [user.status === 'suspended' ? 'موقوف' : user.paused && 'قافل الاستقبال', user.verified && 'موثّق', user.plus && 'Plus'].filter(Boolean).join('، ')

export default function People({ desk, origin, readOnly, start = '', open, setOpen, onChanged }) {
  const [typed, setTyped] = useState(start)
  const [query, setQuery] = useState(start)
  const [status, setStatus] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim().replace(/^\//, '')), 300)
    return () => clearTimeout(timer)
  }, [typed])
  const load = useCallback(cursor => desk.users(query, status, cursor), [desk, query, status])
  const list = usePaged(load)

  if (open) return <Person key={open} id={open} onOpen={setOpen} desk={desk} origin={origin} readOnly={readOnly} onBack={() => setOpen('')} onChanged={() => { list.reload(); onChanged() }} />
  return (
    <>
      <input className="tmt-search" type="search" dir="auto" placeholder="اسم أو لينك أو إيميل" aria-label="دوّر على يوزر" value={typed} onChange={event => setTyped(event.target.value)} />
      <div className="tmt-tabs">{STATES.map(([value, label]) => <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>)}</div>
      <Paged list={list} empty={query || status ? 'مفيش حد كده.' : 'لسه مفيش حسابات.'}>
        <ul className="tmt-people">
          {list.items?.map(user => (
            <li key={user.id}>
              <button type="button" className="tmt-row" onClick={() => setOpen(user.id)}>
                <Face user={user} />
                <b>{user.name}</b>
                <bdi dir="ltr">/{user.handle}</bdi>
                <span>{marks(user)}</span>
                <span>رسايل: {count(user.messages)}</span>
                <span>{ago(user.created)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Paged>
    </>
  )
}

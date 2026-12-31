import { ArrowRight } from 'lucide-react'
import { Wallet } from './Coins'
import { useCallback, useContext, useState } from 'react'
import { INK, Legend, Lines, Ring } from './charts'
import { May, useAction, useFetched, usePaged } from './hooks'
import { Answer, Confirm, Empty, Face, Loading, Marks, Name, Paged, Panel, Picture, Problem, Tabs } from './parts'
import Polls from './Polls'
import { shrink } from './shrink'
import { LogRows } from './Log'
import { Report } from './Reports'
import { PLUS_DAYS, STOP_DAYS, THEMES, ago, count, country, percent, plusEnd, version, when } from './words'

function Edit({ user, desk, readOnly, onSaved }) {
  const [form, setForm] = useState({ handle: user.handle, name: user.name, prompt: user.prompt, bio: user.bio, paused: user.paused, namedOnly: !!user.namedOnly })
  const { busy, error, run } = useAction()
  const [holder, setHolder] = useState(null)
  const may = useContext(May)
  const changes = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== (key === 'namedOnly' ? !!user[key] : user[key])))
  const dirty = Object.keys(changes).length > 0
  const set = key => event => setForm(old => ({ ...old, [key]: event.target.value }))

  const save = async event => {
    event.preventDefault()
    // Somebody else may have the link. Then the choice to take it is made knowing whose it is.
    const other = changes.handle && may('owner') ? (await desk.users(changes.handle).catch(() => null))?.items.find(item => item.handle === changes.handle) : null
    if (other) { setHolder(other); return }
    const saved = await run(() => desk.editUser(user.id, changes), 'التعديل اتحفظ')
    if (saved) onSaved(saved)
  }
  const take = async () => { const saved = await run(() => desk.editUser(user.id, { ...changes, take: true }), 'اللينك اتنقل'); if (saved) onSaved(saved) }
  return (
    <form className="tmt-form" onSubmit={save}>
      <label>الاسم<input value={form.name} maxLength={40} onChange={set('name')} /></label>
      <label>اللينك<input dir="ltr" value={form.handle} maxLength={24} spellCheck={false} onChange={event => setForm(old => ({ ...old, handle: event.target.value.toLowerCase() }))} /></label>
      <label className="tmt-wide">السؤال اللي على الصفحة<input dir="auto" value={form.prompt} maxLength={100} onChange={set('prompt')} /></label>
      <label className="tmt-wide">النبذة<textarea dir="auto" rows={2} value={form.bio} maxLength={160} onChange={set('bio')} /></label>
      <label className="tmt-check tmt-wide"><input type="checkbox" checked={form.paused} onChange={event => setForm(old => ({ ...old, paused: event.target.checked }))} /> الصفحة مش بتستقبل رسايل دلوقتي</label>
      <label className="tmt-check tmt-wide"><input type="checkbox" checked={form.namedOnly} onChange={event => setForm(old => ({ ...old, namedOnly: event.target.checked }))} /> يستقبل من ناس بأساميها بس، من غير مجهولين</label>
      {form.handle !== user.handle && <p className="tmt-wide">لينكه القديم هيبطل يشتغل، حتى اللي حطه في الستوري.</p>}
      {holder && holder.handle === form.handle
        ? (
          <div className="tmt-confirm tmt-wide">
            <p>اللينك ده مع {holder.name}. لو سحبته، هياخد لينك جديد لوحده وهيوصله إشعار، ورسايله وردوده زي ما هي. اللي هيفتح اللينك القديم هيروح لـ{form.name}.</p>
            <button type="button" className="tmt-ban" disabled={busy || readOnly} onClick={take}>أيوه، اسحبه</button>
            <button type="button" className="tmt-plain" onClick={() => setHolder(null)}>لأ، ارجع</button>
          </div>
        )
        : <button className="tmt-solid" disabled={busy || readOnly || !dirty}>{busy ? 'ثانية…' : 'احفظ التعديل'}</button>}
      <Problem>{error}</Problem>
    </form>
  )
}

function Photo({ user, desk, readOnly, onSaved }) {
  const { busy, error, run } = useAction()
  const put = async event => {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    const saved = await run(async () => desk.setAvatar(user.id, await shrink(file)), 'الصورة اتغيّرت')
    if (saved) onSaved(saved)
  }
  return (
    <>
      {user.avatar ? <Picture className="tmt-portrait" src={user.avatar} alt="صورة البروفايل" /> : <p>مش حاطط صورة.</p>}
      <div className="tmt-actions tmt-gap">
        <label className="tmt-file" aria-disabled={busy || readOnly || undefined}>{user.avatar ? 'حط صورة تانية' : 'حطله صورة'}<input type="file" accept="image/*" disabled={busy || readOnly} onChange={put} /></label>
        {user.avatar && <Confirm label="امسح الصورة" warn="هتتمسح نهائي، ويقدر يحط غيرها." disabled={busy || readOnly} onYes={async () => { const saved = await run(() => desk.editUser(user.id, { avatar: null }), 'الصورة اتمسحت'); if (saved) onSaved(saved) }} />}
      </div>
      <Problem>{error}</Problem>
    </>
  )
}

const MARKS = [[null, 'من غير علامة'], ['verified', 'موثّق', 'اتأكدت إن ده هو فعلًا.'], ['staff', 'من فريق التطبيق', 'علامة مختلفة، عشان الناس تعرف إنه من الإدارة ومش حد بينتحل اسمها.']]
function Standing({ user, desk, readOnly, onSaved }) {
  const { busy, error, run } = useAction()
  const change = async (changes, done) => { const saved = await run(() => desk.editUser(user.id, changes), done); if (saved) onSaved(saved) }
  if (user.mark === 'official') return <p>ده حساب التطبيق نفسه، وعلامته ثابتة. اللي يقدر يتصرف باسمه بتختاره من صفحة كل واحد في الفريق.</p>
  return (
    <>
      <fieldset className="tmt-choice" disabled={busy || readOnly}>
        <legend>العلامة اللي جنب اسمه</legend>
        {MARKS.map(([mark, label, about]) => <label key={label}><input type="radio" name="mark" checked={(user.mark || null) === mark} onChange={() => change({ mark }, 'العلامة اتغيّرت')} /><span>{label}{about && <small>{about}</small>}</span></label>)}
      </fieldset>
      <label className="tmt-check tmt-gap"><input type="checkbox" checked={user.actAs} disabled={busy || readOnly} onChange={() => change({ actAs: !user.actAs }, user.actAs ? 'مش هيقدر يتصرف باسم التطبيق' : 'يقدر يتصرف باسم التطبيق')} /><span>يقدر يسأل ويرد ويعمل لايك باسم حساب التطبيق<small>هيشوف رسايل الحساب ده كمان. كل حاجة بيعملها باسمه بتتسجّل في السجل.</small></span></label>
      <Problem>{error}</Problem>
    </>
  )
}

// Whether this is one of Google's own test accounts. Only strong signs mark one by itself; the rest is staff's call.
function TestAccount({ user, desk, readOnly, onSaved }) {
  const { busy, error, run } = useAction()
  const set = async (test, done) => { const saved = await run(() => desk.markTest(user.id, test), done); if (saved) onSaved(saved) }
  const now = user.googleTest ? 'حساب اختبار من جوجل، ومش محسوب في أرقام الناس.' : user.maybeTest ? 'الإيميل شكله زي حسابات جوجل اللي بتجرّب بيها التطبيق، بس محسوب في الأرقام لحد ما تقرر.' : 'حساب عادي، ومحسوب في الأرقام.'
  return (
    <>
      <p>{now}</p>
      <p className="tmt-soft">{user.testSet === null ? 'ده حكم السيرفر لوحده.' : 'ده اتحدد من الداشبورد.'} السيرفر بيعلّم الحساب لوحده بس لو إيميله على دومين Test Lab بتاع جوجل، أو لو التطبيق قال إنه شغال على أجهزة الاختبار بتاعتهم.</p>
      <div className="tmt-actions">
        {user.testSet !== 1 && <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => set(true, 'اتعلّم إنه اختبار جوجل')}>ده اختبار جوجل</button>}
        {user.testSet !== 0 && <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => set(false, 'اتعلّم إنه حساب حقيقي')}>ده حساب حقيقي</button>}
        {user.testSet !== null && <button type="button" className="tmt-plain" disabled={busy || readOnly} onClick={() => set(null, 'رجع لحكم السيرفر')}>سيبه للسيرفر</button>}
      </div>
      <Problem>{error}</Problem>
    </>
  )
}

function Badges({ user, desk, readOnly, onSaved }) {
  const [days, setDays] = useState(30)
  const { busy, error, run } = useAction()
  const off = busy || readOnly
  const change = async (changes, done) => { const saved = await run(() => desk.editUser(user.id, changes), done); if (saved) onSaved(saved) }
  const plus = user.plusUntil * 1000 > Date.now()
  return (
    <>
      {!('mark' in user) && <><p>{user.verified ? 'موثّق، والعلامة ظاهرة جنب اسمه.' : 'مش موثّق.'}</p>
      <div className="tmt-actions">
        {user.verified
          ? <Confirm label="شيل التوثيق" warn="العلامة هتختفي من جنب اسمه." disabled={off} onYes={() => change({ verified: false }, 'التوثيق اتشال')} />
          : <Confirm label="وثّق الحساب" warn="العلامة معناها إنك اتأكدت إن ده هو فعلًا." disabled={off} onYes={() => change({ verified: true }, 'الحساب اتوثّق')} />}
      </div></>}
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

const FILLED = { staff: 'من الإدارة', ad: 'بإعلان', freeze: 'بـPlus', gift: 'من دعوة' }
function Streak({ user, desk, readOnly, onSaved }) {
  const { days, today, gap, freezes, filled } = user.streak
  const [typed, setTyped] = useState(String(days))
  const { busy, error, run } = useAction()
  const off = busy || readOnly
  const next = Number(typed)
  const wrong = typed.trim() === '' || !Number.isInteger(next) || next < 0 || next > 1000
  const change = async (what, done) => { const saved = await run(() => desk.setStreak(user.id, what), done); if (saved) onSaved(saved) }
  const kept = Object.entries(filled).filter(([, n]) => n > 0)
  return (
    <>
      <p className="tmt-total"><b>{count(days)}</b> يوم ورا بعض. {today ? 'رد النهارده.' : 'لسه ما ردش النهارده.'}</p>
      <p className="tmt-soft">معاه {count(freezes)} يوم حماية.{kept.length > 0 && ` أيام اتعوّضت: ${kept.map(([how, n]) => `${count(n)} ${FILLED[how] || how}`).join('، ')}.`}</p>
      {gap && <p className="tmt-gap">قبلها كان عنده {count(gap.was)} يوم، وفوّت {count(gap.days)}.</p>}
      <div className="tmt-actions">
        {gap && <Confirm label="رجّعله اللي ضاع" warn={`الأيام اللي فوّتها هتتحسب، والستريك هيبقى ${count(gap.was + gap.days + days)}.`} disabled={off} onYes={() => change({ restore: true }, 'الستريك رجع')} />}
      </div>
      <form className="tmt-actions tmt-gap" onSubmit={event => { event.preventDefault(); change({ days: next }, 'الستريك اتغيّر') }}>
        <label>خلّيه <input className="tmt-tiny" type="number" inputMode="numeric" min={0} max={1000} value={typed} disabled={readOnly} onChange={event => setTyped(event.target.value)} /> يوم</label>
        <button className="tmt-line" disabled={off || wrong || next === days}>احفظ</button>
      </form>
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

const EXPLORE = [[1, 'مقترح للناس'], [0, 'عادي'], [-1, 'مخفي']]
function Explore({ user, desk, readOnly, onSaved }) {
  const { busy, error, run } = useAction()
  return (
    <>
      <p>المقترح بيظهر في أول Explore للناس. المخفي صفحته شغالة عادي، بس هي وردودها مش بيظهروا هناك.</p>
      <fieldset className="tmt-choice" disabled={busy || readOnly}>
        <legend>ظهوره في Explore</legend>
        {EXPLORE.map(([value, label]) => <label key={value}><input type="radio" name="explore" checked={user.explore === value} onChange={async () => { const saved = await run(() => desk.editUser(user.id, { explore: value }), 'اتغيّر'); if (saved) onSaved(saved) }} />{label}</label>)}
      </fieldset>
      <Problem>{error}</Problem>
    </>
  )
}

function Suspend({ disabled, onYes }) {
  const [reason, setReason] = useState('')
  const [days, setDays] = useState(0)
  const [phones, setPhones] = useState(false)
  return (
    <Confirm danger label="وقّف الحساب" warn={`صفحته هتتقفل وهيخرج من حسابه، ومش هيعرف يدخل بنفس حساب جوجل ${days ? 'لحد ما المدة تخلص' : 'لحد ما ترجّعه'}.`} disabled={disabled} onYes={() => onYes({ status: 'suspended', phones, ...(days ? { days } : {}), ...(reason.trim() ? { reason: reason.trim() } : {}) })}>
      <label>المدة <select value={days} onChange={event => setDays(Number(event.target.value))}>{STOP_DAYS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="tmt-check"><input type="checkbox" checked={phones} onChange={event => setPhones(event.target.checked)} /> امنع أجهزته كمان، عشان ما يرجعش بحساب جوجل تاني</label>
      <label>السبب، للسجل بس<input dir="auto" maxLength={200} value={reason} onChange={event => setReason(event.target.value)} /></label>
    </Confirm>
  )
}

const KINDS = { note: ['ملاحظة', 'مش بيشوفها غير الإدارة.', 'احفظ الملاحظة', 'الملاحظة اتحفظت'], warning: ['تنبيه', 'هيظهرله أول ما يفتح التطبيق، ولازم يدوس إنه فهم.', 'ابعت التنبيه', 'التنبيه اتبعت'] }
function Notes({ user, desk, readOnly, onChanged }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.notes(user.id), [desk, user.id]))
  const [kind, setKind] = useState('note')
  const [text, setText] = useState('')
  const { busy, error, run } = useAction()
  const [, about, put, done] = KINDS[kind]
  const add = async event => {
    event.preventDefault()
    const fresh = await run(() => desk.addNote(user.id, kind, text.trim()), done)
    if (fresh) { set(fresh); setText(''); onChanged() }
  }
  const drop = async note => { if (await run(() => desk.dropNote(note.id), 'اتمسحت')) { set({ items: data.items.filter(item => item.id !== note.id) }); onChanged() } }
  return (
    <>
      <form className="tmt-write" onSubmit={add}>
        <Tabs label="النوع" tabs={Object.entries(KINDS).map(([id, [label]]) => [id, label])} value={kind} onChange={setKind} />
        <label><span className="tmt-soft">{about}</span><textarea dir="auto" rows={3} maxLength={500} value={text} onChange={event => setText(event.target.value)} /></label>
        <button className={kind === 'warning' ? 'tmt-ban' : 'tmt-solid'} disabled={busy || readOnly || !text.trim()}>{put}</button>
        <Problem>{error}</Problem>
      </form>
      <Problem retry={reload}>{failed}</Problem>
      {data?.items.length > 0 && (
        <ul className="tmt-notes">
          {data.items.map(note => (
            <li key={note.id} data-kind={note.kind}>
              <p dir="auto">{note.text}</p>
              <footer><b>{KINDS[note.kind][0]}</b><span>{ago(note.at)}</span>{note.kind === 'warning' && <span>{note.seen ? `شافه ${ago(note.seen)}` : 'لسه ما شافهوش'}</span>}
                <Confirm plain label="امسح" warn={note.kind === 'warning' && !note.seen ? 'مش هيوصله.' : 'هتتمسح من هنا.'} disabled={busy || readOnly} onYes={() => drop(note)} /></footer>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const LINES = [{ field: 'messages', label: 'رسايل وصلته', color: INK[0] }, { field: 'replies', label: 'ردود', color: INK[1] }]
// The phone they used last, and where from. Every other sign-in is under the devices tab.
const spot = item => [item.city, item.country && country.of(item.country)].filter(Boolean).join('، ')
const phone = item => item.model || item.device || (item.client === 'android' ? 'أندرويد' : 'متصفح')
const using = item => (item.client === 'android' ? `تطبيق أندرويد${item.app ? ` ${version(item.app)}` : ''}` : 'الموقع')
const connection = item => [
  ['الجهاز', <bdi key="phone">{phone(item)}</bdi>],
  ['بيستخدم', using(item)],
  ['عنوان IP', item.ip ? <bdi key="ip" dir="ltr">{item.ip}</bdi> : 'هيظهر لما يفتح تاني'],
  ...(spot(item) ? [['المكان التقريبي', spot(item)]] : []),
  ...(item.isp ? [['شركة النت', <bdi key="isp">{item.isp}</bdi>]] : []),
]
const Facts = ({ facts }) => <dl className="tmt-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
const More = ({ onClick, children }) => <button type="button" className="tmt-plain" onClick={onClick}>{children}</button>

function Glance({ load, title, more, children }) {
  const { data, failed, reload } = useFetched(load)
  return <Panel title={title} more={more}>{data ? children(data.items) : failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />}</Panel>
}

// The dashboard says that a message is waiting, never what is in it: private messages are read only when reported.
const WaitingRows = ({ items }) => (
  <ul className="tmt-devices">{items.map(item => <li key={item.id}><p><b>{when(item.at)}</b><span>{item.named ? 'سأل باسمه' : 'مجهول'}</span></p><span>{item.box === 'filtered' ? 'في المتفلتر' : item.read ? 'قراها' : 'لسه ما قراهاش'}</span></li>)}</ul>
)
function Waiting({ user, desk }) {
  const list = usePaged(useCallback(cursor => desk.waiting(user.id, cursor), [desk, user.id]))
  return (
    <Panel title="رسايل لسه ما ردش عليها">
      <p className="tmt-soft">الكلام نفسه مش بيظهر هنا، إلا لو الرسالة اتبلّغ عنها.</p>
      <Paged list={list} empty="رد على كل اللي وصله."><WaitingRows items={list.items} /></Paged>
    </Panel>
  )
}

function Summary({ user, desk, readOnly, onChanged, setTab }) {
  const { data, failed, reload } = useFetched(useCallback(() => desk.activity(user.id), [desk, user.id]))
  const { messages: m } = user
  const facts = [
    ...(user.email ? [['الإيميل', <bdi key="email" dir="ltr">{user.email}</bdi>]] : []),
    ['عمل الحساب', when(user.created)],
    ['آخر ظهور', user.seen ? ago(user.seen) : 'من قبل ما نبدأ نعدّ'],
    ['آخر رسالة وصلته', m.last ? ago(m.last) : 'لسه'],
    ['آخر رد', m.lastReply ? ago(m.lastReply) : 'لسه'],
    ...(user.streak ? [['الستريك', `${count(user.streak.days)} يوم`]] : []),
    ...(user.namedOnly ? [['بيستقبل', 'من ناس بأساميها بس']] : []),
    ['لون الصفحة', THEMES[user.theme]?.[0] || user.theme],
    ['ما اتقرتش', count(m.unread)],
    ['في المتفلتر', count(m.filtered)],
    ['حظر عنده', count(user.blocks)],
    ['كلمات مخفية', count(user.hiddenWords)],
    ['إشعارات على', `${count(user.devices)} جهاز`],
  ]
  return (
    <div className="tmt-board">
      <Panel wide title="آخر 30 يوم">
        <Problem retry={reload}>{failed}</Problem>
        {!data && !failed && <Loading />}
        {data && <><Legend series={LINES} /><Lines title="رسايله وردوده" days={data.days} series={LINES} /></>}
      </Panel>
      <Glance title="الجهاز والاتصال" load={useCallback(() => desk.devices(user.id), [desk, user.id])} more={user.sessions > 1 && <More onClick={() => setTab('devices')}>كل الأجهزة ({count(user.sessions)})</More>}>
        {items => (items.length ? <Facts facts={connection(items[0])} /> : <Empty text="مش داخل من أي جهاز دلوقتي." />)}
      </Glance>
      <Glance title="آخر ردوده المنشورة" load={useCallback(() => desk.published(user.id), [desk, user.id])} more={user.messages.published > 0 && <More onClick={() => setTab('answers')}>كلهم ({count(user.messages.published)})</More>}>
        {items => (items.length ? <ul>{items.slice(0, 2).map(item => <Answer key={item.id} item={item} />)}</ul> : <Empty text="مش ناشر أي رد." />)}
      </Glance>
      <Glance title="مستني رد" load={useCallback(() => desk.waiting(user.id), [desk, user.id])} more={m.total > m.replied && <More onClick={() => setTab('waiting')}>كلهم ({count(m.total - m.replied)})</More>}>
        {items => (items.length ? <WaitingRows items={items.slice(0, 5)} /> : <Empty text="رد على كل اللي وصله." />)}
      </Glance>
      <Panel title="بيعمل إيه في رسايله">
        <Ring title="حالة رسايله" unit="رسالة" empty="لسه ما وصلوش رسايل." parts={[{ label: 'رد ونشر', n: m.published }, { label: 'رد خاص', n: m.replied - m.published }, { label: 'من غير رد', n: m.total - m.replied }]} />
      </Panel>
      {data && <Panel title="زيارات صفحته"><p className="tmt-total"><b>{count(user.visits)}</b> في آخر 30 يوم</p><Lines title="زيارات صفحته" days={data.days} series={[{ field: 'visits', label: 'زيارات', color: INK[0] }]} height={150} /></Panel>}
      <Panel title="بيانات الحساب"><Facts facts={facts} /></Panel>
      <Panel title="ملاحظات وتنبيهات"><Notes user={user} desk={desk} readOnly={readOnly} onChanged={onChanged} /></Panel>
    </div>
  )
}

// Only what anyone with the link can already read. Private messages never reach the dashboard unless reported.
function Published({ user, desk, readOnly, onChanged }) {
  const may = useContext(May)
  const list = usePaged(useCallback(cursor => desk.published(user.id, cursor), [desk, user.id]))
  return (
    <>
    <Paged list={list} empty="مش ناشر أي رد.">
      <ul className="tmt-wall tmt-panel">{list.items?.map(item => <Answer key={item.id} item={item} desk={desk} readOnly={readOnly} onGone={may('content') ? () => { list.remove(item.id); onChanged() } : undefined} />)}</ul>
    </Paged>
    {may('content') && <><h3>استطلاعاته</h3><Polls desk={desk} readOnly={readOnly} uid={user.id} /></>}
    </>
  )
}

function Follows({ user, desk, onOpen }) {
  const [side, setSide] = useState('followers')
  const list = usePaged(useCallback(cursor => desk.follows(user.id, side, cursor), [desk, user.id, side]))
  return (
    <Panel title="المتابعة" more={<Tabs label="مين" tabs={[['followers', 'بيتابعوه', user.followers], ['following', 'هو بيتابعهم', user.following]]} value={side} onChange={setSide} />}>
      <p className="tmt-soft">الأسامي دي ليك إنت بس. صاحب الحساب بيشوف العدد من غير ما يعرف مين.</p>
      <Paged list={list} empty={side === 'followers' ? 'محدش بيتابعه لسه.' : 'مش بيتابع حد.'}>
        <ol className="tmt-rank">{list.items?.map(other => <li key={other.id}><button type="button" onClick={() => onOpen(other.id)}><Face user={other} /><Name user={other} /><Marks user={other} /><span className="tmt-end">{ago(other.created)}</span></button></li>)}</ol>
      </Paged>
    </Panel>
  )
}

function Devices({ user, desk, readOnly, onOpen, onChanged }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.devices(user.id), [desk, user.id]))
  const { busy, error, run } = useAction()
  const end = async item => { const fresh = await run(() => desk.endDevice(user.id, item.id), 'الجهاز خرج'); if (fresh) { set(fresh); onChanged() } }
  const signOut = async () => { if (await run(() => desk.signOutUser(user.id), 'خرج من كل الأجهزة')) { reload(); onChanged() } }
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  return (
    <div className="tmt-board">
      <Panel title="داخل من" more={data.items.length > 1 && <Confirm plain label="خرّجه من الكل" warn="هيحتاج يدخل بجوجل تاني على كل جهاز." disabled={busy || readOnly} onYes={signOut} />}>
        {data.items.length ? (
          <ul className="tmt-devices">
            {data.items.map(item => (
              <li key={item.id}>
                <p><b><bdi>{phone(item)}</bdi></b><span>{using(item)}</span>{item.ip && <bdi dir="ltr">{item.ip}</bdi>}{spot(item) && <span>{spot(item)}</span>}{item.isp && <span><bdi>{item.isp}</bdi></span>}<span>{item.seen ? `آخر استخدام ${ago(item.seen)}` : 'دخل قبل ما نبدأ نسجّل'}</span></p>
                <Confirm plain label="خرّجه" warn="هيحتاج يدخل بجوجل تاني على الجهاز ده." disabled={busy || readOnly} onYes={() => end(item)} />
              </li>
            ))}
          </ul>
        ) : <Empty text="مش داخل من أي جهاز دلوقتي." />}
        <Problem>{error}</Problem>
      </Panel>
      <Panel title="حسابات تانية من نفس الجهاز">
        <p className="tmt-soft">ممكن يكونوا نفس الشخص، أو ناس بتستخدم جهاز واحد.</p>
        {data.others.length ? <ol className="tmt-rank">{data.others.map(other => <li key={other.id}><button type="button" onClick={() => onOpen(other.id)}><Face user={other} /><Name user={other} /><Marks user={other} /></button></li>)}</ol> : <Empty text="مفيش." />}
      </Panel>
    </div>
  )
}

function History({ user, desk }) {
  const list = usePaged(useCallback(cursor => desk.log(cursor, user.id), [desk, user.id]))
  return <Paged list={list} empty="محدش من الإدارة عمل حاجة على الحساب ده."><LogRows desk={desk} rows={list.items} /></Paged>
}

const known = ['summary', 'answers', 'waiting', 'follows', 'devices', 'reports', 'coins', 'manage']
export default function Person({ id, tab, setTab, desk, origin, readOnly, onBack, onChanged, onOpen, onNotify }) {
  const { data: user, failed, reload, set } = useFetched(useCallback(() => desk.user(id), [desk, id]))
  const { busy, error, run } = useAction()
  const may = useContext(May)
  const back = <button type="button" className="tmt-plain" onClick={onBack}><ArrowRight aria-hidden="true" />رجوع للناس</button>
  if (!user) return <>{back}{failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />}</>

  const suspended = user.status === 'suspended'
  const saved = fresh => { set(fresh); onChanged() }
  const change = async (changes, done) => { const fresh = await run(() => desk.editUser(id, changes), done); if (fresh) saved(fresh) }
  const at = known.includes(tab) ? tab : 'summary'
  const shared = { user, desk, readOnly }
  const badge = { ...user, official: user.mark === 'official', staff: user.mark === 'staff', plus: user.plusUntil * 1000 > Date.now() }
  const tiles = [['رسايل وصلته', count(user.messages.total)], ['رد على', percent(user.messages.replied, user.messages.total)], ['ناشر', count(user.messages.published)], ['لايكات', count(user.messages.likes)], ['بيتابعوه', count(user.followers)], ['بيتابع', count(user.following)], ['زيارات في 30 يوم', count(user.visits)], ['اتبلّغ عن صفحته', count(user.reports.about)]]
  return (
    <div className="tmt-person">
      {back}
      <header className="tmt-card">
        {user.avatar ? <Picture className="tmt-portrait" src={user.avatar} alt="صورة البروفايل" /> : <Face big user={user} />}
        <div>
          <h3>{user.name} <Marks user={badge} />{user.paused && !suspended && <i className="tmt-mark">قافل الاستقبال</i>}</h3>
          <p><bdi dir="ltr">/{user.handle}</bdi>{!suspended && <a href={`${origin}/${user.handle}`} target="_blank" rel="noreferrer">افتح صفحته</a>}</p>
          {suspended && <p className="tmt-red">{user.suspendedUntil ? `موقوف لحد ${when(user.suspendedUntil)}، وبعدها بيرجع لوحده.` : 'موقوف لحد ما ترجّعه.'}</p>}
          {user.bio && <p dir="auto">{user.bio}</p>}
          {user.prompt && <p className="tmt-soft" dir="auto">السؤال: {user.prompt}</p>}
        </div>
        <div className="tmt-actions">
          {suspended
            ? <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={() => change({ status: 'active' }, 'الحساب رجع')}>رجّع الحساب</button>
            : <Suspend disabled={busy || readOnly} onYes={how => change(how, 'الحساب اتوقف')} />}
          {!suspended && may('notices') && <button type="button" className="tmt-line" onClick={() => onNotify(user.handle)}>ابعتله إشعار</button>}
        </div>
        <Problem>{error}</Problem>
      </header>
      <dl className="tmt-tiles tmt-short">{tiles.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <Tabs label="أقسام الحساب" value={at} onChange={setTab} tabs={[['summary', 'ملخص'], ['answers', 'اللي ناشره', user.messages.published], ['waiting', 'مستني رد', user.messages.total - user.messages.replied], ['follows', 'المتابعة', user.followers], ['devices', 'الأجهزة', user.sessions], ...(may('safety') || may('owner') ? [['reports', 'البلاغات والسجل', user.reports.about + user.reports.made]] : []), ...(may('owner') ? [['coins', 'العملات']] : []), ['manage', 'تعديل وتحكم']]} />
      <div className="tmt-tabbed" key={at}>
        {at === 'summary' && <Summary {...shared} onChanged={reload} setTab={setTab} />}
        {at === 'answers' && <Published {...shared} onChanged={reload} />}
        {at === 'waiting' && <Waiting {...shared} />}
        {at === 'follows' && <Follows {...shared} onOpen={onOpen} />}
        {at === 'devices' && <Devices {...shared} onOpen={onOpen} onChanged={reload} />}
        {at === 'reports' && (
          <div className="tmt-board">
            {may('safety') && <Panel title="بلاغات عنه أو منه"><UserReports {...shared} origin={origin} onClosed={() => { reload(); onChanged() }} /></Panel>}
            {may('owner') && <Panel title="اللي الإدارة عملته"><History user={user} desk={desk} /></Panel>}
          </div>
        )}
        {at === 'coins' && may('owner') && <Wallet {...shared} />}
        {at === 'manage' && (
          <div className="tmt-board">
            <Panel title="البيانات"><Edit key={`${user.handle}|${user.name}|${user.prompt}|${user.bio}|${user.paused}|${user.namedOnly}`} {...shared} onSaved={saved} /></Panel>
            <div className="tmt-stack">
            {'mark' in user && <Panel title="صورته"><Photo {...shared} onSaved={saved} /></Panel>}
            {may('owner') && <Panel title={'mark' in user ? 'Plus' : 'التوثيق وPlus'}><Badges {...shared} onSaved={saved} /></Panel>}
            </div>
            <div className="tmt-stack">
            {'mark' in user && may('owner') && <Panel title="العلامة والصلاحية"><Standing {...shared} onSaved={saved} /></Panel>}
            {user.streak && <Panel title="الستريك"><Streak key={`${user.streak.days}|${user.streak.gap?.days}`} {...shared} onSaved={saved} /></Panel>}
            </div>
            <Panel wide title="Explore"><Explore {...shared} onSaved={saved} /></Panel>
            {'testSet' in user && <Panel title="حساب اختبار جوجل؟"><TestAccount {...shared} onSaved={saved} /></Panel>}
            {((user.avatar && !('mark' in user)) || may('owner')) && <Panel title="حذف">
              <div className="tmt-actions">
                {user.avatar && !('mark' in user) && <Confirm label="شيل صورته" warn="الصورة هتتمسح، ويقدر يحط غيرها." disabled={busy || readOnly} onYes={() => change({ avatar: null }, 'الصورة اتشالت')} />}
                {may('owner') && <Remove user={user} desk={desk} disabled={busy || readOnly} onGone={() => { onChanged(); onBack() }} />}
              </div>
            </Panel>}
          </div>
        )}
      </div>
    </div>
  )
}

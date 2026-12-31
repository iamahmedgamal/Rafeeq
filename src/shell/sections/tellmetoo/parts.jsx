import { useEffect, useRef, useState } from 'react'
import { useAction } from './hooks'
import { ago, count } from './words'

// The app's own mark, as it is drawn on the site.
export const Logo = () => <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M12 10H70L88 28V72H46L26 91V72H12Z" /><path d="M70 10V28H88Z" fill="#fff" /><path d="M40.5 31a9.8 9.8 0 1 1 13.8 8.9c-3 1.5-4.3 3.2-4.3 6.4v1.6" fill="none" stroke="#ffc815" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="50" cy="58.5" r="4.6" fill="#ffc815" /></svg>

export const Loading = () => <div className="tmt-loading" role="status" aria-label="بيحمّل"><i /><i /><i /></div>

// A suspended account's picture stops being served, and an old report can point at one that was taken down.
export function Picture({ src, alt, className = 'tmt-face' }) {
  const [gone, setGone] = useState('')
  return src && gone !== src ? <img className={className} src={src} alt={alt} loading="lazy" onError={() => setGone(src)} /> : null
}

export const Who = ({ handle, onUser }) => onUser
  ? <button type="button" className="tmt-who" onClick={() => onUser(handle)}><bdi dir="ltr">/{handle}</bdi></button>
  : <bdi dir="ltr">/{handle}</bdi>

// The first letter stands in for a picture nobody uploaded.
export const Face = ({ user, big }) => <span className="tmt-mini" data-big={big || undefined} aria-hidden="true">{[...user.name][0]}<Picture className="" src={user.avatar} alt="" /></span>
export const Marks = ({ user }) => (
  <>
    {user.verified && <i className="tmt-mark" data-kind="verified">موثّق</i>}
    {user.official && <i className="tmt-mark" data-kind="official">حساب التطبيق</i>}
    {user.staff && <i className="tmt-mark" data-kind="official">من الفريق</i>}
    {user.plus && <i className="tmt-mark" data-kind="plus">Plus</i>}
    {user.status === 'suspended' && <i className="tmt-mark" data-kind="stopped">موقوف</i>}
    {user.explore === 1 && <i className="tmt-mark">مقترح</i>}
    {user.explore === -1 && <i className="tmt-mark">مخفي من Explore</i>}
    {user.googleTest && <i className="tmt-mark" title="حساب بتستخدمه جوجل عشان تجرّب التطبيق. مش محسوب في أرقام الناس.">اختبار جوجل</i>}
    {user.maybeTest && <i className="tmt-mark tmt-maybe" title="الإيميل شكله زي حسابات جوجل اللي بتجرّب بيها التطبيق، بس محسوب في الأرقام لحد ما تقرر من صفحته.">ممكن اختبار جوجل؟</i>}
  </>
)
export const Name = ({ user }) => <span className="tmt-name"><b>{user.name}</b><bdi dir="ltr">/{user.handle}</bdi></span>

// On a phone a long row scrolls sideways, so the chosen one is brought into sight.
export function Tabs({ label, tabs, value, onChange }) {
  const row = useRef(null)
  useEffect(() => {
    const bar = row.current
    const chosen = bar.querySelector('[aria-pressed=true]')
    if (!chosen || bar.scrollWidth <= bar.clientWidth) return
    const [a, b] = [chosen.getBoundingClientRect(), bar.getBoundingClientRect()]
    bar.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2
  }, [value])
  return <div className="tmt-tabs" role="group" aria-label={label} ref={row}>{tabs.map(([id, text, n]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}{n > 0 && <em>{count(n)}</em>}</button>)}</div>
}

// Every empty list says so through here. Rafeeq's own EmptyState belongs to its app and a section may not import it.
export const Empty = ({ text }) => <p className="tmt-empty">{text}</p>

export const Panel = ({ title, more, wide, children }) => <section className="tmt-panel" data-wide={wide || undefined}>{title && <header><h3>{title}</h3>{more}</header>}{children}</section>

// A published answer, wherever it is listed. Private messages never reach the dashboard unless reported.
// Who liked one answer, fetched only when staff open it.
function Likers({ id, desk, onOpen }) {
  const [list, setList] = useState(null)
  const { busy, error, run } = useAction()
  const open = async () => { const got = await run(() => desk.likers(id)); if (got) setList(got.items) }
  if (!list) return <><button type="button" className="tmt-plain" disabled={busy} onClick={open}>مين عمل لايك</button><Problem>{error}</Problem></>
  if (!list.length) return <span>اللايكات دي من قبل ما الأسامي تتسجل.</span>
  return (
    <ul className="tmt-likers">
      {list.map(user => <li key={user.id}><button type="button" className="tmt-by-line" onClick={() => onOpen?.(user.id)}><Face user={user} /><Name user={user} /></button><small>{ago(user.at)}</small></li>)}
    </ul>
  )
}

export function Answer({ item, desk, readOnly, onOpen, onGone }) {
  const { busy, error, run } = useAction()
  const take = async () => { if (await run(() => desk.unpublish(item.id), 'الرد اتشال من الصفحة')) onGone() }
  const [bare, setBare] = useState(false)
  // An answer that was only a picture leaves the page with it.
  const strip = async () => { const done = await run(() => desk.dropPicture(item.id), 'الصورة اتمسحت'); if (done?.gone) onGone(); else if (done) setBare(true) }
  return (
    <li className="tmt-answer">
      {item.by && <button type="button" className="tmt-by-line" onClick={() => onOpen(item.by.id)}><Face user={item.by} /><Name user={item.by} /><Marks user={item.by} /></button>}
      <p className="tmt-asked" dir="auto">{item.text}</p>
      {item.reply && <p className="tmt-replied" dir="auto">{item.reply}</p>}
      <Picture className="tmt-shot" src={bare ? null : item.pic} alt="الصورة اللي رد بيها" />
      {item.voice && <audio className="tmt-voice" controls preload="none" src={item.voice} aria-label={`رد صوتي، ${count(item.secs)} ثانية`} />}
      <footer><span>لايكات: {count(item.likes)}</span><span>{ago(item.at)}</span>
        {desk && item.likes > 0 && <Likers id={item.id} desk={desk} onOpen={onOpen} />}
        {onGone && item.pic && !bare && <Confirm plain label="امسح الصورة" warn="الصورة هتتمسح نهائي، والكلام هيفضل مكانه." disabled={busy || readOnly} onYes={strip} />}
        {onGone && <Confirm plain label="شيله من الصفحة" warn="هيختفي من صفحته قدام الناس، وهيفضل موجود عنده في رسايله." disabled={busy || readOnly} onYes={take} />}
      </footer>
      <Problem>{error}</Problem>
    </li>
  )
}

export const Problem = ({ children, retry }) => children ? (
  <p className="tmt-error" role="alert">{children}{retry && <> <button type="button" className="tmt-plain" onClick={retry}>جرّب تاني</button></>}</p>
) : null

// The three things a list can say when it has no rows, and the button for the next page.
export function Paged({ list, empty, children }) {
  return (
    <>
      <Problem retry={list.reload}>{list.error}</Problem>
      {!list.items && !list.error && <Loading />}
      {list.items && !list.items.length && !list.error && <Empty text={empty} />}
      {list.items?.length > 0 && children}
      {list.next && <button type="button" className="tmt-line tmt-more" disabled={list.busy} onClick={list.more}>{list.busy ? 'ثانية…' : 'هات اللي بعدهم'}</button>}
    </>
  )
}

// Anything that hurts someone or cannot be undone takes a second press, with what will happen written above it.
export function Confirm({ label, warn, yes, danger, quiet, plain, disabled, onYes, children }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" className={plain ? 'tmt-plain' : danger && !quiet ? 'tmt-solid' : 'tmt-line'} disabled={disabled} onClick={() => setAsking(true)}>{label}</button>
  return (
    <div className="tmt-confirm">
      <p>{warn}</p>
      {children}
      <button type="button" className={danger ? 'tmt-ban' : 'tmt-solid'} disabled={disabled} onClick={async () => { await onYes(); setAsking(false) }}>{yes || `أيوه، ${label}`}</button>
      <button type="button" className="tmt-plain" disabled={disabled} onClick={() => setAsking(false)}>لأ، ارجع</button>
    </div>
  )
}

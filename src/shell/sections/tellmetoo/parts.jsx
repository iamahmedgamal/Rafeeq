import { useState } from 'react'

export const Loading = () => <div className="tmt-loading" role="status" aria-label="بيحمّل"><i /><i /><i /></div>

// A suspended account's picture stops being served, and an old report can point at one that was taken down.
export function Picture({ src, alt, className = 'tmt-face' }) {
  const [gone, setGone] = useState('')
  return src && gone !== src ? <img className={className} src={src} alt={alt} loading="lazy" onError={() => setGone(src)} /> : null
}

export const Who = ({ handle, onUser }) => onUser
  ? <button type="button" className="tmt-who" onClick={() => onUser(handle)}><bdi dir="ltr">/{handle}</bdi></button>
  : <bdi dir="ltr">/{handle}</bdi>

export const Problem = ({ children, retry }) => children ? (
  <p className="tmt-error" role="alert">{children}{retry && <> <button type="button" className="tmt-plain" onClick={retry}>جرّب تاني</button></>}</p>
) : null

// The three things a list can say when it has no rows, and the button for the next page.
export function Paged({ list, empty, children }) {
  return (
    <>
      <Problem retry={list.reload}>{list.error}</Problem>
      {!list.items && !list.error && <Loading />}
      {list.items && !list.items.length && !list.error && <p className="tmt-quiet">{empty}</p>}
      {list.items?.length > 0 && children}
      {list.next && <button type="button" className="tmt-line tmt-more" disabled={list.busy} onClick={list.more}>{list.busy ? 'ثانية…' : 'هات اللي بعدهم'}</button>}
    </>
  )
}

// Anything that hurts someone or cannot be undone takes a second press, with what will happen written above it.
export function Confirm({ label, warn, yes, danger, quiet, disabled, onYes, children }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button type="button" className={danger && !quiet ? 'tmt-solid' : 'tmt-line'} disabled={disabled} onClick={() => setAsking(true)}>{label}</button>
  return (
    <div className="tmt-confirm">
      <p>{warn}</p>
      {children}
      <button type="button" className={danger ? 'tmt-ban' : 'tmt-solid'} disabled={disabled} onClick={async () => { await onYes(); setAsking(false) }}>{yes || `أيوه، ${label}`}</button>
      <button type="button" className="tmt-plain" disabled={disabled} onClick={() => setAsking(false)}>لأ، ارجع</button>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { explain } from './api'
import { Face, Marks } from './parts'
import { CONTROL_TABS, SETTINGS } from './places'
import { REASONS, ago, count, findPlaces } from './words'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '')
const KEY = isMac ? '⌘K' : 'Ctrl K'

// One box that looks through everything: pages and settings here in the browser, and people, published answers,
// reports and support on the server. The server can also look for words close in meaning.
export default function Find({ desk, pages, opens, may, go }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const key = event => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable
      if ((event.key === 'k' || event.key === 'K') && (event.ctrlKey || event.metaKey)) { event.preventDefault(); setOpen(true) }
      else if (event.key === '/' && !typing) { event.preventDefault(); setOpen(true) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <>
      <button type="button" className="tmt-find-open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Search aria-hidden="true" /><span>ابحث في كل حاجة</span><kbd dir="ltr">{KEY}</kbd>
      </button>
      {open && <Box desk={desk} pages={pages} opens={opens} may={may} go={go} close={() => setOpen(false)} />}
    </>
  )
}

const GROUPS = [['places', 'الصفحات والإعدادات'], ['people', 'الناس'], ['answers', 'المنشور'], ['reports', 'البلاغات'], ['support', 'الدعم']]

function Box({ desk, pages, opens, may, go, close }) {
  const [typed, setTyped] = useState('')
  const [smart, setSmart] = useState(true)
  const [found, setFound] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const [at, setAt] = useState(0)
  const field = useRef(null)
  const list = useRef(null)
  const latest = useRef('')

  useEffect(() => { field.current?.focus() }, [])
  const q = typed.trim()
  useEffect(() => {
    latest.current = `${q}|${smart}`
    if (q.length < 2) { setFound(null); setBusy(false); setFailed(''); return undefined }
    setBusy(true)
    const asked = latest.current
    const wait = setTimeout(() => {
      desk.search(q, smart).then(data => { if (latest.current === asked) { setFound(data); setFailed('') } }, problem => { if (latest.current === asked) setFailed(explain(problem)) })
        .finally(() => { if (latest.current === asked) setBusy(false) })
    }, 350)
    return () => clearTimeout(wait)
  }, [q, smart, desk])

  const places = useMemo(() => findPlaces(q, pages.filter(([id]) => opens(id)), may('app') ? SETTINGS : [], CONTROL_TABS), [q, pages, opens, may])
  const sets = { places: { items: places, total: places.length }, ...(found && q.length >= 2 ? found : {}) }
  const rows = GROUPS.flatMap(([group]) => (sets[group]?.items || []).map(item => ({ group, item })))
  useEffect(() => { setAt(0) }, [q, found])

  const pick = ({ group, item }) => {
    close()
    if (group === 'places') {
      if (item.kind === 'page') return go(item.id)
      go('controls', { id: item.tab })
      // The setting is shown in place, so it does not have to be looked for again.
      return setTimeout(() => {
        const spot = [...document.querySelectorAll('.tmt-panel h3, .tmt-panel label, .tmt-panel dt, .tmt-panel b, .tmt-switch')].find(node => node.textContent.includes(item.label))
        const panel = spot?.closest('.tmt-panel')
        if (!panel) return
        panel.scrollIntoView({ behavior: 'smooth', block: 'center' })
        panel.setAttribute('data-found', '')
        setTimeout(() => panel.removeAttribute('data-found'), 2200)
      }, 400)
    }
    if (group === 'people') return go('people', { id: item.id })
    if (group === 'answers') return go('people', { id: item.by.id, tab: 'answers' })
    if (group === 'reports') return go('reports')
    if (group === 'support') return go('support')
    return undefined
  }
  const key = event => {
    if (event.key === 'Escape') { event.preventDefault(); close() }
    else if (event.key === 'ArrowDown') { event.preventDefault(); setAt(n => Math.min(rows.length - 1, n + 1)) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setAt(n => Math.max(0, n - 1)) }
    else if (event.key === 'Enter' && rows[at]) { event.preventDefault(); pick(rows[at]) }
  }
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [at])

  let index = -1
  const nothing = q.length >= 2 && !busy && found && !rows.length
  return (
    <div className="tmt-find" role="presentation" onPointerDown={event => { if (event.target === event.currentTarget) close() }}>
      <div role="dialog" aria-modal="true" aria-label="البحث" onKeyDown={key}>
        <div className="tmt-find-field">
          <Search aria-hidden="true" />
          <input ref={field} type="text" enterKeyHint="search" value={typed} onChange={event => setTyped(event.target.value)} placeholder="اسم، يوزرنيم، إيميل، كلام في رد أو بلاغ، أو إعداد" aria-label="ابحث" aria-controls="tmt-find-list" aria-activedescendant={rows[at] ? `tmt-find-${at}` : undefined} autoComplete="off" spellCheck="false" />
          <button type="button" className="tmt-plain" onClick={close} aria-label="اقفل البحث"><X aria-hidden="true" /></button>
        </div>
        <div className="tmt-find-bar">
          <label className="tmt-check"><input type="checkbox" checked={smart} onChange={event => setSmart(event.target.checked)} />دوّر بالمعنى كمان، مش الكلمة بالظبط بس</label>
          {busy && <span className="tmt-soft">بيدوّر…</span>}
        </div>
        {found?.terms?.length > 0 && <p className="tmt-find-terms">دوّرنا كمان على: {found.terms.map(term => <bdi key={term}>{term}</bdi>)}</p>}
        <div className="tmt-find-list" id="tmt-find-list" role="listbox" ref={list} aria-label="النتايج">
          {q.length < 2 && <p className="tmt-soft">اكتب حرفين على الأقل. الناس والردود والبلاغات والدعم بيتبحث فيهم على السيرفر، والكلام الخاص اللي محدش بلّغ عنه مش بيدخل في البحث.</p>}
          {failed && <p className="tmt-soft">{failed}</p>}
          {nothing && <p className="tmt-empty">مفيش حاجة بالكلام ده.</p>}
          {GROUPS.map(([group, title]) => {
            const set = sets[group]
            if (!set?.items?.length) return null
            return (
              <section key={group} role="group" aria-label={title}>
                <h3>{title}{set.total > set.items.length && <small>أول {count(set.items.length)} من {count(set.total)}</small>}</h3>
                {set.items.map(item => {
                  index += 1
                  const mine = index
                  return (
                    <div key={`${group}${item.id}`} id={`tmt-find-${mine}`} role="option" aria-selected={mine === at} className="tmt-find-row" onPointerEnter={() => setAt(mine)} onClick={() => pick({ group, item })}>
                      <Row group={group} item={item} />
                    </div>
                  )
                })}
              </section>
            )
          })}
        </div>
        <p className="tmt-find-keys" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> تتنقل <kbd>Enter</kbd> تفتح <kbd>Esc</kbd> تقفل</p>
      </div>
    </div>
  )
}

function Row({ group, item }) {
  if (group === 'places') return <><b>{item.label}</b><span>{item.about}</span></>
  if (group === 'people') return (
    <>
      <span className="tmt-find-who"><Face user={item} /><b>{item.name}</b><bdi dir="ltr">/{item.handle}</bdi><Marks user={item} /></span>
      <span>{item.email ? <bdi dir="ltr">{item.email}</bdi> : 'من غير إيميل'} · سجّل {ago(item.at)}</span>
    </>
  )
  if (group === 'answers') return (
    <>
      <b>{item.text}</b>
      <span>{item.reply}</span>
      <span><bdi dir="ltr">/{item.by.handle}</bdi> · {ago(item.at)} · {count(item.likes)} لايك</span>
    </>
  )
  if (group === 'reports') return (
    <>
      <b>{item.text || 'بلاغ'}</b>
      <span>{REASONS[item.reason] || item.reason}{item.handle && <> · <bdi dir="ltr">/{item.handle}</bdi></>} · {item.open ? 'مفتوح' : 'اتقفل'} · {ago(item.at)}</span>
    </>
  )
  return (
    <>
      <b>{item.text}</b>
      <span>{item.mine ? 'رد الفريق على' : 'من'} <bdi dir="ltr">/{item.by.handle}</bdi> · {ago(item.at)}</span>
    </>
  )
}

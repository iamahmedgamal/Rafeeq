import { normalizeSectionSearch, sectionMatches } from './sectionSearch.js'
import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, LayoutDashboard, LogOut, Search, X } from 'lucide-react'
import { readAdminApp } from './adminApps'
import { adminText } from './adminI18n'
import { setPendingContentSearch } from './contentSearchHandoff'

// Sidebar: four groups in work order (today's queues, users, content, controls). The first two
// groups start open; content and controls start closed unless the current screen lives in one.
// No app switcher: one app is managed here, so a one-option select was a dead control.
// Hidden screens (guide, health, entitlements) stay out of the list but search still finds them.
const OPEN_BY_DEFAULT = ['شغل اليوم', 'المستخدمون'] // Arabic source labels; compared through at() below

export default function AdminNavigation({ sidebarCollapsed, hiddenKeys = [], childKeys = [], NAV, NAV_GROUPS, SECTIONS, TAB_ICONS, tab, go, user, role, lang = 'ar', onSignOut }) {
  const at = (ar, values) => adminText(lang, ar, values)
  const [search, setSearch] = useState('')
  const [toggledGroups, setToggledGroups] = useState({})
  const activeGroup = (NAV.find(([key]) => key === tab) || [])[2]
  const sections = SECTIONS || NAV_GROUPS.map(([g, gl]) => [gl, [g]])
  const activeSection = (sections.find(([, ids]) => ids.includes(activeGroup)) || [])[0]
  // A screen reached by search, a link or the command palette must show its own sidebar row:
  // «التحكم» starts closed, so without this the active item was hidden on control screens.
  useEffect(() => {
    if (!activeSection) return
    setToggledGroups(o => (o[activeSection] === false ? { ...o, [activeSection]: true } : o))
  }, [tab, activeSection])
  const scrollRef = useRef(null)
  useEffect(() => {
    const box = scrollRef.current
    const el = box?.querySelector('[data-active="true"]')
    if (box && el) {
      const top = el.offsetTop - box.offsetTop
      if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) {
        box.scrollTop = Math.max(0, top - box.clientHeight / 2)
      }
    }
  }, [tab, toggledGroups])
  const app = readAdminApp()
  const searchId = useId()
  const needle = normalizeSectionSearch(search)
  const canSearchContent = NAV.some(([key]) => key === 'appContent')
  // childKeys are screens that live inside another entry as a tab (the site content is a tab of «الموقع»). They keep
  // their NAV row so the title, group and icon resolve, but the sidebar draws the parent only.
  const listed = NAV.filter(([key]) => !childKeys.includes(key))
  // Same synonyms and normalization as Ctrl-K (sectionSearch.js): one search, two doors.
  const matches = sidebarCollapsed ? listed : listed.filter(([key, label]) => sectionMatches(key, label, search))
  const drawn = matches.filter(([key, , group]) => !hiddenKeys.includes(key) && sections.some(([, ids]) => ids.includes(group)))

  const row = ([k, l, , , badge]) => {
    const Icon = TAB_ICONS[k] || LayoutDashboard
    const on = tab === k
    return (
      <li key={k}>
        <button type="button" title={k==='tickets'&&badge>0?`${l} · ${at('{n} تذكرة مفتوحة في آخر عينة محملة',{n:badge})}`:l} aria-label={l} aria-description={badge > 0 ? (k==='tickets'?at('{n} تذكرة مفتوحة في آخر عينة محملة',{n:badge}):at('العدد: {n}', { n: badge })) : undefined} onClick={() => go(k)} aria-current={on ? 'page' : undefined} data-active={on ? 'true' : undefined} className={sidebarCollapsed ? 'justify-center' : ''}>
          <Icon size={16} aria-hidden="true" className={'shrink-0 ' + (on ? 'text-brand-light' : 'text-white/50')} />
          {!sidebarCollapsed && <span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-5">{l}</span>}
          {!sidebarCollapsed && badge > 0 && <span className="rounded bg-brass px-1.5 py-0.5 text-xs font-bold text-nile rf-num">{badge}</span>}
        </button>
      </li>
    )
  }

  return (
    <nav className="flex h-full flex-col" aria-label={at('أقسام لوحة التحكم')}>
      <div className={'flex items-center gap-2.5 px-4 pb-3 pt-4 '+(sidebarCollapsed?'':'pe-14 lg:pe-4')}>
        <img src={app.icon} alt="" className="h-8 w-8 rounded-lg" />
        {!sidebarCollapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[14px] font-semibold text-white">{at(app.name)}</p>
            <p className="truncate text-xs text-white/50">{at(app.subtitle)}</p>
          </div>
        )}
      </div>
      {!sidebarCollapsed && (
        <form role="search" aria-label={at('بحث في أقسام لوحة التحكم')} className="px-3 pb-3" onSubmit={event => { event.preventDefault(); if (needle && matches.length === 1) go(matches[0][0]) }}>
          <span id={searchId + '-count'} role="status" aria-live="polite" className="sr-only">{needle ? at('عدد الأقسام المطابقة {count}', { count: matches.length }) : ''}</span>
          <label className="sr-only" htmlFor={searchId}>{at('بحث في الأقسام')}</label>
          <div className="flex min-h-11 items-center gap-2 rounded-md border border-white/20 bg-white/[.06] px-2.5 focus-within:border-brand-light">
            <Search size={16} aria-hidden="true" className="shrink-0 text-white/70" />
            <input aria-label={at('ابحث عن قسم…')} onKeyDown={event => {
          if (event.key === 'Escape' && search) {
            event.preventDefault()
            event.stopPropagation()
            setSearch('')
            event.currentTarget.focus()
          }
        }} autoComplete="off" aria-describedby={searchId + '-count'} id={searchId} dir="auto" type="text" inputMode="search" enterKeyHint="go" value={search} onChange={e => setSearch(e.target.value)} placeholder={at('ابحث عن قسم…')} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-white/60" />
            {search && (
              <button type="button" aria-label={at('امسح البحث')} onClick={event => { event.currentTarget.form?.querySelector('input')?.focus(); setSearch('') }} className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white/75 hover:bg-white/10 focus-visible:outline focus-visible:outline-2">
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>
          <div id={searchId + '-count'} role="status" aria-atomic="true">
          {needle && matches.length > 0 && <p className="mt-1.5 text-xs text-white/70">{matches.length === 1 ? at('نتيجة واحدة · Enter للفتح') : at('{count} نتائج', { count: matches.length })}</p>}
        </div>
        </form>
      )}
      {/* The footer (account, sign-out, version) is the next flex child, and the list keeps its own padding at the
          bottom so the last section never ends under it on a short screen. */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-2.5 pb-10 rf-admin-scroll">
        {needle && drawn.length > 0 && matches.length > drawn.length && (
          <ul className="rf-nav-list border-b border-white/15 pb-2">
            {matches.filter(item => !drawn.includes(item)).map(row)}
          </ul>
        )}
        {!drawn.length && (
          <div role="status" className="px-2.5 text-[13px] leading-6 text-white/70">
            {matches.length > 0
              ? <ul className="rf-nav-list">{matches.map(row)}</ul>
              : <p>{at('مفيش أقسام بالاسم ده.')}{canSearchContent ? ' ' + at('جرّب البحث جوه «محتوى التطبيق».') : ''}</p>}
            {canSearchContent && search.trim() && (
              <button type="button" onClick={() => { setPendingContentSearch(search); go('appContent') }} className="mt-2 min-h-11 w-full break-words rounded-lg border border-white/20 bg-white/[.06] px-3 py-2 text-[13px] [overflow-wrap:anywhere] font-bold text-white/85 hover:bg-white/10">
                {at('ابحث في محتوى التطبيق عن «{query}»', { query: search.trim() })}
              </button>
            )}
          </div>
        )}
        {sections.map(([gl, ids]) => {
          const items = drawn.filter(n => ids.includes(n[2]))
          if (!items.length) return null
          // A section holding one screen named after itself would print the same words twice. Show it once.
          const whole = NAV.filter(n => ids.includes(n[2]))
          const selfNamed = whole.length === 1 && whole[0][1] === gl
          const holdsActive = items.some(([k]) => k === tab)
          const expanded = sidebarCollapsed || !!needle || selfNamed || holdsActive || (toggledGroups[gl] ?? (gl === activeSection || at(activeSection || '') === gl || OPEN_BY_DEFAULT.map(at).includes(gl)))
          return (
            <div key={gl}>
              {!sidebarCollapsed && !selfNamed && (
                <button type="button" aria-expanded={expanded} aria-disabled={!!needle || holdsActive} onClick={() => !needle && !holdsActive && setToggledGroups(o => ({ ...o, [gl]: !expanded }))} className="rf-nav-group-head mb-1 flex min-h-11 w-full items-center justify-between gap-2 px-2.5 pt-1 text-start text-[12px] font-bold text-white/55">
                  {gl}
                  <ChevronDown size={14} aria-hidden="true" className={'shrink-0 transition-transform ' + (expanded ? '' : '-rotate-90 rtl:rotate-90')} />
                </button>
              )}
              {expanded && <ul className="rf-nav-list">{items.map(row)}</ul>}
            </div>
          )
        })}
      </div>
      <div className="border-t border-white/10 p-2.5">
        <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
          {!sidebarCollapsed && <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-white">{(user.email || '?')[0].toUpperCase()}</span>}
          {!sidebarCollapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-medium text-white/85" dir="ltr" style={{ textAlign: 'start' }}>{user.email}</p>
              <p className="text-xs text-white/45">{at({ owner: 'المالك', superadmin: 'مدير عام', admin: 'مشرف', moderator: 'مراقب', community_mod: 'مشرف مجتمع' }[role] || role)}</p>
            </div>
          )}
          <button type="button" onClick={onSignOut} title={at('تسجيل الخروج')} aria-label={at('تسجيل الخروج')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-1.5 text-white/50 hover:bg-white/10 hover:text-white sm:min-h-9 sm:min-w-9">
            <LogOut size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  )
}

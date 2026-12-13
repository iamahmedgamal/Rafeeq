import { catalogSearchKey } from '../utils/catalogBrowse'
import { useId, useState } from 'react'
import { LayoutDashboard, LogOut, Search, X } from 'lucide-react'
import { ADMIN_APPS, readAdminApp, saveAdminApp } from './adminApps'
import { setPendingContentSearch } from './contentSearchHandoff'

// The sidebar is a table of contents, not a toolbar: eight groups, one line per screen,
// nothing competing for attention. The active row is a quiet fill plus one accent hairline
// (drawn in index.css), so the section you are in reads at a glance.
export default function AdminNavigation({ sidebarCollapsed, hiddenKeys = [], NAV, NAV_GROUPS, SECTIONS, TAB_ICONS, tab, go, user, role, onSignOut }) {
  const [search,setSearch]=useState('')
  const [openGroups,setOpenGroups]=useState({})
  // A section header is a door, not a label: the section holding the current screen starts open and the rest start
  // closed, so the sidebar opens as eight short lines instead of every tab. A search opens everything it matches.
  const [toggledGroups,setToggledGroups]=useState({})
  const activeGroup=(NAV.find(([key])=>key===tab)||[])[2]
  // Sections are drawn by label, and one section can hold several group ids, so the open-by-default section is the
  // one whose ids include the group of the current screen.
  const activeSection=((SECTIONS||NAV_GROUPS.map(([g,gl])=>[gl,[g]])).find(([,ids])=>ids.includes(activeGroup))||[])[0]
  const [app,setApp]=useState(()=>readAdminApp())
  const appId=useId()
  const searchId=useId()
  const needle=catalogSearchKey(search)
  // The content editors are not sections, so a search for one cannot match here. If this role can open
  // «محتوى التطبيق», the empty state hands the words over instead of ending at a message saying there is nothing.
  const canSearchContent=NAV.some(([key])=>key==='appContent')
  const matches=sidebarCollapsed?NAV:NAV.filter(([key,label])=>catalogSearchKey(label).includes(needle)||key.includes(needle))
  const sections=SECTIONS||NAV_GROUPS.map(([g,gl])=>[gl,[g]])
  // A screen can be searchable without being in a section (the guide is a report, not a section). If the search
  // lands on one of those, offer it as a row instead of claiming there is nothing.
  // A hidden screen keeps its group so every entry still belongs to a drawn section; it is kept out of the list by
  // key, and a search still finds it.
  const drawn=matches.filter(([key, , group])=>!hiddenKeys.includes(key)&&sections.some(([,ids])=>ids.includes(group)))
  // The six screens that are today's work lead the sidebar, once, instead of sitting inside their groups:
  // home, the queues and their doors, and payments. They leave their groups below so nothing prints twice.
  const TODAY_KEYS=['home','queues','tickets','deletions','community','promos']
  const todayItems=needle?[]:TODAY_KEYS.map(k=>drawn.find(([key])=>key===k)).filter(Boolean)
  const restDrawn=drawn.filter(([key])=>!todayItems.some(([k])=>k===key))
  return <nav className="flex h-full flex-col" aria-label="أقسام لوحة التحكم">
    <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
      <img src={app.icon} alt="" className="h-8 w-8 rounded-lg"/>
      {!sidebarCollapsed&&<div className="min-w-0 flex-1 leading-tight"><p className="text-[14px] font-semibold text-white">{app.name}</p><p className="text-xs text-white/50">{app.subtitle}</p></div>}
    </div>
    {!sidebarCollapsed&&<div className="px-3 pb-2.5"><label className="sr-only" htmlFor={appId}>التطبيق</label><select id={appId} value={app.id} onChange={e=>{if(saveAdminApp(e.target.value))setApp(readAdminApp())}} className="w-full rounded-md border border-white/10 bg-white/[.04] px-2 py-1.5 text-xs text-white/85 outline-none">{ADMIN_APPS.map(a=><option key={a.id} value={a.id} disabled={!a.ready} className="text-black">{a.ready?a.name:`${a.name} (قريباً)`}</option>)}</select></div>}
    {!sidebarCollapsed&&<form role="search" aria-label="بحث في أقسام لوحة التحكم" className="px-3 pb-3" onSubmit={event=>{event.preventDefault();if(needle&&matches.length===1)go(matches[0][0])}}>
      <label className="sr-only" htmlFor={searchId}>بحث في الأقسام</label>
      <div className="flex min-h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/[.06] px-2.5 focus-within:border-brand-light">
        <Search size={16} aria-hidden="true" className="shrink-0 text-white/70"/>
        <input id={searchId} dir="auto" type="text" inputMode="search" enterKeyHint="go" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن قسم…" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-white/60"/>
        {search&&<button type="button" aria-label="امسح البحث" onClick={event=>{event.currentTarget.form?.querySelector('input')?.focus();setSearch('')}} className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-white/75 hover:bg-white/10 focus-visible:outline focus-visible:outline-2"><X size={15} aria-hidden="true"/></button>}
      </div>
      {needle&&matches.length>0&&<p role="status" className="mt-1.5 text-xs text-white/70">{matches.length===1?'نتيجة واحدة · Enter للفتح':`${matches.length} نتائج`}</p>}
    </form>}
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-2.5 pb-4 rf-admin-scroll">
      {!drawn.length&&<div role="status" className="px-2.5 text-[13px] leading-6 text-white/70">{matches.length>0?<ul className="rf-nav-list">{matches.map(([k,l])=>{const Icon=TAB_ICONS[k]||LayoutDashboard;return <li key={k}><button type="button" title={l} aria-label={l} onClick={()=>go(k)} aria-current={tab===k?'page':undefined}><Icon size={16} aria-hidden="true" className="shrink-0 text-white/50"/><span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-5">{l}</span></button></li>})}</ul>:<p>مفيش أقسام بالاسم ده.{canSearchContent?' جرّب البحث جوه «محتوى التطبيق».':''}</p>}{canSearchContent&&search.trim()&&<button type="button" onClick={()=>{setPendingContentSearch(search);go('appContent')}} className="mt-1.5 w-full rounded-md border border-white/15 px-2 py-1.5 text-[12px] font-bold text-white/85 hover:bg-white/10">ابحث في محتوى التطبيق عن «{search.trim()}»</button>}</div>}
      {todayItems.length>0&&<div>
        {!sidebarCollapsed&&<p className="mb-1 px-2.5 text-sm font-extrabold">شغل اليوم</p>}
        <ul className="rf-nav-list">{todayItems.map(([k,l,,,badge])=>{const Icon=TAB_ICONS[k]||LayoutDashboard;const on=tab===k;return <li key={k}><button type="button" title={l} aria-label={l} onClick={()=>go(k)} aria-current={on?'page':undefined} className={sidebarCollapsed?'justify-center':''}><Icon size={16} aria-hidden="true" className={'shrink-0 '+(on?'text-brand-light':'text-white/50')}/>{!sidebarCollapsed&&<span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-5">{l}</span>}{!sidebarCollapsed&&badge>0&&<span className="rounded-md bg-brass/90 px-1.5 text-xs font-bold text-nile rf-num">{badge}</span>}</button></li>})}</ul>
      </div>}
      {sections.map(([gl,ids])=>{const items=restDrawn.filter(n=>ids.includes(n[2]));if(!items.length)return null;
        // A section holding one screen named after itself would print the same words twice. Show it once.
        const whole=NAV.filter(n=>ids.includes(n[2]));const selfNamed=whole.length===1&&whole[0][1]===gl;
        // Eight entries at most per group, the rest behind a disclosure that still names the group and the count.
        const open=!!openGroups[gl]||!!needle;const shown=open?items:items.slice(0,8);const rest=items.length-shown.length;
        // Collapsed by default except the section the reader is standing in. A single-screen section named after
        // itself has no header to open, so its one row is always drawn.
        const expanded=sidebarCollapsed||!!needle||selfNamed||(toggledGroups[gl]??(gl===activeSection));
        return <div key={gl}>
        {!sidebarCollapsed&&!selfNamed&&<button type="button" aria-expanded={expanded} onClick={()=>setToggledGroups(o=>({...o,[gl]:!expanded}))} className="rf-nav-group-head mb-1 flex w-full items-center justify-between gap-2 border-t border-white/10 px-2.5 pt-2 text-start text-sm font-extrabold">{gl}<span aria-hidden="true" className="text-xs opacity-70">{expanded?'▾':'▸'}</span></button>}
        {expanded&&<ul className="rf-nav-list">{shown.map(([k,l,,,badge])=>{const Icon=TAB_ICONS[k]||LayoutDashboard;const on=tab===k;return <li key={k}><button type="button" title={l} aria-label={l} onClick={()=>go(k)} aria-current={on?'page':undefined} className={sidebarCollapsed?'justify-center':''}><Icon size={16} aria-hidden="true" className={'shrink-0 '+(on?'text-brand-light':'text-white/50')}/>{!sidebarCollapsed&&<span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-5">{l}</span>}{!sidebarCollapsed&&badge>0&&<span className="rounded-md bg-brass/90 px-1.5 text-xs font-bold text-nile rf-num">{badge}</span>}</button></li>})}</ul>}
        {expanded&&!sidebarCollapsed&&rest>0&&<button type="button" className="rf-nav-more" aria-expanded={open} onClick={()=>setOpenGroups(o=>({...o,[gl]:!o[gl]}))}>{open?'أقل ▲':'باقي القسم ('+rest+') ▼'}</button>}
      </div>})}
    </div>
    <div className="border-t border-white/10 p-2.5">
      <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
        {!sidebarCollapsed&&<span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-white">{(user.email||'?')[0].toUpperCase()}</span>}
        {!sidebarCollapsed&&<div className="min-w-0 flex-1 leading-tight"><p className="truncate text-xs font-medium text-white/85" dir="ltr" style={{textAlign:'start'}}>{user.email}</p><p className="text-xs text-white/45">{{owner:'المالك',superadmin:'مدير عام',admin:'مشرف',moderator:'مراقب',community_mod:'مشرف مجتمع'}[role]||role}</p></div>}
        <button type="button" onClick={onSignOut} title="تسجيل الخروج" aria-label="تسجيل الخروج" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-1.5 text-white/50 hover:bg-white/10 hover:text-white sm:min-h-9 sm:min-w-9"><LogOut size={15}/></button>
      </div>
    </div>
  </nav>
}

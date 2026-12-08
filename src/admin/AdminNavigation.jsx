import { catalogSearchKey } from '../utils/catalogBrowse'
import { useId, useState } from 'react'
import { LayoutDashboard, LogOut } from 'lucide-react'
import { ADMIN_APPS, readAdminApp, saveAdminApp } from './adminApps'
import { setPendingContentSearch } from './contentSearchHandoff'

// The sidebar is a table of contents, not a toolbar: six sections, one line per screen,
// nothing competing for attention. The active row is a quiet fill plus one accent hairline
// (drawn in index.css), so the section you are in reads at a glance.
export default function AdminNavigation({ sidebarCollapsed, NAV, NAV_GROUPS, SECTIONS, TAB_ICONS, tab, go, user, role, onSignOut }) {
  const [search,setSearch]=useState('')
  const [app,setApp]=useState(()=>readAdminApp())
  const appId=useId()
  const searchId=useId()
  const needle=catalogSearchKey(search)
  // The content editors are not sections, so a search for one cannot match here. If this role can open
  // «محتوى التطبيق», the empty state hands the words over instead of ending at a message saying there is nothing.
  const canSearchContent=NAV.some(([key])=>key==='appContent')
  const matches=sidebarCollapsed?NAV:NAV.filter(([key,label])=>catalogSearchKey(label).includes(needle)||key.includes(needle))
  return <nav className="flex h-full flex-col" aria-label="أقسام لوحة التحكم">
    <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
      <img src={app.icon} alt="" className="h-8 w-8 rounded-lg"/>
      {!sidebarCollapsed&&<div className="min-w-0 flex-1 leading-tight"><p className="text-[14px] font-semibold text-white">{app.name}</p><p className="text-xs text-white/50">{app.subtitle}</p></div>}
    </div>
    {!sidebarCollapsed&&<div className="px-3 pb-2.5"><label className="sr-only" htmlFor={appId}>التطبيق</label><select id={appId} value={app.id} onChange={e=>{if(saveAdminApp(e.target.value))setApp(readAdminApp())}} className="w-full rounded-md border border-white/10 bg-white/[.04] px-2 py-1.5 text-xs text-white/85 outline-none">{ADMIN_APPS.map(a=><option key={a.id} value={a.id} disabled={!a.ready} className="text-black">{a.ready?a.name:`${a.name} (قريباً)`}</option>)}</select></div>}
    {!sidebarCollapsed&&<div className="px-3 pb-3"><label className="sr-only" htmlFor={searchId}>بحث في الأقسام</label><input id={searchId} dir="auto" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن قسم…" className="w-full rounded-md border border-white/10 bg-white/[.04] px-2.5 py-1.5 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-white/25"/></div>}
    <div className="flex-1 space-y-5 overflow-y-auto px-2.5 pb-4 rf-admin-scroll">
      {matches.length===0&&<div role="status" className="px-2.5 text-[13px] leading-6 text-white/70"><p>مفيش أقسام بالاسم ده.{canSearchContent?' جرّب البحث جوه «محتوى التطبيق».':''}</p>{canSearchContent&&search.trim()&&<button type="button" onClick={()=>{setPendingContentSearch(search);go('appContent')}} className="mt-1.5 w-full rounded-md border border-white/15 px-2 py-1.5 text-[12px] font-bold text-white/85 hover:bg-white/10">ابحث في محتوى التطبيق عن «{search.trim()}»</button>}</div>}
      {(SECTIONS||NAV_GROUPS.map(([g,gl])=>[gl,[g]])).map(([gl,ids])=>{const items=matches.filter(n=>ids.includes(n[2]));if(!items.length)return null;
        // A section holding one screen named after itself would print the same words twice. Show it once.
        const whole=NAV.filter(n=>ids.includes(n[2]));const selfNamed=whole.length===1&&whole[0][1]===gl;
        return <div key={gl}>
        {!sidebarCollapsed&&!selfNamed&&<p className="mb-1 px-2.5 text-xs font-medium text-white/45">{gl}</p>}
        <ul className="space-y-px">{items.map(([k,l,,,badge])=>{const Icon=TAB_ICONS[k]||LayoutDashboard;const on=tab===k;return <li key={k}><button type="button" title={l} aria-label={l} onClick={()=>go(k)} aria-current={on?'page':undefined} className={'group flex w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors '+(sidebarCollapsed?'justify-center py-2 ':'')+(on?'font-semibold text-white':'text-white/70 hover:text-white')} style={{minHeight:sidebarCollapsed?34:32}}><Icon size={16} className={'shrink-0 '+(on?'text-brand-light':'text-white/45 group-hover:text-white/70')}/>{!sidebarCollapsed&&<span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-5">{l}</span>}{!sidebarCollapsed&&badge>0&&<span className="rounded-md bg-brass/90 px-1.5 text-xs font-bold text-nile rf-num">{badge}</span>}</button></li>})}</ul>
      </div>})}
    </div>
    <div className="border-t border-white/10 p-2.5">
      <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
        {!sidebarCollapsed&&<span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-white">{(user.email||'?')[0].toUpperCase()}</span>}
        {!sidebarCollapsed&&<div className="min-w-0 flex-1 leading-tight"><p className="truncate text-xs font-medium text-white/85" dir="ltr" style={{textAlign:'start'}}>{user.email}</p><p className="text-xs text-white/45">{{owner:'المالك',superadmin:'مدير عام',admin:'مشرف',moderator:'مراقب',community_mod:'مشرف مجتمع'}[role]||role}</p></div>}
        <button type="button" onClick={onSignOut} title="تسجيل الخروج" aria-label="تسجيل الخروج" className="rounded-md p-1.5 text-white/50 hover:bg-white/10 hover:text-white"><LogOut size={15}/></button>
      </div>
    </div>
  </nav>
}

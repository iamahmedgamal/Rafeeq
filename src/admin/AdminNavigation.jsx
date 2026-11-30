import { catalogSearchKey } from '../utils/catalogBrowse'
import { useId, useState } from 'react'
import { LayoutDashboard, LogOut } from 'lucide-react'
import { ADMIN_APPS, readAdminApp, saveAdminApp } from './adminApps'

export default function AdminNavigation({ sidebarCollapsed, NAV, NAV_GROUPS, TAB_ICONS, tab, go, user, role, onSignOut }) {
  const [search,setSearch]=useState('')
  const [app,setApp]=useState(()=>readAdminApp())
  const appId=useId()
  const searchId=useId()
  const needle=catalogSearchKey(search)
  const matches=sidebarCollapsed?NAV:NAV.filter(([key,label])=>catalogSearchKey(label).includes(needle)||key.includes(needle))
  return <nav className="flex h-full flex-col" aria-label="أقسام لوحة التحكم">
    <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
      <img src={app.icon} alt="" className="h-9 w-9 rounded-xl"/>
      {!sidebarCollapsed&&<div className="min-w-0 flex-1 leading-tight"><p className="text-[15px] font-bold text-white">{app.name}</p><p className="text-[11px] text-white/55">{app.subtitle}</p></div>}
    </div>
    {!sidebarCollapsed&&<div className="px-3 pb-3"><label className="sr-only" htmlFor={appId}>التطبيق</label><select id={appId} value={app.id} onChange={e=>{if(saveAdminApp(e.target.value))setApp(readAdminApp())}} className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white">{ADMIN_APPS.map(a=><option key={a.id} value={a.id} disabled={!a.ready} className="text-black">{a.ready?a.name:`${a.name} (قريباً)`}</option>)}</select></div>}
    {!sidebarCollapsed&&<div className="px-3 pb-4"><label className="sr-only" htmlFor={searchId}>بحث في الأقسام</label><input id={searchId} dir="auto" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث عن قسم…" className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/60 focus:outline-white"/></div>}
    <div className="flex-1 space-y-4 overflow-y-auto px-3 pb-4 rf-admin-scroll">
      {matches.length===0&&<p role="status" className="px-2.5 text-sm text-white/75">مفيش أقسام بالاسم ده.</p>}
      {NAV_GROUPS.map(([g,gl])=>{const items=matches.filter(n=>n[2]===g);if(!items.length)return null;return <details key={g} open={sidebarCollapsed||needle||g!=='system'?true:undefined} className="group">
        {!sidebarCollapsed&&<summary className="mb-1 cursor-pointer list-none px-2.5 text-[11px] font-medium text-white/45">{gl}</summary>}
        <ul className="space-y-0.5">{items.map(([k,l,,,badge])=>{const Icon=TAB_ICONS[k]||LayoutDashboard;const on=tab===k;return <li key={k}><button type="button" title={l} aria-label={l} onClick={()=>go(k)} aria-current={on?'page':undefined} className={'group flex w-full items-center gap-2.5 rounded-lg min-h-11 px-2.5 py-2 text-[13px] transition-colors '+(sidebarCollapsed?'justify-center ':'')+(on?'bg-white/12 font-semibold text-white':'text-white/70 hover:bg-white/[.06] hover:text-white')}><Icon size={17} className={'shrink-0 '+(on?'text-brand-light':'')}/>{!sidebarCollapsed&&<span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-5">{l}</span>}{!sidebarCollapsed&&badge>0&&<span className="rounded-md bg-brass px-1.5 text-[11px] font-bold text-nile rf-num">{badge}</span>}</button></li>})}</ul>
      </details>})}
    </div>
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
        {!sidebarCollapsed&&<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-white">{(user.email||'?')[0].toUpperCase()}</span>}
        {!sidebarCollapsed&&<div className="min-w-0 flex-1 leading-tight"><p className="truncate text-xs font-semibold text-white" dir="ltr" style={{textAlign:'start'}}>{user.email}</p><p className="text-[11px] text-white/50">{{owner:'المالك',superadmin:'مدير عام',admin:'مشرف',moderator:'مراقب',community_mod:'مشرف مجتمع'}[role]||role}</p></div>}
        <button type="button" onClick={onSignOut} title="تسجيل الخروج" aria-label="تسجيل الخروج" className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"><LogOut size={16}/></button>
      </div>
    </div>
  </nav>
}

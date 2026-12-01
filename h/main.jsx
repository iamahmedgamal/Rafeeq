import '../src/index.css'
import React from 'react'
import {createRoot} from 'react-dom/client'
import SuperApp, {__Services} from '../src/App'
import VisaGuide from '../src/components/VisaGuide'
import Schools from '../src/components/Schools'
import Transit from '../src/components/Transit'
import Family from '../src/components/Family'
import Worship from '../src/components/Worship'
import AiAssistant from '../src/components/AiAssistant'
import AvatarSvg from '../src/components/AvatarSvg'
import BillCalculator from '../src/components/BillCalculator'
import OfficialSources from '../src/components/OfficialSources'
import AdminNavigation from '../src/admin/AdminNavigation'
import AdminServices from '../src/admin/AdminServices'
import AdminRadar from '../src/AdminRadar'
import {AVATARS,AVATAR_FRAMES,APP_THEMES} from '../src/utils/communityProfile'
const q=new URLSearchParams(location.search),p=q.get('p')||'worship',dark=q.get('dark')==='1'
document.documentElement.classList.toggle('dark',dark)
document.documentElement.dataset.theme=q.get('theme')||'classic'
document.documentElement.classList.add('rf-app-on')
window.reviewMeta={avatars:AVATARS.length,frames:AVATAR_FRAMES.length,themes:APP_THEMES.length}
const nav=[['home','نظرة عامة','today'],['users','المستخدمون','people'],['tickets','الدعم الفني','community',true,4],['community','المجتمع','community'],['services','الخدمات الحكومية','content'],['radar','الرادار واستخراج البيانات','content'],['staff','المشرفون والصلاحيات','system']]
const groups=[['today','النهارده'],['people','الناس'],['community','المجتمع والدعم'],['content','المحتوى'],['system','النظام']]
createRoot(document.getElementById('root')).render(<main className={'min-h-screen bg-paper text-ink dark:bg-night dark:text-line '+(p==='nav'?'':'p-3')}>
{p==='svc'&&<__Services initialId={q.get('id')}/>}{p==='app'&&<SuperApp theme={dark?'dark':'light'} setTheme={()=>{}}/>}
{p==='visa'&&<VisaGuide/>}{p==='schools'&&<Schools/>}{p==='transit'&&<Transit/>}{p==='family'&&<Family/>}
{p==='worship'&&<Worship initialSub="quran"/>}
{p==='ai'&&<AiAssistant tab="services"/>}
{p==='bills'&&<BillCalculator/>}
{p==='sources'&&<OfficialSources onClose={()=>{}}/>}
{p==='avatars'&&<div className="space-y-6">{AVATAR_FRAMES.map(f=><section key={f.id}><h2 className="mb-3 text-sm">{f.label} ({f.id})</h2><div className="grid grid-cols-5 gap-x-2 gap-y-5">{AVATARS.map(a=><div key={a.id} className="flex flex-col items-center gap-1"><AvatarSvg avatarId={a.id} frameId={f.id}/><small className="text-[9px]">{a.label}</small></div>)}</div></section>)}</div>}
{p==='nav'&&<div className="h-screen w-72 bg-nile"><AdminNavigation NAV={nav} NAV_GROUPS={groups} TAB_ICONS={{}} tab="tickets" go={()=>{}} user={{email:'review@example.invalid'}} role="owner" onSignOut={()=>{}}/></div>}
{p==='services'&&<AdminServices canEdit={false}/>}
{p==='radar'&&<AdminRadar canPublishFamily={false} canPublishTips={false}/>}
</main>)

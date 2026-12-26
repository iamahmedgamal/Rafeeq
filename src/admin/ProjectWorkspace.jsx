import {useEffect,useState} from 'react'
import {ArrowLeft,ArrowRight,ChevronDown,ExternalLink,LockKeyhole,LogOut,Settings2} from 'lucide-react'
import {DEFAULT_PROJECT,projectAccess,projectForPath,visibleProjects} from './projectRegistry'
import './projectWorkspace.css'

const words=(lang,ar,en)=>lang==='en'?en:ar
export function ProjectSelector({project=DEFAULT_PROJECT,session,lang='ar',navigate}){
 const projects=visibleProjects(session)
 if(!projects.length)return null
 return <div className="project-selector"><label htmlFor="active-admin-project">{words(lang,'المشروع','Project')}</label><div className="project-select-control"><select id="active-admin-project" aria-label={words(lang,'اختار المشروع','Choose project')} value={project.id} onChange={event=>{const selected=projects.find(item=>item.id===event.target.value);if(selected&&selected!==project)navigate(selected.path)}}>{projects.map(item=><option key={item.id} value={item.id}>{lang==='en'?item.name:item.ar}</option>)}</select><ChevronDown aria-hidden="true" size={16}/></div></div>
}
export default function ProjectWorkspace({session,pathname,lang='ar',setLang,signIn,signOut,retry,navigate,renderRafeeq,fixture=false}){
 const project=projectForPath(pathname)
 const access=projectAccess(session,project)
 const [opened,setOpened]=useState(false)
 const [loginState,setLoginState]=useState('idle')
 const login=async()=>{setLoginState('busy');try{await signIn();setLoginState('idle')}catch{setLoginState('error')}}
 const tr=(ar,en)=>words(lang,ar,en)
 useEffect(()=>{
  const previous={lang:document.documentElement.lang,dir:document.documentElement.dir}
  document.documentElement.lang=lang==='en'?'en':'ar'
  document.documentElement.dir=lang==='en'?'ltr':'rtl'
  return()=>{document.documentElement.lang=previous.lang;document.documentElement.dir=previous.dir}
 },[lang])
 useEffect(()=>{const previous=document.title;document.title=(project?.name||'Projects')+' | Administration';return()=>{document.title=previous}},[project])
 // An actual existing dashboard is only mounted in the review lab after the owner chooses
 // to perform its existing startup reads. This is not the final production navigation behavior.
 if(access==='rafeeq'&&opened)return renderRafeeq(()=>setOpened(false))
 const back=lang==='en'?ArrowLeft:ArrowRight
 const Back=back
 const authorized=access==='rafeeq'||access==='unconnected'
 return <div className="project-workspace" dir={lang==='en'?'ltr':'rtl'} lang={lang==='en'?'en':'ar'}>
 <header className="project-header"><div className="project-header-title"><span className="project-mark" aria-hidden="true"><Settings2 size={19}/></span><div><strong>{tr('إدارة المشاريع','Projects administration')}</strong><small>{tr('مراجعة داخلية','Internal review')}</small></div></div>
 {authorized&&<ProjectSelector project={project} session={session} lang={lang} navigate={navigate}/>}
 <div className="project-header-actions"><button type="button" onClick={()=>setLang(lang==='en'?'ar':'en')} className="project-quiet" aria-label={tr('Switch to English','التبديل للعربية')}>{lang==='en'?'العربية':'English'}</button>{session?.user&&<button type="button" onClick={signOut} className="project-quiet"><LogOut aria-hidden="true" size={17}/><span>{tr('خروج','Sign out')}</span></button>}</div></header>
 <main className="project-main">
 {fixture&&<p className="project-fixture-note">{tr('معاينة محلية بحساب تجريبي، من غير اتصال بخدمات حقيقية.','Local review with a test session; no live service connection.')}</p>}
 {access==='loading'?<section className="project-message" role="status"><h1>{tr('جاري التحقق من الصلاحيات','Checking access')}</h1><p>{tr('مش بنقرأ بيانات المشاريع قبل التحقق.','Project data is never read before verification.')}</p></section>:
 access==='error'?<section className="project-message" role="alert"><h1>{tr('تعذر التحقق من الصلاحيات','Access verification failed')}</h1><button type="button" className="project-primary" onClick={retry}>{tr('حاول تاني','Try again')}</button></section>:
 access==='sign-in'?<section className="project-message"><LockKeyhole aria-hidden="true"/><h1>{tr('لوحات الإدارة','Administration')}</h1><p>{tr('سجّل الدخول بالحساب المصرح له.','Sign in with an authorized account.')}</p><button type="button" className="project-primary" disabled={loginState==='busy'} onClick={login}>{loginState==='busy'?tr('جاري الدخول…','Signing in…'):tr('تسجيل الدخول بجوجل','Sign in with Google')}</button>{loginState==='error'&&<p role="alert">{tr('تعذر تسجيل الدخول. حاول تاني.','Sign-in failed. Try again.')}</p>}</section>:
 access==='denied'||access==='not-found'?<section className="project-message" role="alert"><LockKeyhole aria-hidden="true"/><h1>{access==='denied'?tr('المشروع غير متاح لحسابك','Project unavailable to this account'):tr('المشروع غير موجود','Project not found')}</h1><p>{tr('مفيش بيانات اتطلبت من أي مشروع.','No project data was requested.')}</p><button type="button" className="project-primary" onClick={()=>navigate('/rafeeq')}><Back size={17}/>{tr('الرجوع لرفيق','Return to Rafeeq')}</button></section>:
 <>
 <div className="project-crumb">{tr('المشاريع','Projects')} <span aria-hidden="true">/</span> <span>{lang==='en'?project.name:project.ar}</span></div>
 <div className="project-heading"><div>{project.id==='rafeeq'&&<img src="/icon.svg" width="50" height="50" alt=""/>}<h1>{lang==='en'?project.name:project.ar}</h1><p>{lang==='en'?project.description:project.descriptionAr}</p></div><span className={'project-state '+(project.connected?'project-state-ready':'')}>{project.connected?tr('لوحة حالية','Existing dashboard'):tr('لسه مش متصل','Not connected')}</span></div>
 {access==='rafeeq'?<section className="project-entry"><div><div className="project-kicker">{tr('رفيق · لوحة الإدارة','Rafeeq · Administration')}</div><h2>{tr('لوحة تحكم رفيق الحالية','Existing Rafeeq dashboard')}</h2><p>{tr('نفس التصميم والأقسام والصلاحيات. في المعاينة دي فتح اللوحة خطوة صريحة لأن اللوحة الحالية بتقرأ بعض المصادر عند دخولها.','Same design, screens and permissions. This review opens the existing dashboard explicitly because its current startup reads some sources.')}</p></div><button className="project-primary" type="button" onClick={()=>setOpened(true)}>{tr('فتح لوحة رفيق','Open Rafeeq dashboard')}<ExternalLink size={17}/></button></section>:
 <section className="project-entry"><div><div className="project-kicker">{tr('حالة الربط','Connection status')}</div><h2>{tr('مساحة مستقلة للمشروع','Independent project workspace')}</h2><p>{tr('الرابط جاهز، لكن لوحة المشروع نفسها ومصادر بياناتها وصلاحياتها مش متوصلة هنا. مش هنعرض أرقام تجريبية أو ننقل صلاحيات رفيق للمشروع.','The route is ready, but this project’s own dashboard, data sources and permissions are not connected here. No test figures or Rafeeq permissions are transferred.')}</p></div><div className="project-lock"><LockKeyhole size={22} aria-hidden="true"/>{tr('ربط آمن مطلوب','Secure connection required')}</div></section>}
 <section className="project-sections"><h2>{access==='rafeeq'?tr('الدخول للعمل','Workspace access'):tr('أقسام مقترحة للربط لاحقاً','Proposed integration areas')}</h2><ul>{(lang==='en'?project.sections:project.sectionsAr).map(section=><li key={section}><span>{section}</span><small>{project.connected?tr('متاحة في اللوحة','Available in dashboard'):tr('غير متصل','Not connected')}</small></li>)}</ul></section>
 </>}
 </main><footer>{tr('كل مشروع يحتفظ ببياناته وصلاحياته بشكل مستقل.','Each project retains independent data and permissions.')}</footer></div>
}

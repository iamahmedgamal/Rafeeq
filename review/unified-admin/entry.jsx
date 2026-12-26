// Local review only. Not imported by the production entry. No Firebase or other project data.
import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/alexandria/arabic-400.css'
import '@fontsource/alexandria/arabic-700.css'
import '@fontsource/alexandria/latin-400.css'
import '@fontsource/alexandria/latin-700.css'
import ProjectWorkspace from '../../src/admin/ProjectWorkspace'
import './fixture.css'
const search=new URLSearchParams(location.search)
const role=search.get('session')||'owner'
const session=role==='guest'?{}:role==='offline'?{error:'offline'}:role==='loading'?{loading:true}:{user:{uid:'synthetic-fixture',emailVerified:true},role,perms:{}}
function Fixture(){
 const [lang,setLang]=useState(()=>sessionStorage.getItem('fixture-language')||'ar')
 const navigate=path=>location.assign(path+location.search)
 return <ProjectWorkspace fixture session={session} pathname={location.pathname} lang={lang} setLang={value=>{sessionStorage.setItem('fixture-language',value);setLang(value)}} signIn={()=>{}} signOut={()=>location.assign('/?session=guest')} retry={()=>location.reload()} navigate={navigate}
 renderRafeeq={close=><main className="fixture-original"><h1>{lang==='en'?'Existing Rafeeq dashboard mount boundary':'نقطة فتح لوحة رفيق الحالية'}</h1><p>{lang==='en'?'Local fixture: real Firebase dashboard deliberately not mounted.':'اختبار محلي: لم يتم تشغيل لوحة Firebase الحقيقية.'}</p><button onClick={close}>{lang==='en'?'Close':'رجوع'}</button></main>}/>
}
createRoot(document.getElementById('root')).render(<Fixture/>)

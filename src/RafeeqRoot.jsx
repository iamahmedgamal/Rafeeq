import { lazy, Suspense, useEffect, useState } from 'react'
import { useAuthRole } from './adminAuth'
import ErrorBoundary from './components/ui/ErrorBoundary'
import SiteLanding from './site/SiteLanding'

const AndroidApp = lazy(() => import('./App'))
const Admin = lazy(() => import('./Admin'))

function useTheme(){
  const [theme,setTheme]=useState(readTheme()||'light')
  useEffect(()=>{
    const mq=window.matchMedia?.('(prefers-color-scheme: dark)')
    const apply=()=>{
      const dark=theme==='dark'||theme==='amoled'||(theme==='system'&&!!mq?.matches)
      const root=document.documentElement
      root.classList.toggle('dark',dark)
      root.classList.toggle('amoled',theme==='amoled')
      // status bar / browser chrome follows the surface
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='amoled'?'#000000':dark?'#091D20':'#F4F7F5')
    }
    apply();try{localStorage.setItem('theme',theme)}catch{}
    if(theme==='system'&&mq){mq.addEventListener?.('change',apply);return()=>mq.removeEventListener?.('change',apply)}
  },[theme])
  return {theme,setTheme}
}

function readTheme() {
  try { return localStorage.getItem('theme') } catch { return null }
}

function LoadingScreen({ admin = false }) {
  return <p role="status" dir="rtl" className="p-8 text-center text-sm">{admin ? 'جاري تحميل لوحة الإدارة…' : 'جاري فتح رفيق…'}</p>
}

function Landing(props) {
  return <SiteLanding {...props}/>
}

function AppPreview({ theme, setTheme }) {
  const { role, loading } = useAuthRole()
  if (loading) return <LoadingScreen/>
  if (role) return <AndroidApp theme={theme} setTheme={setTheme}/>
  return <Landing theme={theme} setTheme={setTheme}/>
}

export default function RafeeqRoot() {
  const [hash, setHash] = useState(location.hash)
  const { theme, setTheme } = useTheme()
  useEffect(() => {
    const update = () => setHash(location.hash)
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  const admin = hash === '#admin'
  const native = window.Capacitor?.isNativePlatform?.()
  const preview = new URLSearchParams(location.search).get('admin_preview') === '1'
  if (!admin && !native && !preview) return <Landing theme={theme} setTheme={setTheme}/>
  return <ErrorBoundary>
    <Suspense fallback={<LoadingScreen admin={admin}/>}>
      {admin ? <Admin/> : native ? <AndroidApp theme={theme} setTheme={setTheme}/> : <AppPreview theme={theme} setTheme={setTheme}/>}
    </Suspense>
  </ErrorBoundary>
}

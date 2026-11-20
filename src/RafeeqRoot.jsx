import { lazy, Suspense, useEffect, useState } from 'react'
import { useAuthRole } from './adminAuth'
import ErrorBoundary from './components/ui/ErrorBoundary'
import { usePublishedConfig } from './utils/publishedConfig'
import { liveConfiguration, liveSection } from './utils/liveControl'
import SiteLanding from './site/SiteLanding'

const AndroidApp = lazy(() => import('./App'))
const CardsGallery = lazy(() => import('./components/CardsGallery'))
const ProductsDirectory = lazy(() => import('./components/ProductsDirectory'))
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

function PublicDirectoryPage({kind, initialId = ''}) {
  const config = usePublishedConfig('liveControl', liveConfiguration)
  const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ar'
  const section = liveSection(config, kind, lang)
  const en = lang === 'en'
  return <main className="mx-auto max-w-3xl space-y-4 px-4 py-6" dir={en?'ltr':'rtl'} lang={lang}>
    <nav className="flex justify-between gap-2 text-sm font-bold text-brand dark:text-mint">
      <a href="/">{en?'Rafeeq home':'رئيسية رفيق'}</a>
      <a href={(kind==='cards'?'?card='+encodeURIComponent(initialId):'?directory=products')+'&lang='+ (en?'ar':'en')}>{en?'عربي':'English'}</a>
    </nav>
    {section.state==='active'?(kind==='cards'?<CardsGallery lang={lang} title={section.title} initialId={initialId}/>:<ProductsDirectory lang={lang} title={section.title}/>):<p role="status">
      {section.state==='maintenance'?(section.message||(en?'This section is under maintenance.':'القسم تحت الصيانة.')):(en?'Section unavailable.':'القسم غير متاح.')}
    </p>}
  </main>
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
  if (!admin && !native && !preview) {
    const params=new URLSearchParams(location.search)
    if (params.get('directory')==='products'||params.has('card')) {
      const kind=params.has('card')?'cards':'products'
      return <Suspense fallback={<LoadingScreen/>}><PublicDirectoryPage kind={kind} initialId={params.get('card')||''}/></Suspense>
    }
    return <Landing theme={theme} setTheme={setTheme}/>
  }
  return <ErrorBoundary>
    <Suspense fallback={<LoadingScreen admin={admin}/>}>
      {admin ? <Admin/> : native ? <AndroidApp theme={theme} setTheme={setTheme}/> : <AppPreview theme={theme} setTheme={setTheme}/>}
    </Suspense>
  </ErrorBoundary>
}

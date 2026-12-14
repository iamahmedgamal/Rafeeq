import { lazy, Suspense, useEffect, useState } from 'react'
import RoleSourceError from './components/ui/RoleSourceError'
import { useAuthRole } from './adminAuth'
import ErrorBoundary from './components/ui/ErrorBoundary'
import { usePublishedConfig } from './utils/publishedConfig'
import { liveConfiguration, liveSection } from './utils/liveControl'
import SiteLanding from './site/SiteLanding'
import { isPanelHost, adminGate, PANEL_OFFICIAL_ORIGIN } from './utils/panelHosts'
import { isLocalHost } from './previewReadonly'

// Public landing-only build: the app, dashboard and directory chunks (and the data tables they import) are not built at all.
const PANEL = typeof location !== 'undefined' && isPanelHost(location.hostname)
const LANDING_ONLY = import.meta.env.VITE_LANDING_ONLY === '1'
const AndroidApp = LANDING_ONLY ? null : lazy(() => import('./App'))
const CardsGallery = LANDING_ONLY ? null : lazy(() => import('./components/CardsGallery'))
const ProductsDirectory = LANDING_ONLY ? null : lazy(() => import('./components/ProductsDirectory'))
const PLAY_BUILD = import.meta.env.VITE_PLAY_BUILD === '1'
const Admin = LANDING_ONLY || PLAY_BUILD ? null : lazy(() => import('./Admin'))

// The admin preview shows the app as a user first sees it: the app's own default (light since 9 Dec), never the
// dashboard's saved theme. It also never writes the shared 'theme' key, or opening the preview would change the dashboard.
const isAdminPreview=()=>{try{return new URLSearchParams(location.search).get('admin_preview')==='1'}catch{return false}}
// Ahmed, 9 Dec (17:11 video): the app is white now. The first run used to come up dark, and the Nov 30 default
// followed the phone, so a phone in dark mode turned the intro, the notifications and the assistant sheet dark
// green. The default is light.
// 10 Dec, main: «شيل فاتح/غامق/تلقائي وسيب فاتح بس» - one setting in one place. The mode picker is gone from the
// first-run sheet and from «حسابي», so a stored dark is no longer someone's live choice: it would strand them in a
// mode they cannot leave. It goes light once, under its own key, next to the old auto default.
const LIGHT_DEFAULT_KEY='rfq_light_default_2026_12_09'
const LIGHT_ONLY_KEY='rfq_light_only_2026_12_10'
function firstRunTheme(){
  if(isAdminPreview())return 'light'
  const saved=readTheme()
  try{
    // One pass over a phone that already has a theme: 'system' was the old default, not a choice, so it goes
    // light with the default it came from. Nothing else is rewritten, and the pass never runs twice.
    if(saved&&!localStorage.getItem(LIGHT_DEFAULT_KEY)){
      localStorage.setItem(LIGHT_DEFAULT_KEY,'1')
      if(saved==='system'){localStorage.setItem('theme','light');return 'light'}
    }
    if(saved&&saved!=='light'&&!localStorage.getItem(LIGHT_ONLY_KEY)){
      localStorage.setItem(LIGHT_ONLY_KEY,'1')
      localStorage.setItem('theme','light')
      return 'light'
    }
  }catch{}
  if(saved)return saved
  try{if(!localStorage.getItem('rfq_theme_intro_done'))localStorage.setItem('rfq_theme_intro_pending','1')}catch{}
  return 'light'
}
function useTheme(){
  const [theme,setTheme]=useState(firstRunTheme)
  useEffect(()=>{
    const mq=window.matchMedia?.('(prefers-color-scheme: dark)')
    const apply=()=>{
      const dark=theme==='dark'||theme==='amoled'||(theme==='system'&&!!mq?.matches)
      const root=document.documentElement
      root.classList.toggle('dark',dark)
      root.classList.toggle('amoled',theme==='amoled')
      // status bar / browser chrome follows the surface
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',document.querySelector('.rs-site')?'#061418':theme==='amoled'?'#000000':dark?'#091D20':'#F4F7F5')
    }
    apply();if(!isAdminPreview()){try{localStorage.setItem('theme',theme)}catch{}}
    if(theme==='system'&&mq){mq.addEventListener?.('change',apply);return()=>mq.removeEventListener?.('change',apply)}
  },[theme])
  return {theme,setTheme}
}

function readTheme() {
  try { return localStorage.getItem('theme') } catch { return null }
}

function LoadingScreen({ admin = false, inline = false }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000)
    return () => clearTimeout(timer)
  }, [])
  // The theme class lands in an effect after the first paint, so the loader reads the saved theme itself
  // instead of waiting for it: a dark-mode user must not get a white flash before the first screen.
  const savedTheme = readTheme()
  // 9 Dec: with no saved theme the loader is white too, so the first paint and the app agree.
  const dark = savedTheme === 'dark' || savedTheme === 'amoled' ? true : savedTheme === 'light' ? false : savedTheme ? !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches : false
  // Inline: a chunk loading inside a screen that already painted gets one line and a small mark,
  // never the viewport, so opening a lazy screen does not look like the app restarting.
  if (inline) return <div role="status" dir="rtl" className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center" style={{ color: dark ? '#94a3b8' : '#64748b' }}>
    <img src="/icon.svg" alt="" width="24" height="24" className="h-6 w-6"/>
    <p className="text-sm">{admin ? 'جاري تحميل لوحة الإدارة…' : 'جاري فتح رفيق…'}</p>
    {slow && !admin && <p className="text-xs" style={{ color: dark ? '#64748b' : '#94a3b8' }}>لسه بنفتح رفيق… ممكن تكون الشبكة بطيئة.</p>}
  </div>
  return <div role="status" dir="rtl" className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center" style={{ background: dark ? '#091D20' : '#F4F7F5' }}>
    <style>{'@keyframes rf-open-sweep{0%{transform:translateX(-120%)}100%{transform:translateX(120%)}}'}</style>
    <img src="/icon.svg" alt="" width="64" height="64" className="h-16 w-16"/>
    <span aria-hidden="true" className="block h-[3px] w-24 overflow-hidden rounded-full" style={{ background: dark ? 'rgba(255,255,255,0.15)' : 'rgba(18,63,70,0.15)' }}>
      <span className="block h-full w-1/2 rounded-full" style={{ background: dark ? '#BDE5D9' : '#123F46', animation: 'rf-open-sweep 1.4s ease-in-out infinite' }} />
    </span>
    <p className="text-sm" style={{ color: dark ? '#94a3b8' : '#64748b' }}>{admin ? 'جاري تحميل لوحة الإدارة…' : 'جاري فتح رفيق…'}</p>
    {slow && !admin && <p className="text-xs" style={{ color: dark ? '#64748b' : '#94a3b8' }}>لسه بنفتح رفيق… ممكن تكون الشبكة بطيئة.</p>}
  </div>
}

function Landing(props) {
  return <SiteLanding {...props}/>
}

function AppPreview({ theme, setTheme }) {
  const { role, loading, error, retry } = useAuthRole()
  if (loading) return <LoadingScreen/>
  if (error) return <RoleSourceError retry={retry}/>
  if (role) return <AndroidApp theme={theme} setTheme={setTheme}/>
  return <main dir="rtl" lang="ar" className="p-8 text-center text-sm"><p className="font-bold">معاينة التطبيق للمشرفين فقط.</p><p className="mt-2">سجّل الدخول إلى لوحة الإدارة أولاً ثم افتح المعاينة من داخلها.</p><a className="mt-4 inline-block font-bold underline" href="/">لوحة الإدارة</a></main>
}

function PublicDirectoryPage({kind, initialId = ''}) {
  const config = usePublishedConfig('liveControl', liveConfiguration)
  const section = liveSection(config, kind)
  return <main className="mx-auto max-w-3xl space-y-4 px-4 py-6" dir="rtl" lang="ar">
    <nav className="text-sm font-bold text-brand dark:text-mint"><a href="/">رئيسية رفيق</a></nav>
    {section.state==='active'?(kind==='cards'?<CardsGallery title={section.title} initialId={initialId}/>:<ProductsDirectory title={section.title}/>):<p role="status">
      {section.state==='maintenance'?(section.message||'القسم تحت الصيانة.'):'القسم غير متاح.'}
    </p>}
  </main>
}

// The console is refused on a host that cannot write, so this page is a signpost rather than a console that looks
// broken. Ahmed may have the old '#admin' route bookmarked; the link is what he needs, not a silent redirect.
function AdminWrongHost() {
  return (
    <main dir="rtl" className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-lg font-extrabold">لوحة التحكم مش من هنا</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">افتحها من دومين اللوحة، والكتابة فيه شغالة.</p>
      <a href={PANEL_OFFICIAL_ORIGIN} className="rounded-md bg-brand px-4 py-2 text-sm font-bold text-white">افتح لوحة التحكم من ijimmy.pages.dev</a>
    </main>
  )
}

export default function RafeeqRoot() {
  const [hash, setHash] = useState(location.hash)
  const { theme, setTheme } = useTheme()
  useEffect(() => {
    const update = () => setHash(location.hash)
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  const native = window.Capacitor?.isNativePlatform?.()
  const preview = new URLSearchParams(location.search).get('admin_preview') === '1'
  const gate = adminGate({ hash, hostname: location.hostname, playBuild: PLAY_BUILD, adminPreview: preview, localHost: isLocalHost(location.hostname) })
  const admin = gate === 'console'
  if (gate === 'wrong-host') return <AdminWrongHost/>
  if (LANDING_ONLY) return <Landing theme={theme} setTheme={setTheme}/>
  if (!admin && !native && !preview) {
    const params=new URLSearchParams(location.search)
    if (params.get('directory')==='products'||params.has('card')) {
      const kind=params.has('card')?'cards':'products'
      return <Suspense fallback={<LoadingScreen inline/>}><PublicDirectoryPage kind={kind} initialId={params.get('card')||''}/></Suspense>
    }
    return <Landing theme={theme} setTheme={setTheme}/>
  }
  return <ErrorBoundary>
    <Suspense fallback={<LoadingScreen admin={admin}/>}>
      {admin && Admin ? <Admin/> : native ? <AndroidApp theme={theme} setTheme={setTheme}/> : <AppPreview theme={theme} setTheme={setTheme}/>}
    </Suspense>
  </ErrorBoundary>
}

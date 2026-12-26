import { englishUiText } from './utils/englishUiText.js'
import { lazy, Suspense, useEffect, useState } from 'react'
import RoleSourceError from './components/ui/RoleSourceError'
import { useAuthRole } from './adminAuth'
import { getSavedLang } from './utils/i18nData.js'
import ErrorBoundary from './components/ui/ErrorBoundary'
import { usePublishedConfig } from './utils/publishedConfig'
import { liveConfiguration, liveSection } from './utils/liveControl'
import SiteLanding from './site/SiteLanding'
import { isPanelHost, adminGate, PANEL_OFFICIAL_ORIGIN } from './utils/panelHosts'
import { isLocalHost } from './previewReadonly'
import { hasProjectPath } from './admin/projectRegistry'

// Public landing-only build: the app, dashboard and directory chunks (and the data tables they import) are not built at all.
const PANEL = typeof location !== 'undefined' && isPanelHost(location.hostname)
const LANDING_ONLY = import.meta.env.VITE_LANDING_ONLY === '1'
const AndroidApp = LANDING_ONLY ? null : lazy(() => import('./App'))
const CardsGallery = LANDING_ONLY ? null : lazy(() => import('./components/CardsGallery'))
const ProductsDirectory = LANDING_ONLY ? null : lazy(() => import('./components/ProductsDirectory'))
const PLAY_BUILD = import.meta.env.VITE_PLAY_BUILD === '1'
const Admin = LANDING_ONLY || PLAY_BUILD ? null : lazy(() => import('./Admin'))

// The admin preview shows the app as a user first sees it: the app's own default (light), never the
// dashboard's saved theme. It also never writes the shared 'theme' key, or opening the preview would change the dashboard.
const isAdminPreview=()=>{try{return new URLSearchParams(location.search).get('admin_preview')==='1'}catch{return false}}
// Ahmed, 9 Dec (17:11 video): the app is white now. The first run used to come up dark, and the Nov 30 default
// followed the phone, so a phone in dark mode turned the intro, the notifications and the assistant sheet dark
// green. The default is light.
// 16 Dec: the modes are back on the owner's word, so there is no one-way pass any more. A stored 'dark', 'amoled' or
// 'system' is what the app runs with, and a phone with nothing stored still starts light.
function firstRunTheme(){
  if(isAdminPreview())return 'light'
  // 16 Dec: the two one-way migrations are gone. Each of them rewrote a stored choice to light, and the owner wants
  // the choice back, so a saved 'dark', 'amoled' or 'system' is now what the app runs with. Nothing is rewritten
  // here: a phone keeps the value it already has, and a phone with no value still starts light.
  const saved=readTheme()
  if(saved)return saved
  try{if(!localStorage.getItem('rfq_theme_intro_done'))localStorage.setItem('rfq_theme_intro_pending','1')}catch{}
  // 16 Dec, Muse on the owner's own words: the light page is the default, fixed to Porcelain, and dark is a choice.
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
  // Muse 17 Dec: the loader and the admin gate printed Arabic in English mode. The saved language is read
  // here the same way the theme is — before the first paint, because there is no provider above this screen.
  const en = getSavedLang() === 'en'
  const openLine = admin ? (en ? 'Loading the dashboard…' : 'جاري تحميل لوحة الإدارة…') : (en ? 'Opening Rafeeq…' : 'جاري فتح رفيق…')
  const slowLine = en ? 'Still opening Rafeeq… the network may be slow.' : 'لسه بنفتح رفيق… ممكن تكون الشبكة بطيئة.'
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000)
    return () => clearTimeout(timer)
  }, [])
  // The theme class lands in an effect after the first paint, so the loader reads the saved theme itself
  // instead of waiting for it: a dark-mode user must not get a white flash before the first screen.
  const savedTheme = readTheme()
  // 16 Dec: the app's default is the light Porcelain page, so a phone with no saved theme gets the light loader and the
  // device setting is never consulted for it. A saved 'dark' or 'amoled' gets the dark loader, and a saved 'system'
  // follows the phone.
  const dark = savedTheme === 'dark' || savedTheme === 'amoled' ? true : savedTheme === 'system' ? !!window.matchMedia?.('(prefers-color-scheme: dark)')?.matches : false
  // Inline: a chunk loading inside a screen that already painted gets one line and a small mark,
  // never the viewport, so opening a lazy screen does not look like the app restarting.
  if (inline) return <div role="status" dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'} className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center" style={{ color: dark ? '#8fa8ac' : '#5e787d' }}>
    <img src="/icon.svg" alt="" width="24" height="24" className="h-6 w-6"/>
    <p className="text-sm">{openLine}</p>
    {slow && !admin && <p className="text-xs" style={{ color: dark ? '#5e787d' : '#8fa8ac' }}>{slowLine}</p>}
  </div>
  return <div role="status" dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'} className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center" style={{ background: dark ? '#091D20' : '#F4F7F5' }}>
    <style>{'@keyframes rf-open-sweep{0%{transform:translateX(-120%)}100%{transform:translateX(120%)}}'}</style>
    <img src="/icon.svg" alt="" width="64" height="64" className="h-16 w-16"/>
    <span aria-hidden="true" className="block h-[3px] w-24 overflow-hidden rounded-full" style={{ background: dark ? 'rgba(255,255,255,0.15)' : 'rgba(18,63,70,0.15)' }}>
      <span className="block h-full w-1/2 rounded-full" style={{ background: dark ? '#BDE5D9' : '#123F46', animation: 'rf-open-sweep 1.4s ease-in-out infinite' }} />
    </span>
    <p className="text-sm" style={{ color: dark ? '#8fa8ac' : '#5e787d' }}>{openLine}</p>
    {slow && !admin && <p className="text-xs" style={{ color: dark ? '#5e787d' : '#8fa8ac' }}>{slowLine}</p>}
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
  const en = getSavedLang() === 'en'
  return <main dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'} className="p-8 text-center text-sm"><p className="font-bold">{en ? 'The app preview is for administrators only.' : 'معاينة التطبيق للمشرفين فقط.'}</p><p className="mt-2">{en ? 'Sign in to the dashboard first, then open the preview from there.' : 'سجّل الدخول إلى لوحة الإدارة أولاً ثم افتح المعاينة من داخلها.'}</p><a className="mt-4 inline-block font-bold underline" href="/">{en ? 'Dashboard' : 'لوحة الإدارة'}</a></main>
}

function PublicDirectoryPage({kind, initialId = ''}) {
  const config = usePublishedConfig('liveControl', liveConfiguration)
  const section = liveSection(config, kind)
  // The page was pinned to Arabic direction and language, so an English reader who followed a link here got Arabic chrome: the same
  // leak every other surface in this file already avoids with englishUiText. The section title and message are the
  // publisher's own words and stay as written; the chrome follows the reader.
  const en = getSavedLang() === 'en'
  return <main className="mx-auto max-w-3xl space-y-4 px-4 py-6" dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'}>
    <nav className="text-sm font-bold text-brand dark:text-mint"><a href="/">{englishUiText('رئيسية رفيق')}</a></nav>
    {section.state==='active'?(kind==='cards'?<CardsGallery title={section.title} initialId={initialId}/>:<ProductsDirectory title={section.title}/>):<p role="status">
      {section.state==='maintenance'?(section.message||englishUiText('القسم تحت الصيانة.')):englishUiText('القسم غير متاح.')}
    </p>}
  </main>
}

// The console is refused on a host that cannot write, so this page is a signpost rather than a console that looks
// broken. Ahmed may have the old '#admin' route bookmarked; the link is what he needs, not a silent redirect.
function AdminWrongHost() {
  return (
    <main dir="rtl" className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-lg font-extrabold">{englishUiText("لوحة التحكم مش من هنا")}</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">{englishUiText("افتحها من دومين اللوحة، والكتابة فيه شغالة.")}</p>
      <a href={PANEL_OFFICIAL_ORIGIN} className="rounded-md bg-brand px-4 py-2 text-sm font-bold text-white">{englishUiText("افتح لوحة التحكم من ijimmy.pages.dev")}</a>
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
  const reviewLocal = import.meta.env.VITE_UNIFIED_ADMIN_REVIEW==='1' && !PLAY_BUILD && !LANDING_ONLY && !native && !preview && isLocalHost(location.hostname) && (hasProjectPath(location.pathname) || (location.pathname==='/' && import.meta.env.VITE_DASHBOARD_ONLY==='1'))
  const admin = gate === 'console' || reviewLocal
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

// Public marketing site (rafeeq web root). One job: introduce the app and hand the visitor the download.
// Nothing here searches or browses the app's own content; the sections only show what is inside, with real
// screenshots from the current build in /public/landing/screens. Support is two big buttons at the foot of
// the page, straight to the payment services, never a page or a dialog in between.
import { usePublishedConfig } from '../utils/publishedConfig'
import { liveConfiguration, liveSection } from '../utils/liveControl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpLeft, BookOpen, Check, ChevronDown, Download, Heart, Landmark, ShieldCheck, Train, Users, Wallet, X } from 'lucide-react'
import { doc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { downloadOnce, eventDocId, eventMeta, forgetDownloadClick } from '../utils/eventMeta.js'
import { APK_URL, SHOW_DIRECT_APK } from '../config'
import { PLAY_LISTING_URL } from '../utils/playListing'
import { landingFaqFor } from './helpFaq.js'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { instapayUrlFor, paypalUrlFor } from '../utils/paymentLinks.js'
import { InstaPayLogo, PayPalLogo } from '../components/PayBrandLogos'
import { resolveLandingSettings, siteSettingsFrom } from './settings'
import { numberRevealGroups, startCounters } from './motion'
import { landingCopyDefault, landingCopyLines } from './landingCopy'
import { normalizeSiteContent, featureCopy } from '../utils/siteContent'
import { siteTextForLang } from '../utils/siteMarketingGuard'
import './site.css'
import { TourPreview, TourLinks, InstallContext } from './TourPreview'
import { tourFor, tourMeta, tourPath } from './featureTours.js'
import { siteUrl } from './siteOrigin.js'
import { apiUrl } from '../utils/apiBase.js'
import { isWebsiteReleaseReceipt } from './releaseReceipt.js'
import { applyLangDoc, getSavedLang, setSavedLang } from '../utils/i18nData.js'

// One hour of landing settings on the device: the two documents behind the download card and the support
// buttons change by hand, rarely, and a visitor does not need them to the second.
const SITE_DOC_TTL_MS = 3600e3
const SITE_CFG_KEY = 'rfq_site_app_v1'
function readCachedSiteDoc(key, now = Date.now()) {
  try {
    const raw = localStorage.getItem(key); if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.at !== 'number' || parsed.at > now + 60000 || now - parsed.at > SITE_DOC_TTL_MS) { localStorage.removeItem(key); return null }
    return parsed.value && typeof parsed.value === 'object' ? parsed.value : null
  } catch { return null }
}
function writeCachedSiteDoc(key, value) { try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), value })) } catch {} }

// The Play state is not a constant in this file: it comes from settings/app, which the dashboard writes,
// and resolveLandingSettings has already reduced it to playStoreUrl - empty unless the listing is enabled
// and the URL is HTTPS. A listing that goes live, or goes back into review, changes without a build.

// Only real screenshots from the current build. Drawn SVG screens (waraq/expenses/qibla/listen/account)
// were removed from the page: presenting drawings as «the app as it is» misleads visitors. Add a screen
// back only when a real screenshot file exists for it.
// Muse 17 Dec: the phone mockups come off the site until fresh screenshots exist. The old images were from an
// earlier build and showing them says the app looks like that today; an empty map switches every mockup off, and
// <Phone> already renders nothing when its src is missing.
const SHOTS = {}

function Phone({ src, alt, className = '', eager = false }) {
  // If a screenshot is missing or fails to load, the frame collapses instead of holding an empty box.
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = failedSrc === src
  if (!src || failed) return null
  return (
    <div className={'rs-phone ' + className}>
      <div className="rs-phone-screen"><img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width="780" height="1688" key={src} onError={() => setFailedSrc(src)} /></div>
    </div>
  )
}

const SOCIAL_LOGO_PATHS = {
  facebook: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z',
  instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  threads: 'M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z',
  x: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z'
}
function SocialLogo({ platform, className = '' }) {
  const d = SOCIAL_LOGO_PATHS[platform]
  if (!d) return null
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" className={className}><path d={d} /></svg>
}

function DownloadLink({ href, label, unavailableLabel, onDownload, big = false, className = '' }) {
  const style = 'rs-cta ' + (big ? 'rs-cta-lg ' : '') + className
  if (!href) return <span className={style + ' rs-cta-off'}>{unavailableLabel}</span>
  return <a href={href} target="_blank" rel="noreferrer" onClick={onDownload} className={style}>
    <Download size={big ? 20 : 17} aria-hidden="true" className="rs-cta-icon"/>{label}
  </a>
}

const PLAY_PATHS = [
  { d: 'M3 20.5v-17c0-.59.34-1.11.84-1.35L13.69 12l-9.85 9.85c-.5-.25-.84-.76-.84-1.35z', fill: '#00A0FF' },
  { d: 'M16.81 15.12L6.05 21.34l8.49-8.49 2.27 2.27z', fill: '#FFCE00' },
  { d: 'M20.16 10.81c.34.32.34.82 0 1.14l-2.43 2.07-2.9-2.9 2.9-2.9 2.43 2.07z', fill: '#FF3A44' },
  { d: 'M6.05 2.66l10.76 6.22-2.27 2.27L6.05 2.66z', fill: '#00F076' }
]
function PlayBadge({ href, top, name, size = '' }) {
  const cls = 'rs-play' + (size ? ' ' + size : '')
  const inner = <>
    <svg viewBox="0 0 24 24" aria-hidden="true">{PLAY_PATHS.map(p => <path key={p.fill} d={p.d} fill={p.fill} />)}</svg>
    <span className="rs-play-text"><span className="rs-play-top">{top}</span><span className="rs-play-name">{name}</span></span>
  </>
  // No listing yet: the badge stays beside the APK button as a "soon" mark, and it is not a link, so nothing
  // promises a store the app is not in. Ahmed asked for it visible on 2026-12-15; the install page still says
  // plainly that Rafeeq is not on Play, and the day the dashboard publishes the store URL this becomes the real badge.
  if (!href) return <span className={cls + ' rs-play-soon'}>{inner}</span>
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
  )
}

export function logDownloadClick(version) {
  try {
    const v = /^\d+\.\d+\.\d+$/.test(version || '') ? version : ''
    // A click with no version cannot be tied to a release, and the counter only counts releases: nothing is written.
    if (!v) return
    // Once per browser per version, across sessions: a person who clicks twice intended one download.
    const uid = auth.currentUser?.uid
    if (!uid) return
    if (!downloadOnce(globalThis.localStorage, v)) return
    const meta = eventMeta({ storage: globalThis.localStorage, userAgent: globalThis.navigator?.userAgent })
    // The id is fixed by the account and the version, so the same click from a second tab or a retry lands on the
    // same row instead of adding a second one (firestore.rules accepts no other id).
    //
    // setDoc answers when the row is queued on this device, not when the server has it, so the click is counted only
    // after the server's own copy is read back. The read is tried twice, and when the row is still not there the
    // «once» mark is released: the next click retries the same document instead of the click vanishing quietly.
    const landed = async () => {
      try {
        const snap = await getDocFromServer(doc(db, 'events', eventDocId(uid, `landing_download:${v}`)))
        return typeof snap?.exists === 'function' ? snap.exists() : Boolean(snap)
      } catch { return false }
    }
    ;(async () => {
      try {
        await setDoc(doc(db, 'events', eventDocId(uid, `landing_download:${v}`)), { p: `landing_download:${v}`, ts: serverTimestamp(), u: uid, ...meta, v })
        if (await landed()) return
        if (await landed()) return
        forgetDownloadClick(globalThis.localStorage, v)
      } catch {
        forgetDownloadClick(globalThis.localStorage, v)
      }
    })()
  } catch {}
}

// Which language the address asks for. /en and anything under it is English; everything else is the Arabic landing.
function pathLang() {
  try { return /^\/en(\/|$)/i.test(location.pathname) ? 'en' : 'ar' } catch { return 'ar' }
}

export default function SiteLanding() {
  // WebView 91 (Chrome 91) has no :has(), so the fallback rules in index.css and site.css name this surface by a
  // class on <html>. The :has() rules stay and take over wherever the browser understands them.
  useEffect(()=>{const root=document.documentElement;root.classList.add('rs-site-root');return()=>root.classList.remove('rs-site-root')},[])
  // The address decides the language here: /en is the English landing and / is the Arabic one. The saved preference
  // still decides inside the app, but on this page the URL wins, so a shared link and the page it opens always agree.
  // The toggle moves the address instead of only swapping words (19 Dec 2026, the owner's acceptance list).
  const [lang, setLang] = useState(pathLang)
  const [route, setRoute] = useState(() => tourFor(globalThis.location?.pathname))
  useEffect(() => {
    const sync = () => { setLang(pathLang()); setRoute(tourFor(location.pathname)) }
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])
  useEffect(() => { applyLangDoc(lang) }, [lang])
  const switchLang = () => {
    const next = lang === 'en' ? 'ar' : 'en'
    setLang(setSavedLang(next))
    try {
      const url = next === 'en' ? '/en/' : '/'
      if (route) {
        history.pushState({ lang: next }, '', tourPath(route, next))
        return
      }
      if (location.pathname !== url) history.pushState({ lang: next }, '', url)
    } catch {}
  }
  const en = lang === 'en'
  const tx = (ar, e) => (en ? e : ar)
  const live=usePublishedConfig('liveControl',liveConfiguration)
  const siteContent=usePublishedConfig('siteContent',normalizeSiteContent)
  const activeSections = ['worship','services','transit','expenses','products'].filter(id => liveSection(live,id,lang).state === 'active')
  const tour = route && activeSections.includes(route.section) ? route : null
  const [cfg, setCfg] = useState({ apkUrl: APK_URL, playStoreUrl: '', fbUrl: '', igUrl: '', ttUrl: '', ytUrl: '', landingTitle: '', landingSubtitle: '', landingBadge: '', landingCta: '', landingNotice: '', landingShowFaq: true, landingShowSupport: true })
  // Muse 17 Dec: «ادعم رفيق» stays on the public site. It is switched by landingShowSupport alone, and its two
  // destinations are site fields (supportInstapayUrl / supportPaypalUrl). The dashboard's price document is never
  // read here and never stored on a visitor's device (Ahmed 2026-12-17: no prices and no paid tier on the public
  // site). A missing or invalid site field falls back to the built-in official link, so no button is ever dead.
  const supportInstapayUrl = isValidHttpsUrl(cfg.supportInstapayUrl) ? cfg.supportInstapayUrl : instapayUrlFor(null)
  const supportPaypalUrl = isValidHttpsUrl(cfg.supportPaypalUrl) ? cfg.supportPaypalUrl : paypalUrlFor(null)
  const [androidRelease,setAndroidRelease]=useState(null)
  // The first two answers start open: one open row next to a list of closed ones reads as a broken accordion, and the
  // two that matter to a first-time visitor are the first two (24 Dec 2026).
  // One answer at a time (main, 24 Dec 2026): opening a question closes the one before it, and the page starts
  // with every answer closed so the four questions read as a list rather than a wall.
  const [faq, setFaq] = useState([])
  const [menu, setMenu] = useState(false)
  const menuButton = useRef(null)
  const closeMenuOnEscape = event => {
    if (event.key === 'Escape' && menu) {
      setMenu(false)
      menuButton.current?.focus()
    }
  }
  const [installHelp, setInstallHelp] = useState(false)
  const lastDownload = useRef(null)
  const helpClose = useRef(null)
  const closeInstallHelp = useCallback(() => { setInstallHelp(false); lastDownload.current?.focus?.() }, [])
  useEffect(() => {
    if (!installHelp) return
    helpClose.current?.focus({ preventScroll: true })
    const escape = event => {
      if (event.key === 'Escape') closeInstallHelp()
      if (event.key !== 'Tab') return
      const panel = helpClose.current?.closest('[role="dialog"]')
      if (!panel) return
      const targets = panel.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')
      const first = targets[0], last = targets[targets.length - 1]
      if (!first) return
      if (!panel.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [installHelp, closeInstallHelp])

  useEffect(() => {
    const controller=new AbortController()
    if (SHOW_DIRECT_APK) fetch(apiUrl('/api/account?action=android_release'),{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{
      if(isWebsiteReleaseReceipt(data))setAndroidRelease(data)
    }).catch(()=>{})
    // The landing page is the public front door and it is opened far more often than these two settings change,
    // so a visitor within the hour is answered from the device copy instead of two reads from the free tier.
    const cachedCfg = readCachedSiteDoc(SITE_CFG_KEY)
    if (cachedCfg) { const x = siteSettingsFrom(cachedCfg); setCfg(c => ({ ...c, ...x, apkUrl: isValidHttpsUrl(x.apkUrl) ? x.apkUrl : APK_URL })) }
    // A cold visit reads the site's own copy from the edge-cached endpoint, not from Firestore in the browser: the
    // document is the same, the round trip is one the edge answers instead of the free tier, and the visitor does not
    // wait on a database connection before the real copy replaces the defaults.
    if (!cachedCfg) fetch(apiUrl('/api/account?action=site_settings'), { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(payload => {
        const x = siteSettingsFrom(payload?.settings)
        if (!Object.keys(x).length) return
        setCfg(c => ({ ...c, ...x, apkUrl: isValidHttpsUrl(x.apkUrl) ? x.apkUrl : APK_URL }))
        writeCachedSiteDoc(SITE_CFG_KEY, x)
      }).catch(() => {})
    return()=>controller.abort()
  }, [])
  useEffect(() => {
    const root = document.documentElement
    const { lang: previousLang, dir: previousDir } = root
    root.lang = lang
    root.dir = en ? 'ltr' : 'rtl'
    document.title = en ? 'Rafeeq — with you at every step' : 'رفيق — معاك في كل خطوة'
    document.querySelector('meta[name="description"]')?.setAttribute('content', en
      ? 'Rafeeq — with you at every step. An Egyptian app for your prayer and Mushaf, your papers, your transit, your spending, and asking someone who tried. Downloading Rafeeq and using its basic features are free, with no account needed. Unofficial.'
      : 'رفيق — معاك في كل خطوة. تطبيق مصري لصلاتك ومصحفك، خلّص ورقك، مواصلاتك، مصروفاتك، واسأل مجرب. تحميله واستخدامه الأساسي مجانًا، ومن غير حساب، وغير رسمي.')
    if (tour) {
      const meta = tourMeta(tour, lang)
      document.title = meta.title
      document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
    }
    const canonical = siteUrl(tourPath(tour, lang))
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical)
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical)
    document.querySelectorAll('link[hreflang]').forEach(link => {
      link.setAttribute('href', siteUrl(tourPath(tour,link.getAttribute('hreflang'))))
    })
    for (const key of ['title', 'description']) {
      const value = key === 'title' ? document.title : document.querySelector('meta[name="description"]')?.content
      if (value) document.querySelectorAll('meta[property="og:'+key+'"],meta[name="twitter:'+key+'"]').forEach(tag=>tag.setAttribute('content',value))
    }
    return () => { root.lang = previousLang; root.dir = previousDir }
  }, [lang, en, tour])

  useEffect(() => {
    // no dep array: late-rendered reveals (e.g. dashboard FAQs after settings load) get observed too
    const els = Array.from(document.querySelectorAll('.rs-reveal:not(.rs-in)'))
    if (!els.length) return
    // Numbers the reveals inside each group so the list arrives in order (see site/motion.js).
    numberRevealGroups()
    const stopCounters = startCounters()
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined') { els.forEach(el => el.classList.add('rs-in')); return }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('rs-in'); io.unobserve(entry.target) } })
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    els.forEach(el => io.observe(el))
    return () => { io.disconnect(); stopCounters() }
  })

  const { copy, customFaqs, playStoreUrl } = resolveLandingSettings(cfg, lang, APK_URL)
  // The mockups follow the map: an empty SHOTS means the site shows none, and the hero centres itself instead.
  const showMockups = Object.keys(SHOTS).length > 0
  // The release fetch can fail on the landing build; the download link still points at the published file.
  // The download is the published release (or the configured fallback), never a settings/app value:
  // a stale dashboard field must not send visitors to an old or wrong file.
  const dlUrl = androidRelease?.apkUrl || APK_URL
  const dlLabel = copy.landingCta || landingCopyDefault('landingCta', lang)
  const [titleLine1, titleLine2] = landingCopyLines('landingTitle', lang)
  // «نقرات تحميل» (download clicks, not downloads or installs): at most one per version per browser session.
  // Fire-and-forget and only for a visitor who already has a session: no sign-in is started here, so it never delays the download and adds no reads.
  const trackDl = event => { lastDownload.current = event.currentTarget; logDownloadClick(androidRelease?.version); setInstallHelp(true) }
  // Ahmed confirmed 2026-12-15 these are his official accounts; a dashboard value still wins.
  const socials = [['Facebook', 'فيسبوك', cfg.fbUrl || 'https://www.facebook.com/app.rafeeq'], ['Instagram', 'إنستجرام', cfg.igUrl || 'https://www.instagram.com/app.rafeeq/'], ['TikTok', 'تيك توك', cfg.ttUrl || 'https://www.tiktok.com/@app.rafeeq'], ['Threads', 'ثريدز', cfg.threadsUrl || 'https://www.threads.com/@app.rafeeq'], ['X', 'إكس', cfg.xUrl || 'https://x.com/app_rafeeq'], ['YouTube', 'يوتيوب', cfg.ytUrl]].filter(([, , href]) => isValidHttpsUrl(href))

  // The five things the app is for, in the app's own words. Copy the dashboard already holds for a section
  // still wins where it exists, and a section the dashboard hid or put under maintenance stays that way.
  const FEATURES = [
    { id: 'worship', liveId: 'worship', icon: BookOpen, shot: SHOTS.worship, shotAlt: tx('شاشة العبادات في رفيق: مواقيت الصلاة', 'The worship screen in Rafeeq: prayer times'), title: tx('صلاتك ومصحفك', 'Prayer & Mushaf'), body: tx('مواقيت الصلاة لمكانك، والمصحف كامل، والأذكار والمسبحة واتجاه القبلة والاستماع للقرآن.', 'Prayer times for where you are, the full Mushaf, adhkar, tasbih, qibla and listening.'), points: [tx('تنبيه لكل صلاة تختار صوته', 'An alert for each prayer, in a sound you choose'), tx('المصحف أوفلاين بعد أول تحميل', 'The Mushaf offline after the first download'), tx('اتجاه القبلة واستماع للقرآن', 'Qibla direction and Quran listening')] },
    { id: 'services', liveId: 'services', icon: Landmark, title: tx('خلّص ورقك', 'Get your paperwork done'), body: tx('قبل ما تنزل من البيت: الورق المطلوب والخطوات والرسوم، وأقرب مكتب ليك.', 'Before you leave home: the papers needed, the steps, the fees, and the nearest office.'), points: [tx('قائمة بالمطلوب لكل خدمة', 'A checklist for each service'), tx('أقرب مكتب على الخريطة', 'The nearest office on the map'), tx('مصادر وتواريخ مراجعة حيث تتوفر', 'Sources and review dates where available')] },
    { id: 'transit', liveId: 'transit', icon: Train, shot: SHOTS.transit, shotAlt: tx('شاشة المواصلات في رفيق', 'The transit screen in Rafeeq'), title: tx('مواصلاتك', 'Getting around'), body: tx('المترو والقطارات وسوبر جيت والنقل العام والمواقف، من مكان واحد.', 'Metro, trains, SuperJet, public transport and stands, from one place.'), points: [tx('رحلتك بالمترو: المحطات والتحويلات والتذكرة', 'Your metro trip: stations, transfers and the fare'), tx('قطارات وسوبر جيت بمواعيدها', 'Trains and SuperJet with their times'), tx('أقرب محطة أو موقف ليك', 'The nearest station or stand to you')] },
    { id: 'ask', liveId: 'ask', icon: Users, shot: SHOTS.home, shotAlt: tx('الصفحة الرئيسية في رفيق وفيها اسأل مجرب', 'The Rafeeq home screen with Ask Someone Who Tried'), title: tx('اسأل مجرب', 'Ask someone who tried'), body: tx('سؤالك غالبًا حد جرّبه قبلك. اسأل ناس راحت وخلّصت، وشارك تجربتك لما تخلّص.', 'Someone has usually tried it before you. Ask people who went and got it done, and share yours after.'), points: [tx('تجارب حقيقية من مستخدمين', 'Real experiences from users'), tx('اسأل قبل ما تتحرك', 'Ask before you set out')] },
    { id: 'expenses', liveId: 'expenses', icon: Wallet, title: tx('مصروفاتك', 'Your spending'), body: tx('سجّل مصروفك في ثواني، وشوف صرفت كام النهاردة وكام طول الشهر.', 'Log an expense in seconds, and see what today and the month cost you.'), points: [tx('مصروفات النهاردة على الرئيسية', "Today's spending on the home screen"), tx('ميزانية وتصنيفات على مزاجك', 'A budget and categories your way')] }
  ].map(row => {
    const section=liveSection(live,row.liveId,lang)
    const own=featureCopy(siteContent,row.id,lang,{title:row.title,body:row.body})
    return { ...row, title:siteTextForLang(section.title, lang)||own.title, body:own.body, state:section.state, maintenance:siteTextForLang(section.message, lang) }
  }).filter(row=>row.state!=='hidden')

  const SCREENS = [
    [SHOTS.home, tx('الرئيسية', 'Home')],
    [SHOTS.worship, tx('العبادات', 'Worship')],
    [SHOTS.transit, tx('المواصلات', 'Transit')]
  ]

  // Nav links only to sections that actually render: #screens exists only with mockups,
  // #support only when support is on — a nav link to a missing section is a dead tap.
  const links = [
    ['#features', tx('المزايا', 'Features')],
    showMockups && ['#screens', tx('شوف التطبيق', 'See the app')],
    ['#how', tx('إزاي تبدأ', 'Get started')],
    cfg.landingShowFaq !== false && ['#faq', tx('الأسئلة', 'FAQ')],
    cfg.landingShowSupport !== false && ['#support', tx('ادعم رفيق', 'Support Rafeeq')]
  ].filter(Boolean)

  // The four the landing shows come from the one list the help page prints in full (src/site/helpFaq.js), so the two
  // pages cannot ask the same question in two different voices again.
  const FAQ = [...customFaqs, ...landingFaqFor(en ? 'en' : 'ar').map(item => [item.q, item.a])]

  const playTop = tx('احصل عليه على', 'GET IT ON')
  const playName = tx('Google Play', 'Google Play')
  // Ahmed, 23 Dec 2026: the store button is the way in, and the direct APK is the alternative underneath it. The
  // listing answered 404 that evening, so the badge waited for the dashboard to publish one.
  // 26 Dec 2026: the listing is live and the site is Play only, so the badge no longer depends on the settings
  // arriving: a settings read that fails must not leave the front page with no way into the app at all.
  const playHref = playStoreUrl || PLAY_LISTING_URL
  // The nav and the phone bar hand out one link: the store while it is the way in, the APK when the switch says the
  // store is the only way and there is no listing to hand out.
  const download = { href: playHref || (SHOW_DIRECT_APK ? dlUrl : ''), label: playHref ? tx('نزّل من جوجل بلاي', 'Get it on Google Play') : dlLabel, unavailableLabel: tx('رابط التحميل قريب', 'Download link coming soon'), onDownload: playHref ? undefined : trackDl }
  // The APK line under the primary button: what it is for, and the one thing that bites a person who has the Play
  // copy - the two builds share a package name and do not share a signing key, so the store copy has to go first.
  const apkNote = SHOW_DIRECT_APK && dlUrl ? <>
    <a className="rs-inline-link" href={dlUrl} target="_blank" rel="noreferrer" onClick={trackDl}>{tx('نسخة APK مباشرة', 'Direct APK')}</a>
    {' '}{tx('— لأجهزة مش بتدعم بلاي أو للدفع بـInstaPay/PayPal. لو عندك نسخة بلاي امسحها الأول.', '- for devices without Play, or to pay by InstaPay/PayPal. Uninstall the Play copy first.')}
  </> : null

  // Support goes straight to the payment services through the site's own two fields (Muse 17 Dec).
  const showSupport = cfg.landingShowSupport !== false

  return (
    <div className="rs-site" dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'}>
      <a href="#site-content" onClick={e=>{e.preventDefault();document.getElementById('site-content')?.focus()}} className="rs-skip">{tx('تخطّى للمحتوى', 'Skip to content')}</a>
      {copy.landingNotice && <div className="rs-notice rs-notice-cfg">{copy.landingNotice}</div>}

      <header className="rs-nav" onKeyDown={closeMenuOnEscape}>
        <div className="rs-wrap rs-nav-inner">
          <a href={route ? tourPath(null, lang) : '#top'} className="rs-logo" aria-label={tx('رفيق', 'Rafeeq')}>
            <img src="/icon.svg" width="38" height="38" alt="" />
            <span>{tx('رفيق', 'Rafeeq')}</span>
          </a>
          <nav aria-label={tx('أقسام الموقع', 'Site sections')} className="rs-nav-links">
            {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="rs-nav-side">
            <button type="button" onClick={switchLang} className="rs-lang-btn" lang={en ? 'ar' : 'en'} aria-label={tx('Switch to English', 'التبديل للعربية')}><span className="rs-lang-full">{en ? 'العربية' : 'English'}</span><span className="rs-lang-short">{en ? 'ع' : 'EN'}</span></button>
            <span className="rs-nav-download">
              <DownloadLink {...download} />
            </span>
            <button type="button" aria-label={tx('القائمة', 'Menu')} ref={menuButton} onClick={() => setMenu(m => !m)} className="rs-icon-btn rs-mobile-menu-toggle" aria-controls="site-mobile-nav" aria-expanded={menu}>{menu ? <X size={16} /> : <ChevronDown size={16} />}<span>{tx('القائمة', 'Menu')}</span></button>
          </div>
        </div>
        <nav id="site-mobile-nav" hidden={!menu} aria-label={tx('أقسام الموقع', 'Site sections')} className="rs-mobile-nav">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
          <DownloadLink {...download} className="rs-mobile-download" />
        </nav>
      </header>

      <main id="site-content" tabIndex={-1}>
      <section id="top" className="rs-hero">
        <svg className="rs-hero-path" viewBox="0 0 1200 560" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-40 470 C 240 470, 300 300, 560 300 S 920 150, 1080 120" fill="none" />
          <circle cx="1080" cy="120" r="9" />
        </svg>
        <div className={'rs-wrap rs-hero-grid'+(showMockups || activeSections.length ? '' : ' rs-hero-centered')}>
          <div className="rs-hero-copy">
            <span className="rs-pill"><img src="/brand/rafeeq-symbol-white.svg" width="16" height="16" alt="" />{copy.landingBadge || tx('تطبيق مصري لأندرويد','An Egyptian app for Android')}</span>
            <h1 className="rs-h1">{tour ? tour[lang][1] : copy.landingTitle || <>{titleLine1}{' '}<br /><span className="rs-accent">{titleLine2}</span></>}</h1>
            <p className="rs-sub">{tour ? tour[lang][2] : copy.landingSubtitle || landingCopyDefault('landingSubtitle', lang)}</p>
            <div className="rs-cta-row">
              {playHref
                ? <PlayBadge href={playHref} top={playTop} name={playName} size="rs-play-lg" />
                : SHOW_DIRECT_APK && dlUrl ? <a className="rs-cta rs-cta-lg" href={dlUrl} target="_blank" rel="noreferrer" onClick={trackDl}>{dlLabel}</a> : null}
              {showMockups && <a href="#screens" className="rs-ghost">{tx('شوف التطبيق', 'See the app')}<ArrowLeft size={16} aria-hidden="true" className="rs-ghost-arrow" /></a>}
            </div>
            {playHref && apkNote && <p className="rs-cta-note rs-apk-note">{apkNote}</p>}
            <p className="rs-cta-note">{tx('لأندرويد 7 أو أحدث، ولسه مفيش نسخة آيفون.','For Android 7 or newer; there is no iPhone version yet.')}{'\u00a0'}<a className="rs-inline-link" href={en ? '/en/install.html' : '/install.html'}>{tx('خطوات التثبيت','Install steps')}</a></p>
            <ul className="rs-trust">
              {[[Check, tx('تحميل مجاني', 'Free download')], [ShieldCheck, tx('من غير حساب', 'No account')], [BookOpen, tx('مصحف كامل أوفلاين بعد أول تحميل', 'Full Mushaf offline after the first download')]].map(([I, l]) => <li key={l}><I size={15} aria-hidden="true" />{l}</li>)}
            </ul>
          </div>
          {!showMockups && <TourPreview key={lang + (tour?.slug || '')} tx={tx} lang={lang} initial={tour} active={activeSections} />}
          {showMockups && <>
            <div className="rs-hero-mobile-shot" aria-hidden="true"><Phone src={SHOTS.home} alt="" className="rs-phone-sm" eager /></div>
            <div className="rs-hero-art" aria-hidden="true">
              <div className="rs-hero-glow" />
              <Phone src={SHOTS.home} alt="" className="rs-phone-main" eager />
              <Phone src={SHOTS.worship} alt="" className="rs-phone-back" />
            </div>
          </>}
        </div>
      </section>

      <div className="rs-strip" aria-hidden="true">
        <div className="rs-strip-track">
          {[0, 1].map(copyIndex => (
            <span className="rs-strip-group" key={copyIndex}>
              {[tx('صلاتك ومصحفك','Prayer & Mushaf'), tx('خلّص ورقك','Papers'), tx('مواصلاتك','Transit'), tx('اسأل مجرب','Ask someone who tried'), tx('مصروفاتك','Expenses'), tx('اتجاه القبلة','Qibla'), tx('الاستماع للقرآن','Listening')].map(word => (
                <span className="rs-strip-word" key={word}>{word}<i /></span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section id="features" className="rs-section" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('جوّه التطبيق', 'Inside the app')}</p>
            <h2 className="rs-h2">{tx('اللي بتحتاجه كل يوم، في مكان واحد', 'What you need every day, in one place')}</h2>
          </header>
          <TourLinks tx={tx} lang={lang} active={activeSections} />
          <div className="rs-features">
            {FEATURES.map((feature, index) => (
              <article key={feature.id} className={'rs-feature rs-reveal' + (index % 2 ? ' rs-feature-flip' : '') + (showMockups && feature.shot ? '' : ' rs-feature-solo')}>
                <div className="rs-feature-copy">
                  <span className="rs-feature-icon"><feature.icon size={24} aria-hidden="true" /></span>
                  <h3>{feature.title}</h3>
                  <p>{feature.state==='maintenance' ? (feature.maintenance || tx('القسم تحت الصيانة.','This section is under maintenance.')) : feature.body}</p>
                  {feature.state==='active' && <ul className="rs-points">{feature.points.map(point => <li key={point}><span className="rs-check"><Check size={12} aria-hidden="true" /></span>{point}</li>)}</ul>}
                </div>
                {showMockups && feature.shot && <div className="rs-feature-shot"><Phone src={feature.shot} alt={feature.shotAlt} /></div>}
              </article>
            ))}
          </div>
        </div>
      </section>

      {showMockups && <section id="screens" className="rs-section rs-screens" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('من التطبيق', 'Inside the app')}</p>
            <h2 className="rs-h2">{tx('شوف التطبيق زي ما هو', 'See the app as it is')}</h2>
            <p className="rs-lead">{tx('اسحب يمين وشمال وشوف الشاشات الأساسية قبل ما تنزّل.', 'Swipe through the main screens before you download.')}</p>
          </header>
        </div>
        <div className="rs-gallery" tabIndex={0} role="list" aria-label={tx('شاشات التطبيق', 'App screens')}>
          {SCREENS.map(([src, label]) => (
            <figure className="rs-gallery-item rs-reveal" role="listitem" key={src}>
              <Phone src={src} alt={label} />
              <figcaption>{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>}

      <section id="how" className="rs-section" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('إزاي تبدأ', 'Get started')}</p>
            <h2 className="rs-h2">{tx('3 خطوات وتبقى جاهز', 'Ready in three steps')}</h2>
          </header>
          <ol className="rs-steps">
            {[[Download, tx('حمّل رفيق', 'Download Rafeeq'), tx('من الزرار هنا، والتحديثات بتوصلك جوّه التطبيق.', 'From the button here; updates arrive inside the app.')],
              [ShieldCheck, tx('افتحه على طول', 'Open it right away'), tx('بيشتغل من غير حساب. الحساب اختياري لو عايز تحفظ رسايلك.', 'It works without an account. Signing in is optional.')],
              [Check, tx('اختار اللي محتاجه', 'Pick what you need'), tx('صلاة، ورق، مواصلات، مصروفات، أو اسأل مجرب.', 'Prayer, papers, transit, expenses, or ask someone who tried.')]].map(([I, t, b], i) => (
              <li key={t} className="rs-step rs-reveal">
                <span className="rs-step-num" aria-hidden="true">{i + 1}</span>
                <span className="rs-step-icon"><I size={21} aria-hidden="true" /></span>
                <h3>{t}</h3>
                <p>{b}</p>
              </li>))}
          </ol>
        </div>
      </section>


      {cfg.landingShowFaq !== false && <section id="faq" className="rs-section rs-faq-section" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('الأسئلة', 'FAQ')}</p>
            <h2 className="rs-h2">{tx('أسئلة بتتسأل كتير', 'Frequently asked')}</h2>
          </header>
          <div className="rs-faq">
            {FAQ.map(([q, a], i) => (
              <div key={i+q} className="rs-faq-item rs-reveal">
                <button onClick={() => setFaq(open => open.includes(q) ? [] : [q])} aria-expanded={faq.includes(q)} aria-controls={`faq-answer-${i}`} className="rs-faq-q">{q}<ChevronDown size={18} aria-hidden="true" /></button>
                <p id={`faq-answer-${i}`} hidden={!faq.includes(q)} className="rs-faq-a">{a}</p>
              </div>))}
          </div>
        </div>
      </section>}

      <section className="rs-final rs-reveal">
        <div className="rs-wrap rs-final-inner">
          <img src="/brand/rafeeq-icon-light.svg" width="72" height="72" alt="" />
          <h2 className="rs-h2">{tx('خلّي رفيق معاك في كل خطوة', 'Take Rafeeq with you at every step')}</h2>
          <p className="rs-lead">{tx('تحميل رفيق واستخدامه الأساسي مجانًا، ومن غير حساب.', 'Downloading Rafeeq and using its basic features are free, with no account needed.')}</p>
          <div className="rs-cta-row rs-cta-center">
            {playHref
              ? <PlayBadge href={playHref} top={playTop} name={playName} size="rs-play-lg" />
              : SHOW_DIRECT_APK && dlUrl ? <a className="rs-cta rs-cta-lg" href={dlUrl} target="_blank" rel="noreferrer" onClick={trackDl}>{dlLabel}</a> : null}
          </div>
          {playHref && apkNote && <p className="rs-cta-note rs-apk-note">{apkNote}</p>}
          <InstallContext tx={tx} lang={lang} />
        </div>
      </section>

      {showSupport && <section id="support" className="rs-support" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-support-head rs-reveal">
            <span className="rs-support-heart"><Heart size={22} aria-hidden="true" /></span>
            <h2 className="rs-h2">{tx('ادعم رفيق', 'Support Rafeeq')}</h2>
            <p>{tx('تحميل رفيق واستخدامه الأساسي مجانًا، وبيتطوّر باستمرار. لو حابب تدعم المطوّر، اختار وسيلة، والدفع هيفتح على طول. الدعم اختياري ومن غير مقابل.', 'Downloading Rafeeq and using its basic features are free, and it keeps improving. If you would like to support the developer, pick a method, and payment opens right away. Support is optional, with nothing in return.')}</p>
          </header>
          <div className="rs-support-grid">
            {supportInstapayUrl && (
              <a className="rs-support-btn rs-reveal" href={supportInstapayUrl} target="_blank" rel="noreferrer">
                <span className="rs-support-logo"><InstaPayLogo className="rs-instapay-logo" /></span>
                <span className="rs-support-text">
                  <strong>{tx('ادعم بـ InstaPay', 'Support with InstaPay')}</strong>
                  <small>{tx('من تطبيق إنستا باي على موبايلك', 'From the InstaPay app on your phone')}</small>
                </span>
                <ArrowUpLeft size={22} aria-hidden="true" className="rs-support-arrow" />
              </a>
            )}
            {supportPaypalUrl && (
              <a className="rs-support-btn rs-reveal" href={supportPaypalUrl} target="_blank" rel="noreferrer">
                <span className="rs-support-logo"><PayPalLogo className="rs-paypal-logo" /></span>
                <span className="rs-support-text">
                  <strong>{tx('ادعم بـ PayPal', 'Support with PayPal')}</strong>
                  <small>{tx('من حسابك على PayPal', 'From your PayPal account')}</small>
                </span>
                <ArrowUpLeft size={22} aria-hidden="true" className="rs-support-arrow" />
              </a>
            )}
          </div>
          <p className="rs-support-note rs-reveal">{tx('راجع المستلم والمبلغ في وسيلة الدفع قبل ما تأكد. رفيق مش بيطلب منك بيانات دفع هنا.', 'Check the recipient and amount in the payment service before you confirm. Rafeeq never asks for payment details here.')}</p>
        </div>
      </section>}

      </main>
      <footer className="rs-footer">
        <div className="rs-wrap rs-footer-inner">
          <div className="rs-footer-brand">
            <div className="rs-logo rs-logo-dark"><img src="/brand/rafeeq-icon-light.svg" width="38" height="38" alt="" /><span>{tx('رفيق', 'Rafeeq')}</span></div>
            <p>{tx('رفيق تطبيق مصري مستقل وغير رسمي، ومش بيمثل أي جهة حكومية.', 'Rafeeq is an independent, unofficial Egyptian app and does not represent any government body.')}</p>
            {!!socials.length && <div className="rs-socials">{socials.map(([e, a, u]) => <a key={e} href={u} target="_blank" rel="noreferrer" aria-label={en ? e : a} title={en ? e : a}>{SOCIAL_LOGO_PATHS[e.toLowerCase()]?<SocialLogo platform={e.toLowerCase()} />:(en ? e : a)}</a>)}</div>}
          </div>
          <nav className="rs-footer-links" aria-label={tx('روابط رفيق', 'Rafeeq links')}>
            <a href={en ? '/en/privacy.html' : '/privacy.html'}>{tx('سياسة الخصوصية', 'Privacy policy')}</a>
            <a href={en ? '/en/delete-account.html' : '/delete-account.html'}>{tx('حذف الحساب', 'Delete account')}</a>
            <a href={en ? '/en/terms.html' : '/terms.html'}>{tx('شروط الاستخدام', 'Terms of use')}</a>
            <a href={en ? '/en/install.html' : '/install.html'}>{tx('خطوات التثبيت', 'Install steps')}</a>
            <a href={en ? '/en/help/' : '/help/'}>{tx('المساعدة','Help')}</a>
            <a href={en ? '/en/about/' : '/about/'}>{tx('عن رفيق','About Rafeeq')}</a>
            <a href="mailto:rafeeqapp.eg@gmail.com" dir="ltr">rafeeqapp.eg@gmail.com</a>
          </nav>
        </div>
        <p className="rs-copy">© {new Date().getFullYear()} {tx('رفيق — معاك في كل خطوة', 'Rafeeq — with you at every step')}</p>
      </footer>

      {installHelp && <div className="rs-install" role="dialog" aria-modal="true" onClick={event => { if (event.target === event.currentTarget) closeInstallHelp() }} aria-labelledby="install-help-title">
        <div className="rs-install-card">
          <div className="rs-install-head"><p id="install-help-title">{tx('تثبيت رفيق على أندرويد', 'Install Rafeeq on Android')}</p><button ref={helpClose} onClick={closeInstallHelp} aria-label={tx('إغلاق', 'Close')} className="rs-icon-btn"><X size={18} /></button></div>
          <ol>
            <li>{tx('افتح الملف من الإشعارات أو «التنزيلات».', 'Open the file from notifications or Downloads.')}</li>
            <li>{tx('لو الجهاز طلب إذن التثبيت، اسمح به للمتصفح مؤقتًا. لو ظهر تحذير أمان، وقف التثبيت.', 'Grant installation permission temporarily only if needed. Stop if you see a security warning.')}</li>
            <li>{tx('بعد التثبيت اقفل إذن التثبيت للمتصفح تاني.', 'After installing, turn the browser install permission off again.')}</li>
          </ol>
        </div>
      </div>}
    </div>
  )
}

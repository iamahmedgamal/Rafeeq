import { SITE_NAV } from '../data/siteNav.js'
import { usePublishedConfig } from '../utils/publishedConfig'
import { HEALTH_FEATURES } from '../utils/features'
import { liveConfiguration, liveSection } from '../utils/liveControl'
// Public marketing site (rafeeq web root). App screenshots live in /public/landing/screens. The build does
// not re-capture them: each one is a single moment, so a screen showing the date, the exchange rate or a
// countdown is stale the day after it was taken.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, Bot, Check, ChevronDown, Download, Gift, Landmark, Lock, ShieldCheck, Share2, ShoppingBag, Sparkles, Star, Train, Users, X } from 'lucide-react'
import { doc, getDoc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { downloadOnce, eventDocId, eventMeta, forgetDownloadClick } from '../utils/eventMeta.js'
import { APK_URL } from '../config'
import { isValidHttpsUrl } from '../utils/dataValidation'
// One hour of landing settings on the device: the two documents behind the pricing block and the download card
// change by hand, rarely, and a visitor does not need them to the second.
// Counted at build time from the app's data (see vite.config.js): the catalogue length and the governorate list the
// prayer picker opens on. Neither figure is typed here, and if the build ever stops passing them the page prints
// nothing rather than a wrong number.
const SERVICE_COUNT = typeof __RAFEEQ_SERVICE_COUNT__ === 'number' ? __RAFEEQ_SERVICE_COUNT__ : 0
const GOVERNORATE_COUNT = typeof __RAFEEQ_GOVERNORATE_COUNT__ === 'number' ? __RAFEEQ_GOVERNORATE_COUNT__ : 0
const SITE_DOC_TTL_MS = 3600e3
const SITE_PRICING_KEY = 'rfq_site_pricing_v1'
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

import { resolveLandingSettings } from './settings'
import { numberRevealGroups, startCounters } from './motion'
import { landingCopyDefault, landingCopyLines } from './landingCopy'
import { PLAN_PRICES } from '../utils/planPricing.js'
import { normalizeSiteContent, featureCopy } from '../utils/siteContent'
import './site.css'
import { apiUrl } from '../utils/apiBase.js'

// The Play state is not a constant in this file: it comes from settings/app, which the dashboard writes,
// and resolveLandingSettings has already reduced it to playStoreUrl - empty unless the listing is enabled
// and the URL is HTTPS. A listing that goes live, or goes back into review, changes without a build.

const SHOTS = {
  home: '/landing/screens/home.webp',
  services: '/landing/screens/services.webp',
  transit: '/landing/screens/transit.webp',
  worship: '/landing/screens/worship.webp',
  family: '/landing/screens/family.webp',
  ai: '/landing/screens/ai.webp',
  cards: '/landing/screens/cards.webp',
  dark: '/landing/screens/home_dark.webp'
}

function Phone({ src, alt, className = '', eager = false }) {
  // If a screenshot is missing or fails to load, the frame collapses instead of holding an empty box.
  const [failed, setFailed] = useState(false)
  if (!src || failed) return null
  return (
    <div className={'rs-phone ' + className}>
      <div className="rs-phone-screen"><img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width="1080" height="2337" onError={() => setFailed(true)} /></div>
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
  if (!href) return <span className={style + ' opacity-70'}>{unavailableLabel}</span>
  return <a href={href} target="_blank" rel="noreferrer" onClick={onDownload} className={style}>
    <Download size={big ? 20 : 17} aria-hidden="true" className="shrink-0"/>{label}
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
  // Not public yet: a plain line, not a button and not a link.
  if (!href) return <span className="rs-play-line">{top} {name}</span>
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
  )
}

function CountUp({ to, prefix = '' }) {
  const ref = useRef(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined') { setN(to); return }
    let raf
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      io.disconnect()
      const t0 = performance.now()
      const tick = now => {
        const p = Math.min(1, (now - t0) / 1500)
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [to])
  return <span ref={ref}>{prefix}{n}</span>
}

export function logDownloadClick(version) {
  try {
    const v = /^\d+\.\d+\.\d+$/.test(version || '') ? version : ''
    // A click with no version cannot be tied to a release, and the counter only counts releases: nothing is written.
    if (!v) return
    // Once per browser per version, across sessions: a person who clicks twice intended one download.
    if (!downloadOnce(globalThis.localStorage, v)) return
    const uid = auth.currentUser?.uid
    if (!uid) return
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

export default function SiteLanding() {
  const lang='ar'
  const en = lang === 'en'
  const tx = (ar, e) => (en ? e : ar)
  const live=usePublishedConfig('liveControl',liveConfiguration)
  const siteContent=usePublishedConfig('siteContent',normalizeSiteContent)
  const liveNotice=live?.banner?.showOnSite&&(en?live.banner.textEn:live.banner.text)
  const [cfg, setCfg] = useState({ apkUrl: APK_URL, playStoreUrl: '', fbUrl: '', igUrl: '', ttUrl: '', ytUrl: '', landingTitle: '', landingSubtitle: '', landingBadge: '', landingCta: '', landingNotice: '', landingShowPlans: true, landingShowFaq: true, landingShowSupport: true, proPriceMonthly: PLAN_PRICES.monthlyEgp, proPriceYearly: PLAN_PRICES.yearlyEgp })
  const [pricing, setPricing] = useState(null)
  const [androidRelease,setAndroidRelease]=useState(null)
  const [feature, setFeature] = useState('services')
  const [faq, setFaq] = useState(0)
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
  const closeInstallHelp = useCallback(() => { setInstallHelp(false); lastDownload.current?.focus?.() }, [])
  useEffect(() => {
    if (!installHelp) return
    const escape = event => { if (event.key === 'Escape') closeInstallHelp() }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [installHelp, closeInstallHelp])

  useEffect(() => {
    const controller=new AbortController()
    fetch(apiUrl('/api/account?action=android_release'),{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{
      if(data?.packageName==='eg.rafeeq.app'&&/^\d+\.\d+\.\d+$/.test(data.version)&&Number.isSafeInteger(data.build)&&data.build>0&&isValidHttpsUrl(data.apkUrl))setAndroidRelease(data)
    }).catch(()=>{})
    // The landing page is the public front door and it is opened far more often than these two settings change,
    // so a visitor within the hour is answered from the device copy instead of two reads from the free tier.
    const cachedPricing = readCachedSiteDoc(SITE_PRICING_KEY)
    if (cachedPricing) setPricing(cachedPricing)
    const cachedCfg = readCachedSiteDoc(SITE_CFG_KEY)
    if (cachedCfg) setCfg(c => ({ ...c, ...cachedCfg, apkUrl: cachedCfg.apkUrl || APK_URL }))
    if (!cachedPricing) getDoc(doc(db, 'settings', 'pricing')).then(snapshot => { if (snapshot.exists()) { setPricing(snapshot.data()); writeCachedSiteDoc(SITE_PRICING_KEY, snapshot.data()) } }).catch(() => {})
    if (!cachedCfg) try { getDoc(doc(db, 'settings', 'app')).then(d => { if (d.exists()) { const x = d.data(); setCfg(c => ({ ...c, ...x, apkUrl: x.apkUrl || APK_URL })); writeCachedSiteDoc(SITE_CFG_KEY, x) } }).catch(() => {}) } catch {}
    return()=>controller.abort()
  }, [])
  useEffect(() => {
    const root = document.documentElement
    const { lang: previousLang, dir: previousDir } = root
    root.lang = lang
    root.dir = en ? 'ltr' : 'rtl'
    document.title = en ? 'Rafeeq — your everyday companion in Egypt' : 'رفيق — كل مشاويرك ومصالحك في تطبيق واحد'
    return () => { root.lang = previousLang; root.dir = previousDir }
  }, [lang, en])

  useEffect(() => {
    // no dep array: late-rendered reveals (e.g. dashboard FAQs after settings load) get observed too
    const els = Array.from(document.querySelectorAll('.rs-reveal:not(.rs-in)'))
    if (!els.length) return
    // Numbers the reveals inside each group so the list arrives in order, and walks the two hero figures up once
    // (see site/motion.js).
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

  const { showMockups, copy, customFaqs, playStoreUrl } = resolveLandingSettings(cfg, pricing, lang, APK_URL)
  const dlUrl = androidRelease?.apkUrl || ''
  const dlLabel = copy.landingCta || landingCopyDefault('landingCta', lang)
  const [titleLine1, titleLine2] = landingCopyLines('landingTitle', lang)
  // «نقرات تحميل» (download clicks, not downloads or installs): at most one per version per browser session.
  // Fire-and-forget and only for a visitor who already has a session: no sign-in is started here, so it never delays the download and adds no reads.
  const trackDl = event => { lastDownload.current = event.currentTarget; logDownloadClick(androidRelease?.version); setInstallHelp(true) }
  const socials = [['Facebook', 'فيسبوك', cfg.fbUrl || 'https://www.facebook.com/app.rafeeq'], ['Instagram', 'إنستجرام', cfg.igUrl || 'https://www.instagram.com/app.rafeeq'], ['TikTok', 'تيك توك', cfg.ttUrl || 'https://www.tiktok.com/@app.rafeeq'], ['Threads', 'ثريدز', cfg.threadsUrl || 'https://www.threads.com/@app.rafeeq'], ['X', 'إكس', cfg.xUrl || 'https://x.com/app_rafeeq'], ['YouTube', 'يوتيوب', cfg.ytUrl]].filter(([, , href]) => isValidHttpsUrl(href))

  const FEATURES = [
    { id: 'services', icon: Landmark, title: tx('المصالح الحكومية', 'Government services'), body: tx('أدلة للأوراق والخطوات والرسوم المتاحة، مع مصادر وتواريخ مراجعة حيث تتوفر. اتأكد من الجهة الرسمية قبل ما تروح.', 'Guides to available papers, steps and fees, with sources and review dates where available. Check with the official authority before visiting.'), points: [tx('أوراق الأحوال المدنية والمرور والشهر العقاري وغيرها', 'Civil status, traffic, notary services and more'), tx('الرسوم المتاحة بتاريخ مراجعتها، وغير المؤكدة معلّمة بوضوح', 'Available fees with review dates; unconfirmed clearly flagged'), tx('شارك المطلوب مع أي حد على واتساب', 'Share the checklist on WhatsApp')] },
    { id: 'transit', icon: Train, title: tx('المواصلات', 'Getting around'), body: tx('أروح إزاي؟ المترو والمونوريل والترددي والقطارات ومواقف المحافظات، في شاشة واحدة.', 'Metro, monorail, BRT, trains and regional hubs in one screen.'), points: [tx('محطات المترو والتحويلات وأسعار التذاكر', 'Metro stations, transfers and fares'), tx('أقرب محطة لموقعك', 'Nearest station to you'), tx('خطوط يقترحها الناس ويراجعها فريق رفيق', 'Community-suggested routes, reviewed by the team')] },
    { id: 'worship', icon: BookOpen, title: tx('الصلاة والمصحف', 'Prayer & Quran'), body: tx('مواقيت الصلاة لمحافظتك بتنبيه صوتي، وصفحات المصحف المحفوظة للقراءة أوفلاين، والأذكار والمسبحة.', 'Prayer times with audio alerts, saved Mushaf pages for offline reading, adhkar and tasbih.'), points: [tx('احفظ صفحات المصحف للقراءة من غير نت', 'Save Mushaf pages to read offline'), tx('تنبيه لكل صلاة تختار صوته', 'Per-prayer alert with your chosen sound'), tx('منظم ختمة', 'Khatma planner')] },
    ...(HEALTH_FEATURES?[{ id: 'family', siteOnly: true, icon: Users, title: tx('بيتك وولادك', 'Family care'), body: tx('تطعيمات الأطفال ومواعيد الأدوية في مكان واحد، مع تذكيرات حسب إعدادات جهازك.', 'Vaccines and medicine schedules with reminders based on your device settings.'), points: [tx('متابعة تطعيمات كل طفل مع توضيح حدود التحقق', 'Track each child’s vaccines with verification limits shown'), tx('تذكير الأدوية بالمعاد', 'Medicine reminders on time'), tx('خزنة لصور أوراقك على موبايلك بس', 'A vault for your documents, on your phone only')] }]:[]),
    { id:'cards', icon:Share2, title:tx('بطاقات رفيق','Rafeeq cards'), body:tx('بطاقات معلومات مختصرة بروابط جاهزة للمشاركة مع أهلك وصحابك.','Short info cards with links ready to share with family and friends.'), points:[tx('بطاقات بمحتوى من أقسام رفيق','Cards with content from Rafeeq sections'),tx('مشاركة برابط في ثوانٍ','Share by link in seconds')] },
    { id: 'products', icon: ShoppingBag, title: tx('بدّل منتجك','Products & alternatives'), body: tx('دليل للمنتجات وبدائلها بالمصادر وتواريخ المراجعة حيث تتوفر.','A directory of products and their alternatives with sources and review dates where available.'), points: [tx('بحث بالاسم أو الباركود','Search by name or barcode'),tx('بدائل محلية موثقة بالمصادر','Local alternatives documented with sources')] },
    { id: 'ai', icon: Bot, title: tx('مساعد رفيق الذكي', 'Rafeeq assistant'), body: tx('اسأل بالمصري زي ما بتتكلم: «أطلع فيش إزاي؟» أو «أقرب مترو لرمسيس؟» ويرد عليك من بيانات رفيق.', 'Ask in plain Egyptian Arabic and get answers grounded in Rafeeq’s data.'), points: [tx('بيفتكر المحادثة وتكمّل عليها', 'Remembers the conversation'), tx('يرجع لبيانات رفيق، ومش بديل للمصدر الرسمي', 'Uses Rafeeq data and does not replace official sources'), tx('مجاني بعدد أسئلة يومي', 'Free daily questions')] }
  ].map(row => {
    const section=liveSection(live,row.id==='ai'?'ask':row.id,lang)
    const own=featureCopy(siteContent,row.id,lang,{title:row.title,body:row.body})
    return { ...row, title:section.title||own.title, body:own.body, state:section.state, maintenance:section.message }
  }).filter(row=>row.state!=='hidden')
  const active = FEATURES.find(f => f.id === feature) || FEATURES[0]
  const links = [
    active && ['#features', tx('المميزات', 'Features')],
    ...SITE_NAV.map(({ href, ar, en: enLabel }) => [href, tx(ar, enLabel)]),
    ['#how', tx('إزاي تبدأ', 'Get started')],
    cfg.landingShowFaq !== false && ['#faq', tx('الأسئلة', 'FAQ')]
  ].filter(Boolean)

  const FAQ = [...customFaqs,
    [tx('رفيق مجاني؟', 'Is Rafeeq free?'), tx('أيوه، الأقسام الأساسية مجانية.', 'Core sections are free.')],
    [tx('هل رفيق تطبيق حكومي؟', 'Is Rafeeq a government app?'), tx('لأ. رفيق تطبيق مصري مستقل ومش تابع لأي جهة حكومية. المصادر وتواريخ المراجعة بتظهر حيث تتوفر، وفيه بيانات لسه محتاجة تحقق. اتأكد من المصدر الرسمي قبل أي إجراء.', 'Rafeeq is independent, not a government app. Sources and review dates appear where available; some data still needs verification. Check official sources before acting.')],
    [tx('أنزّله إزاي على أندرويد؟', 'How do I install it on Android?'), tx('اضغط «حمّل التطبيق»، افتح الملف بعد ما يخلص، ولو الموبايل سألك اسمح بالتثبيت من المتصفح، وبعدين «تثبيت». التحديثات الجاية بتوصلك من جوه التطبيق.', 'Tap Download, open the file, allow installs from your browser if asked, then Install. Future updates arrive inside the app.')],
    [tx('بيشتغل من غير نت؟', 'Does it work offline?'), tx('صفحات المصحف المحفوظة والخزنة متاحين من غير نت. المساعد الذكي وتحديث الأسعار محتاجين نت.', 'Saved Mushaf pages and the vault work offline. The assistant and fee updates need a connection.')],
    [tx('بياناتي في أمان؟', 'Is my data safe?'), tx('صور الخزنة بتتحفظ على جهازك ومش بتترفع. محادثات المساعد بتتحفظ، فمتكتبش فيها بيانات حساسة. تقدر تحذف حسابك من التطبيق؛ سجلات المعاملات والتدقيق ليها استثناءات موضحة في سياسة الخصوصية.', 'Vault images stay on your device. Assistant chats are stored, so do not enter sensitive data. Account deletion is available in the app; transaction and audit-record exceptions are explained in the privacy policy.')],
  ]

  const autoRotate = useRef(true)
  const hoverPause = useRef(false)
  const featureIds = useRef([])
  useEffect(() => { featureIds.current = FEATURES.map(f => f.id) })
  useEffect(() => {
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const timer = setInterval(() => {
      if (!autoRotate.current || hoverPause.current || document.visibilityState === 'hidden') return
      setFeature(current => {
        const ids = featureIds.current
        const i = ids.indexOf(current)
        return ids[(i + 1) % ids.length] || current
      })
    }, 7000)
    return () => clearInterval(timer)
  }, [])

  const download = { href: dlUrl, label: dlLabel, unavailableLabel: tx('رابط التحميل قريب', 'Download link coming soon'), onDownload: trackDl }
  const selectFeatureByKey = event => {
    const index = FEATURES.findIndex(item => event.target.id === `feature-tab-${item.id}`)
    if (index < 0) return
    const forward = en ? 'ArrowRight' : 'ArrowLeft'
    const back = en ? 'ArrowLeft' : 'ArrowRight'
    let next
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = FEATURES.length - 1
    else if (event.key === forward) next = (index + 1) % FEATURES.length
    else if (event.key === back) next = (index + FEATURES.length - 1) % FEATURES.length
    else return
    event.preventDefault()
    autoRotate.current = false
    const id = FEATURES[next].id
    setFeature(id)
    document.getElementById(`feature-tab-${id}`)?.focus()
  }

  const playTop = tx('احصل عليه على', 'GET IT ON')
  const playName = tx('Google Play', 'Google Play')
  // The APK download always renders; the Play badge sits beside it - a real link once the listing is live, a «soon» chip until then.
  const playHref = playStoreUrl
  const playSoonTop = playStoreUrl ? playTop : tx('قريبًا على', 'SOON ON')
  const heroShot = SHOTS.dark || SHOTS.home

  return (
    <div className="rs-site" dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'}>
      <a href="#site-content" onClick={e=>{e.preventDefault();document.getElementById('site-content')?.focus()}} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-black">{tx('تخطّى للمحتوى', 'Skip to content')}</a>
      {liveNotice&&<p className="rs-notice rs-notice-live">{liveNotice}</p>}
      {copy.landingNotice && <div className="rs-notice rs-notice-cfg">{copy.landingNotice}</div>}

      <header className="rs-nav" onKeyDown={closeMenuOnEscape}>
        <div className="rs-wrap rs-nav-inner">
          <a href="#top" className="rs-logo" aria-label={tx('رفيق', 'Rafeeq')}>
            <img src="/icon.svg" width="38" height="38" alt="" />
            <span>{tx('رفيق', 'Rafeeq')}</span>
          </a>
          <nav aria-label={tx('أقسام الموقع', 'Site sections')} className="rs-nav-links">
            {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="rs-nav-side">
            <span className="hidden sm:inline-flex items-center gap-2">
              <DownloadLink {...download} /><PlayBadge href={playHref} top={playSoonTop} name={playName} size="rs-play-sm" />
            </span>
            <button ref={menuButton} onClick={() => setMenu(m => !m)} className="rs-icon-btn rs-mobile-menu-toggle" aria-controls="site-mobile-nav" aria-expanded={menu}>{menu ? <X size={16} /> : <ChevronDown size={16} />}<span>{tx('القائمة', 'Menu')}</span></button>
          </div>
        </div>
        <nav id="site-mobile-nav" hidden={!menu} aria-label={tx('أقسام الموقع', 'Site sections')} className="rs-mobile-nav lg:hidden">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => {setMenu(false);document.getElementById(href.slice(1))?.focus({preventScroll:true})}}>{label}</a>)}
          <DownloadLink {...download} className="mt-2 w-full" />
          <div className="mt-2"><PlayBadge href={playHref} top={playSoonTop} name={playName} size="rs-play-sm" /></div>
        </nav>
      </header>

      <main id="site-content" tabIndex={-1}>
      <section id="top" className="rs-hero">
        <div className={'rs-wrap rs-hero-grid'+(showMockups?'':' rs-hero-centered')}>
          <div className="rs-hero-copy">
            <span className="rs-pill"><Sparkles size={14} aria-hidden="true" />{tx('رفيق لأندرويد','Rafeeq for Android')}</span>
            <h1 className="rs-h1">{copy.landingTitle || <>{titleLine1}{' '}<br /><span className="rs-accent">{titleLine2}</span></>}</h1>
            <p className="rs-sub">{copy.landingSubtitle || landingCopyDefault('landingSubtitle', lang)}</p>
            {(SERVICE_COUNT > 0 || GOVERNORATE_COUNT > 0) && <p className="rs-facts">
              {SERVICE_COUNT > 0 && <span><b data-rs-count={SERVICE_COUNT}>{SERVICE_COUNT}</b> {tx('خدمة', 'services')}</span>}
              {SERVICE_COUNT > 0 && GOVERNORATE_COUNT > 0 && <span aria-hidden="true">·</span>}
              {GOVERNORATE_COUNT > 0 && <span><b data-rs-count={GOVERNORATE_COUNT}>{GOVERNORATE_COUNT}</b> {tx('محافظة', 'governorates')}</span>}
            </p>}
            <div className="rs-cta-row">
              <DownloadLink {...download} big />
              {active && <a href="#features" className="rs-ghost">{tx('شوف المميزات', 'See features')}<ArrowLeft size={16} className="ltr:rotate-180" /></a>}
            </div>
            <p className="rs-cta-note">{tx('محتاج أندرويد 7 أو أحدث. حوالي 20 ميجا، بينزل من صفحة إصداراتنا على GitHub، وأندرويد بيحذّرك مرتين قبل التثبيت: المتصفح، وبعده Play Protect.','Needs Android 7 or newer. About 20 MB, downloaded from our GitHub releases page, and Android warns you twice before it installs: your browser, then Play Protect.')} <a className="rs-inline-link" href="/install.html">{tx('خطوات التثبيت','Install steps')}</a></p>
            <p className="rs-cta-note">{tx('رفيق دليل مستقل وغير حكومي، ولا يمثل أي جهة رسمية. راجع المصدر الحكومي قبل أي إجراء.', 'Rafeeq is an independent information guide, not a government service. Verify information with the relevant authority before acting.')} <a className="rs-inline-link" href="/official-sources">{tx('المصادر الرسمية','Official references')}</a></p>
            <p className="rs-play-row"><PlayBadge href={playHref} top={playSoonTop} name={playName} size="rs-play-lg" /></p>
            <ul className="rs-trust">
              {[[Check, tx('مجاني', 'Free')], [ShieldCheck, tx('شغال من غير حساب', 'Works without an account')], [BookOpen, tx('مصحف كامل، أوفلاين بعد أول تحميل', 'The full Mushaf, offline after the first download')], [Lock, tx('أوراقك على موبايلك بس', 'Your papers stay on your phone')]].map(([I, l]) => <li key={l}><I size={15} aria-hidden="true" />{l}</li>)}
            </ul>
          </div>
          {showMockups && <>
            <div className="rs-hero-mobile-shot" aria-hidden="true"><Phone src={heroShot} alt="" className="rs-phone-sm" eager /></div>
            <div className="rs-hero-art" aria-hidden="true">
              <div className="rs-hero-glow" />
              <Phone src={heroShot} alt="" className="rs-phone-main" eager />
              {/* family.webp is pruned from the landing bundle and worship.webp carries the capture date, so the
                  back phone is the card screen, which carries neither. */}
              <Phone src={SHOTS.cards} alt="" className="rs-phone-back" />
            </div>
          </>}
        </div>
      </section>

      {HEALTH_FEATURES&&<section className="rs-channel-section" aria-label={tx('اختار النسخة المناسبة','Choose your edition')}>
        <div className="rs-wrap">
          <div className="rs-channel-heading"><p className="rs-eyebrow">{tx('نسختان من رفيق','Two editions')}</p><h2>{tx('نفس التجربة الأساسية، اختار اللي يناسبك','The same core experience, choose your edition')}</h2></div>
          <div className="rs-channel-grid">
            <article className="rs-channel-card rs-channel-full"><span className="rs-channel-kicker">{tx('تحميل مباشر · APK','Direct download · APK')}</span><h3>{tx('رفيق — نسخة الموقع الكاملة','Rafeeq — full website edition')}</h3><p>{tx('الدليل الحكومي والمواصلات والصلاة والمصحف والأدوات، بالإضافة إلى قسم بيتك وولادك والتذكيرات الأسرية. تُثبت مباشرة على أندرويد.', 'Government guides, transit, prayer, Quran and tools, plus the family section and reminders. Install directly on Android.')}</p><DownloadLink {...download} big/></article>
            <article className="rs-channel-card"><span className="rs-channel-kicker">Google Play</span><h3>{tx('رفيق — نسخة المتجر','Rafeeq — store edition')}</h3><p>{tx('الميزات اليومية الأساسية، بدون قسم الأسرة والأدوية والتطعيمات والميزات الطبية. التثبيت والتحديث عن طريق Google Play عند توفرها.', 'Core daily features, without the family, medication, vaccination and medical features. Install and update through Google Play when available.')}</p><PlayBadge href={playHref} top={playSoonTop} name={playName} size="rs-play-lg"/></article>
          </div>
          <p className="rs-channel-foot">{tx('لا تحتاج لتنزيل النسختين؛ اختر قناة التوزيع المناسبة لك. قبل تغيير القناة تحقق من توافق التوقيع واحفظ بياناتك المحلية.', 'Choose one distribution channel. Before switching, check signing compatibility and back up local data.')}</p>
        </div>
      </section>}

      <section className="rs-stats" aria-label={tx('رفيق في لمحة', 'Rafeeq at a glance')}>
        <div className="rs-wrap rs-stats-grid">
          <div className="rs-stat rs-reveal"><span className="rs-stat-num">{tx('مجاني', 'Free')}</span><span className="rs-stat-label">{tx('الأقسام الأساسية', 'The core sections')}</span></div>
          <div className="rs-stat rs-reveal"><span className="rs-stat-num">{tx('من غير حساب', 'No account')}</span><span className="rs-stat-label">{tx('تفتحه وتستخدمه على طول', 'Open it and start')}</span></div>
          <div className="rs-stat rs-reveal"><span className="rs-stat-num">{tx('أوفلاين', 'Offline')}</span><span className="rs-stat-label">{tx('المصحف بعد أول تحميل وبيانات التطبيق الأساسية', 'The Mushaf after the first download, and the core app data')}</span></div>
        </div>
      </section>

      {active&&<section id="features" className="rs-section" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('المميزات', 'Features')}</p>
            <h2 className="rs-h2">{tx('اللي محتاجه كل يوم، مترتب صح', 'What you need every day, organised')}</h2>
            {showMockups && <p className="rs-lead">{tx('اختار قسم وشوف شكله الحقيقي جوه التطبيق.', 'Pick a section to see the real screen.')}</p>}
          </header>
          <div className="rs-tabs rs-reveal" role="tablist" aria-label={tx('أقسام التطبيق', 'App sections')} onKeyDown={selectFeatureByKey}>
            {FEATURES.map(({ id, icon: Icon, title }) => {
              const selected = id === active.id
              return <button type="button" key={id} id={`feature-tab-${id}`} role="tab" tabIndex={selected ? 0 : -1}
                aria-selected={selected} aria-controls="feature-panel" onClick={() => { autoRotate.current = false; setFeature(id) }} className="rs-tab">
                <Icon size={16} aria-hidden="true"/>{title}
              </button>
            })}
          </div>
          <div id="feature-panel" role="tabpanel" aria-labelledby={`feature-tab-${active.id}`} tabIndex={0} className="rs-feature-panel rs-reveal" onMouseEnter={() => { hoverPause.current = true }} onMouseLeave={() => { hoverPause.current = false }} onFocus={() => { hoverPause.current = true }} onBlur={() => { hoverPause.current = false }}>
            <div>
              <div key={active.id} className="rs-fade rs-feature-card">
                <span className="rs-feature-icon"><active.icon size={24} aria-hidden="true" /></span>
                <h3>{active.title}{active.siteOnly && <span className="rs-site-pill">{tx('في نسخة الموقع دلوقتي', 'Site version for now')}</span>}</h3>
                <p>{active.state==='maintenance'?(active.maintenance||tx('القسم تحت الصيانة.','This section is under maintenance.')):active.body}</p>
                <ul className="rs-points">{active.state==='active'&&active.points.map(p => <li key={p}><span className="rs-check"><Check size={12} aria-hidden="true" /></span>{p}</li>)}</ul>
              </div>
            </div>
            {showMockups && active.state==='active' && <div className={'rs-feature-shot'+(SHOTS[active.id]?'':' rs-feature-shot-empty')}>{SHOTS[active.id]&&<Phone key={active.id} src={SHOTS[active.id]} alt={active.title} className="rs-fade" eager />}</div>}
          </div>
        </div>
      </section>}

      <section id="how" className="rs-section" tabIndex={-1} style={{ background: 'var(--rs-bg-2)' }}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('إزاي تبدأ', 'Get started')}</p>
            <h2 className="rs-h2">{tx('3 خطوات وتبقى جاهز', 'Ready in three steps')}</h2>
          </header>
          <ol className="rs-steps">
            {[[Download, tx('حمّل رفيق', 'Download Rafeeq'), tx('من الزرار هنا، والتحديثات الجاية بتوصلك جوه التطبيق.', 'From the button here; updates arrive inside the app.')],
              [ShieldCheck, tx('ادخل بجوجل أو من غير حساب', 'Sign in or skip'), tx('التطبيق شغال من غير حساب. الحساب بيحفظ رسايلك ويديلك كود دعوة.', 'Works without an account. Signing in keeps your messages and gives you an invite code.')],
              [Bot, tx('اختار اللي محتاجه', 'Browse sections'), tx('افتح القسم اللي محتاجه من الصفحة الرئيسية أو البحث.','Open a section from the home screen or search.')]].map(([I, t, b], i) => (
              <li key={t} className="rs-step rs-reveal">
                <span className="rs-step-num" aria-hidden="true">{i + 1}</span>
                <span className="rs-step-icon"><I size={21} aria-hidden="true" /></span>
                <h3>{t}</h3>
                <p>{b}</p>
              </li>))}
          </ol>
        </div>
      </section>

      <section className="rs-section" style={{ paddingBlock: 40 }}>
        <div className="rs-wrap">
          <div className="rs-invite rs-reveal">
            <div>
              <span className="rs-pill"><Gift size={14} aria-hidden="true" />{tx('ادعُ صحابك', 'Invite friends')}</span>
              <h2>{tx('شارك كود دعوتك مع صحابك', 'Share your invite code with friends')}</h2>
              <p>{tx('كودك موجود في صفحة «حسابي». شروط احتساب نقاط الدعوة وقيمتها بتتحدد من الإعدادات الموضحة داخل التطبيق.', 'Your code is on your profile. Referral point amounts and eligibility follow the settings explained in the app.')}</p>
            </div>
            <div className="rs-cta-row">
              <DownloadLink {...download} big />
              <PlayBadge href={playHref} top={playSoonTop} name={playName} />
            </div>
          </div>
        </div>
      </section>

      {cfg.landingShowFaq !== false && <section id="faq" className="rs-section" tabIndex={-1}>
        <div className="rs-wrap">
          <header className="rs-sec-head rs-reveal">
            <p className="rs-eyebrow">{tx('الأسئلة', 'FAQ')}</p>
            <h2 className="rs-h2">{tx('أسئلة بتتسأل كتير', 'Frequently asked')}</h2>
          </header>
          <div className="rs-faq">
            {FAQ.map(([q, a], i) => (
              <div key={i+q} className="rs-faq-item rs-reveal">
                <button onClick={() => setFaq(faq === i ? -1 : i)} aria-expanded={faq === i} aria-controls={`faq-answer-${i}`} className="rs-faq-q">{q}<ChevronDown size={18} aria-hidden="true" /></button>
                <p id={`faq-answer-${i}`} hidden={faq !== i} className="rs-fade rs-faq-a">{a}</p>
              </div>))}
          </div>
        </div>
      </section>}

      <section className="rs-section rs-final rs-reveal">
        <div className="rs-wrap">
          <img src="/icon.svg" width="72" height="72" alt="" />
          <h2 className="rs-h2">{tx('خلّي رفيق معاك في كل مشوار', 'Take Rafeeq on every errand')}</h2>
          <p className="rs-lead">{tx('مجاني، خفيف، وبيتحدث باستمرار.', 'Free, light, and constantly updated.')}</p>
          <div className="rs-cta-row" style={{ justifyContent: 'center' }}>
            <DownloadLink {...download} big />
          </div>
          <p className="rs-play-row"><PlayBadge href={playHref} top={playSoonTop} name={playName} size="rs-play-lg" /></p>
        </div>
      </section>

      </main>
      <footer className="rs-footer">
        <div className="rs-wrap rs-footer-grid">
          <div>
            <div className="rs-logo"><img src="/icon.svg" width="38" height="38" alt="" /><span>{tx('رفيق', 'Rafeeq')}</span></div>
            <p>{tx('رفيق تطبيق مصري مستقل وغير رسمي، ومش بيمثل أي جهة حكومية. راجع المصدر الرسمي دائماً قبل أي إجراء.', 'Rafeeq is an independent, unofficial initiative and does not represent any government body. Always verify with official sources.')}</p>
          </div>
          <div>
            <h4>{tx('أدلة', 'Guides')}</h4>
            <ul>
              {[...SITE_NAV.map(({ href, ar, en: enLabel }) => [href, tx(ar, enLabel)]), ['#features', tx('المميزات', 'Features')], ['#how', tx('إزاي بيشتغل', 'How it works')], ['#faq', tx('الأسئلة الشائعة', 'FAQ')]].map(([h, l]) => <li key={h}><a href={h}>{l}</a></li>)}
            </ul>
          </div>
          <div>
            <h4>{tx('الخصوصية والدعم', 'Privacy & support')}</h4>
            <ul>
              <li><a href="/help/">{tx('المساعدة','Help')}</a></li>
              <li><a href="/about/">{tx('عن رفيق','About Rafeeq')}</a></li>
              <li><a href="/install.html">{tx('خطوات التثبيت','Install steps')}</a></li>
              {/* The public site always serves the full policy: the Play copy hides the health sections a website visitor can read about (decision 8 Dec 2026). */}
              <li><a href="/privacy.html">{tx('سياسة الخصوصية', 'Privacy policy')}</a></li>
              <li><a href="/official-sources">{tx('المصادر الحكومية', 'Government references')}</a></li>
              <li><a href="/terms.html">{tx('شروط الاستخدام', 'Terms of use')}</a></li>
              <li><a href="/delete-account.html">{tx('حذف الحساب', 'Delete account')}</a></li>
              <li><a href="mailto:rafeeqapp.eg@gmail.com" dir="ltr">rafeeqapp.eg@gmail.com</a></li>
              {cfg.landingShowSupport !== false && (pricing?.instapayEnabled !== false || pricing?.paypalEnabled !== false) && <li><a href="/support/">{tx('ادعمنا','Support us')}</a></li>}
            </ul>
            {!!socials.length && <div className="rs-socials">{socials.map(([e, a, u]) => <a key={e} href={u} target="_blank" rel="noreferrer" aria-label={en ? e : a} title={en ? e : a}>{SOCIAL_LOGO_PATHS[e.toLowerCase()]?<SocialLogo platform={e.toLowerCase()} />:(en ? e : a)}</a>)}</div>}
          </div>
        </div>
        <p className="rs-copy">© {new Date().getFullYear()} رفيق</p>
      </footer>

      {installHelp && <div className="rs-install" role="dialog" aria-labelledby="install-help-title">
        <div className="rs-fade rs-install-card">
          <div className="rs-install-head"><p id="install-help-title">{tx('تثبيت رفيق على أندرويد', 'Install Rafeeq on Android')}</p><button onClick={closeInstallHelp} aria-label={tx('إغلاق', 'Close')} className="rs-icon-btn"><X size={18} /></button></div>
          <ol>
            <li>{tx('افتح الملف من الإشعارات أو «التنزيلات».', 'Open the file from notifications or Downloads.')}</li>
            <li>{tx('لو ظهر تحذير، اختار «الإعدادات» واسمح بالتثبيت من المتصفح.', 'If warned, allow installs from your browser in Settings.')}</li>
            <li>{tx('اضغط «تثبيت» وبعدين «فتح».', 'Tap Install, then Open.')}</li>
          </ol>
        </div>
      </div>}
    </div>
  )
}


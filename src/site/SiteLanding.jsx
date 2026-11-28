import { usePublishedConfig } from '../utils/publishedConfig'
import { HEALTH_FEATURES } from '../utils/features'
import { liveConfiguration, liveSection } from '../utils/liveControl'
import { entitlementPolicy } from '../utils/entitlements'
// Public marketing site (rafeeq web root). Real app screenshots live in /public/landing/screens and
// are regenerated from the running app, so the site always shows the actual product.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, Bot, Check, ChevronDown, Download, Gift, Landmark, Lock, Moon, ShieldCheck, Share2, ShoppingBag, Smartphone, Sparkles, Star, Sun, Train, Users, Wifi, X } from 'lucide-react'
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore'
import { db, ensureAuth } from '../firebase'
import { APK_URL, INSTAPAY, PAYPAL } from '../config'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { resolveLandingSettings } from './settings'
import { normalizeSiteContent, featureCopy } from '../utils/siteContent'
import { InstaPayLogo, PayPalLogo } from '../components/PayBrandLogos'
import './site.css'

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
  return (
    <div className={'rs-phone ' + className}>
      <div className="rs-phone-screen"><img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width="390" height="844" /></div>
    </div>
  )
}

function Section({ id, eyebrow, title, sub, children, className = '' }) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={'rs-section ' + className}>
      <div className="rs-wrap">
        {(eyebrow || title) && <header className="mx-auto mb-10 max-w-2xl text-center">
          {eyebrow && <p className="mb-3 text-[13px] font-bold tracking-wide text-brand dark:text-brand-light">{eyebrow}</p>}
          {title && <h2 className="text-[28px] font-extrabold leading-[1.35] text-nile sm:text-[36px] dark:text-white">{title}</h2>}
          {sub && <p className="mt-3 text-[15px] leading-8 text-slate-600 dark:text-slate-300">{sub}</p>}
        </header>}
        {children}
      </div>
    </section>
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

export default function SiteLanding({ theme = 'light', setTheme = () => {} }) {
  const lang='ar'
  const en = lang === 'en'
  const tx = (ar, e) => (en ? e : ar)
  const live=usePublishedConfig('liveControl',liveConfiguration)
  const policy=usePublishedConfig('entitlements',entitlementPolicy)
  const siteContent=usePublishedConfig('siteContent',normalizeSiteContent)
  const liveNotice=live?.banner?.showOnSite&&(en?live.banner.textEn:live.banner.text)
  const [cfg, setCfg] = useState({ apkUrl: APK_URL, playStoreUrl: '', fbUrl: '', igUrl: '', ttUrl: '', ytUrl: '', landingTitle: '', landingSubtitle: '', landingBadge: '', landingCta: '', landingNotice: '', landingShowPlans: true, landingShowFaq: true, landingShowSupport: true, proPriceMonthly: 39, proPriceYearly: 299 })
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
    fetch('/api/account?action=android_release',{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{
      if(data?.packageName==='eg.rafeeq.app'&&/^\d+\.\d+\.\d+$/.test(data.version)&&Number.isSafeInteger(data.build)&&data.build>0&&isValidHttpsUrl(data.apkUrl))setAndroidRelease(data)
    }).catch(()=>{})
    getDoc(doc(db, 'settings', 'pricing')).then(snapshot => { if (snapshot.exists()) setPricing(snapshot.data()) }).catch(() => {})
    try { getDoc(doc(db, 'settings', 'app')).then(d => { if (d.exists()) { const x = d.data(); setCfg(c => ({ ...c, ...x, apkUrl: x.apkUrl || APK_URL })) } }).catch(() => {}) } catch {}
    try { if (!sessionStorage.getItem('rfq_visit_logged')) { sessionStorage.setItem('rfq_visit_logged', '1'); ensureAuth().then(u => u?.uid && addDoc(collection(db, 'events'), { p: 'landing_visit', ts: serverTimestamp(), u: u.uid })).catch(() => {}) } } catch {}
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

  const { showMockups, copy, customFaqs } = resolveLandingSettings(cfg, pricing, lang, APK_URL)
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '')
  const dlUrl = androidRelease?.apkUrl || APK_URL
  const dlLabel = copy.landingCta || (isAndroid ? tx('حمّل APK لأندرويد الآن', 'Download Android APK Now') : tx('حمّل التطبيق لأندرويد', 'Download for Android'))
  const trackDl = event => { lastDownload.current = event.currentTarget; try { ensureAuth().then(u => u?.uid && addDoc(collection(db, 'events'), { p: 'landing_download', ts: serverTimestamp(), u: u.uid })).catch(() => {}) } catch {} setInstallHelp(true) }
  const socials = [['Facebook', 'فيسبوك', cfg.fbUrl || 'https://www.facebook.com/app.rafeeq'], ['Instagram', 'إنستجرام', cfg.igUrl || 'https://www.instagram.com/app.rafeeq'], ['TikTok', 'تيك توك', cfg.ttUrl || 'https://www.tiktok.com/@app.rafeeq'], ['Threads', 'ثريدز', cfg.threadsUrl || 'https://www.threads.com/@app.rafeeq'], ['X', 'إكس', cfg.xUrl || 'https://x.com/app_rafeeq'], ['YouTube', 'يوتيوب', cfg.ytUrl]].filter(([, , href]) => isValidHttpsUrl(href))
  const dark = theme === 'dark' || theme === 'amoled' || (theme === 'system' && typeof document !== 'undefined' && document.documentElement.classList.contains('dark'))

  const FEATURES = [
    { id: 'services', icon: Landmark, title: tx('المصالح الحكومية', 'Government services'), body: tx('أدلة للأوراق والخطوات والرسوم المتاحة، مع مصادر وتواريخ مراجعة حيث تتوفر. اتأكد من الجهة الرسمية قبل ما تروح.', 'Guides to available papers, steps and fees, with sources and review dates where available. Check with the official authority before visiting.'), points: [tx('البطاقة والفيش والجواز والمرور والشهر العقاري', 'ID, criminal record, passport, traffic and notary services'), tx('الرسوم المتاحة بتاريخ مراجعتها، وغير المؤكدة معلّمة بوضوح', 'Available fees with review dates; unconfirmed clearly flagged'), tx('شارك المطلوب مع أي حد على واتساب', 'Share the checklist on WhatsApp')] },
    { id: 'transit', icon: Train, title: tx('المواصلات', 'Getting around'), body: tx('أروح إزاي؟ المترو والمونوريل والترددي والقطارات ومواقف المحافظات، في شاشة واحدة.', 'Metro, monorail, BRT, trains and regional hubs in one screen.'), points: [tx('محطات المترو والتحويلات وأسعار التذاكر', 'Metro stations, transfers and fares'), tx('أقرب محطة لموقعك', 'Nearest station to you'), tx('خطوط يقترحها الناس ويراجعها فريق رفيق', 'Community-suggested routes, reviewed by the team')] },
    { id: 'worship', icon: BookOpen, title: tx('الصلاة والمصحف', 'Prayer & Quran'), body: tx('مواقيت الصلاة لمحافظتك بتنبيه صوتي، وصفحات المصحف المحفوظة للقراءة أوفلاين، والأذكار والمسبحة.', 'Prayer times with audio alerts, saved Mushaf pages for offline reading, adhkar and tasbih.'), points: [tx('احفظ صفحات المصحف للقراءة من غير نت', 'Save Mushaf pages to read offline'), tx('تنبيه لكل صلاة تختار صوته', 'Per-prayer alert with your chosen sound'), tx('اتجاه القبلة ومنظم ختمة', 'Qibla and a khatma planner')] },
    ...(HEALTH_FEATURES?[{ id: 'family', icon: Users, title: tx('بيتك وولادك', 'Family care'), body: tx('تطعيمات الأطفال ومواعيد الأدوية في مكان واحد، مع تذكيرات حسب إعدادات جهازك.', 'Vaccines and medicine schedules with reminders based on your device settings.'), points: [tx('متابعة تطعيمات كل طفل مع توضيح حدود التحقق', 'Track each child’s vaccines with verification limits shown'), tx('تذكير الأدوية بالمعاد', 'Medicine reminders on time'), tx('خزنة لصور أوراقك على موبايلك بس', 'A vault for your documents, on your phone only')] }]:[]),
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
    ['#how', tx('إزاي تبدأ', 'Get started')],
    cfg.landingShowPlans !== false && ['#pro', tx('رفيق برو', 'Pro')],
    cfg.landingShowFaq !== false && ['#faq', tx('الأسئلة', 'FAQ')]
  ].filter(Boolean)

  const FAQ = [...customFaqs,
    [tx('رفيق مجاني؟', 'Is Rafeeq free?'), tx('أيوه، الأقسام الأساسية مجانية. باقة «رفيق برو» اختيارية، ومزاياها وحدود الاستخدام موضحة جوه التطبيق.', 'Core sections are free. Pro is optional; its features and usage limits are explained in the app.')],
    [tx('هل رفيق تطبيق حكومي؟', 'Is Rafeeq a government app?'), tx('لأ. رفيق مبادرة مستقلة ومش تابع لأي جهة حكومية. المصادر وتواريخ المراجعة بتظهر حيث تتوفر، وفيه بيانات لسه محتاجة تحقق. اتأكد من المصدر الرسمي قبل أي إجراء.', 'Rafeeq is independent, not a government app. Sources and review dates appear where available; some data still needs verification. Check official sources before acting.')],
    [tx('أنزّله إزاي على أندرويد؟', 'How do I install it on Android?'), tx('اضغط «حمّل التطبيق»، افتح الملف بعد ما يخلص، ولو الموبايل سألك اسمح بالتثبيت من المتصفح، وبعدين «تثبيت». التحديثات الجاية بتوصلك من جوه التطبيق.', 'Tap Download, open the file, allow installs from your browser if asked, then Install. Future updates arrive inside the app.')],
    [tx('بيشتغل من غير نت؟', 'Does it work offline?'), tx('صفحات المصحف المحفوظة والخزنة متاحين من غير نت. المساعد الذكي وتحديث الأسعار محتاجين نت.', 'Saved Mushaf pages and the vault work offline. The assistant and fee updates need a connection.')],
    [tx('بياناتي في أمان؟', 'Is my data safe?'), tx('صور الخزنة بتتحفظ على جهازك ومش بتترفع. محادثات المساعد بتتحفظ، فمتكتبش فيها بيانات حساسة. تقدر تحذف حسابك من التطبيق؛ سجلات المعاملات والتدقيق ليها استثناءات موضحة في سياسة الخصوصية.', 'Vault images stay on your device. Assistant chats are stored, so do not enter sensitive data. Account deletion is available in the app; transaction and audit-record exceptions are explained in the privacy policy.')],
  ]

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
    const id = FEATURES[next].id
    setFeature(id)
    document.getElementById(`feature-tab-${id}`)?.focus()
  }

  return (
    <div className="rs-site" dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'}>
      <a href="#site-content" onClick={e=>{e.preventDefault();document.getElementById('site-content')?.focus()}} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 dark:focus:bg-night-2">{tx('تخطّى للمحتوى', 'Skip to content')}</a>
      {liveNotice&&<p className="bg-mint-wash px-4 py-2 text-center text-sm font-bold text-nile">{liveNotice}</p>}
      {copy.landingNotice && <div className="bg-brand px-4 py-2 text-center text-[13px] font-semibold text-white">{copy.landingNotice}</div>}

      <header className="rs-nav" onKeyDown={closeMenuOnEscape}>
        <div className="rs-wrap flex h-16 items-center gap-4">
          <a href="#top" className="flex shrink-0 items-center gap-2.5" aria-label={tx('رفيق', 'Rafeeq')}>
            <img src="/icon.svg" width="36" height="36" alt="" className="rounded-[28%]" />
            <span className="text-[17px] font-extrabold text-nile dark:text-white">{tx('رفيق', 'Rafeeq')}</span>
          </a>
          <nav aria-label={tx('أقسام الموقع', 'Site sections')} className="ms-3 hidden items-center gap-4 text-[14px] font-semibold text-slate-600 lg:flex dark:text-slate-300">
            {links.map(([href, label]) => <a key={href} href={href} className="hover:text-brand">{label}</a>)}
          </nav>
          <div className="ms-auto flex items-center gap-1.5">
            <button onClick={() => setTheme(dark ? 'light' : 'dark')} className="rs-icon-btn" aria-label={tx('تغيير المظهر', 'Toggle theme')}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
            <span className="hidden sm:inline-flex"><DownloadLink {...download} /></span>
            <button ref={menuButton} onClick={() => setMenu(m => !m)} className="rs-icon-btn rs-mobile-menu-toggle gap-1 px-3 text-[13px] font-bold" style={{ width: 'auto' }} aria-controls="site-mobile-nav" aria-expanded={menu}>{menu ? <X size={16} /> : <ChevronDown size={16} />}<span>{tx('القائمة', 'Menu')}</span></button>
          </div>
        </div>
        <nav id="site-mobile-nav" hidden={!menu} aria-label={tx('أقسام الموقع', 'Site sections')} className="border-t border-line bg-white px-4 py-3 lg:hidden dark:border-night-line dark:bg-night-2">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => {setMenu(false);document.getElementById(href.slice(1))?.focus({preventScroll:true})}} className="block py-2.5 text-[15px] font-semibold text-nile dark:text-white">{label}</a>)}
          <DownloadLink {...download} className="mt-2 w-full justify-center" />
        </nav>
      </header>

      <main id="site-content" tabIndex={-1}>
      <section id="top" className="rs-hero">
        <div className={'rs-wrap grid items-center gap-12 pb-16 pt-14 lg:pb-20 lg:pt-12 '+(showMockups?'lg:grid-cols-[1.05fr_.95fr]':'justify-items-center')}>
          <div className={showMockups?'text-center lg:text-start':'max-w-2xl text-center'}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12px] font-bold text-mint"><Sparkles size={14} />{androidRelease?tx(`Android · الإصدار ${androidRelease.version}`,`Android · Version ${androidRelease.version}`):tx('رفيق لأندرويد','Rafeeq for Android')}</span>
            <h1 className="mt-5 text-[38px] font-extrabold leading-[1.3] sm:text-[52px]" style={{ color: '#fff' }}>{copy.landingTitle || <>{tx('كل مشاويرك ومصالحك', 'Every errand and service')}<br /><span className="text-brand-light">{tx('في تطبيق واحد', 'in one app')}</span></>}</h1>
            <p className="mx-auto mt-5 max-w-xl text-[16px] leading-8 text-white/80 lg:mx-0">{copy.landingSubtitle || tx('ورق المصالح الحكومية ورسومها، المترو والمواصلات، مواقيت الصلاة والمصحف، وتطعيمات ولادك. رفيق بيوفّر عليك اللف والسؤال.', 'Government papers and fees, metro and transit, prayer times and the Mushaf, and your kids’ vaccines. Rafeeq saves you the running around.')}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <DownloadLink {...download} big />
              {active && <a href="#features" className="rs-ghost">{tx('شوف المميزات', 'See features')}<ArrowLeft size={16} className="ltr:rotate-180" /></a>}
            </div>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] font-semibold text-white/75 lg:justify-start">
              {[[Check, tx('مجاني', 'Free')], [Wifi, tx('بعض المزايا أوفلاين', 'Some features work offline')], [Lock, tx('أوراقك على موبايلك بس', 'Your papers stay on your phone')], [Smartphone, tx('معمول لمصر', 'Made for Egypt')]].map(([I, l]) => <li key={l} className="flex items-center gap-1.5"><I size={15} className="text-brand-light" />{l}</li>)}
            </ul>
          </div>
          {showMockups && <><div className="flex justify-center lg:hidden" aria-hidden="true"><Phone src={dark ? SHOTS.dark : SHOTS.home} alt="" className="rs-phone-sm" eager /></div>
          <div className="rs-hero-art" aria-hidden="true">
            <Phone src={dark ? SHOTS.dark : SHOTS.home} alt="" className="rs-phone-main" eager />
            {liveSection(live,'cards').state==='active'?<Phone src={SHOTS.cards} alt="" className="rs-phone-back" />:
              liveSection(live,'worship').state==='active'&&<Phone src={SHOTS.worship} alt="" className="rs-phone-back" />}
          </div></>}
        </div>
      </section>

      {active&&<Section id="features" eyebrow={tx('المميزات', 'Features')} title={tx('اللي محتاجه كل يوم، مترتب صح', 'What you need every day, organised')} sub={showMockups?tx('اختار قسم وشوف شكله الحقيقي جوه التطبيق.', 'Pick a section to see the real screen.'):undefined}>
        <div className="flex flex-wrap justify-center gap-2 lg:justify-start" role="tablist" aria-label={tx('أقسام التطبيق', 'App sections')} onKeyDown={selectFeatureByKey}>
          {FEATURES.map(({ id, icon: Icon, title }) => {
            const selected = id === active.id
            return <button type="button" key={id} id={`feature-tab-${id}`} role="tab" tabIndex={selected ? 0 : -1}
              aria-selected={selected} aria-controls="feature-panel" onClick={() => setFeature(id)}
              className={'flex min-h-11 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ' + (selected ? 'bg-nile text-white shadow-md dark:bg-brand' : 'bg-white text-slate-600 ring-1 ring-line hover:text-nile dark:bg-night-2 dark:text-slate-300 dark:ring-night-line')}>
              <Icon size={16} aria-hidden="true"/>{title}
            </button>
          })}
        </div>
        <div id="feature-panel" role="tabpanel" aria-labelledby={`feature-tab-${active.id}`} tabIndex={0} className={'mt-8 grid items-center gap-8 rounded-2xl '+(showMockups?'lg:grid-cols-[1fr_auto]':'')}>
          <div className="min-w-0">
            <div key={active.id} className="rs-fade rounded-[24px] border border-line bg-white p-6 sm:p-8 dark:border-night-line dark:bg-night-2">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/15 dark:text-brand-light"><active.icon size={22} /></span>
              <h3 className="mt-4 text-[22px] font-extrabold text-nile dark:text-white">{active.title}</h3>
              <p className="mt-2 text-[15px] leading-8 text-slate-600 dark:text-slate-300">{active.state==='maintenance'?(active.maintenance||tx('القسم تحت الصيانة.','This section is under maintenance.')):active.body}</p>
              <ul className="mt-5 space-y-3">{active.state==='active'&&active.points.map(p => <li key={p} className="flex items-start gap-2.5 text-[15px] text-nile dark:text-slate-100"><span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-white"><Check size={12} /></span>{p}</li>)}</ul>
            </div>
          </div>
          {showMockups && active.state==='active' && SHOTS[active.id] && <div className="mx-auto"><Phone key={active.id} src={SHOTS[active.id]} alt={active.title} className="rs-fade" /></div>}
        </div>
      </Section>}

      <Section id="how" className="bg-white dark:bg-night-2" eyebrow={tx('إزاي تبدأ', 'Get started')} title={tx('3 خطوات وتبقى جاهز', 'Ready in three steps')}>
        <ol className="grid gap-5 md:grid-cols-3">
          {[[Download, tx('حمّل رفيق', 'Download Rafeeq'), tx('من الزرار هنا، والتحديثات الجاية بتوصلك جوه التطبيق.', 'From the button here; updates arrive inside the app.')],
            [ShieldCheck, tx('ادخل بجوجل أو من غير حساب', 'Sign in or skip'), tx('التطبيق شغال من غير حساب. الحساب بيحفظ رسايلك ويديلك كود دعوة.', 'Works without an account. Signing in keeps your messages and gives you an invite code.')],
            [Bot, tx('اختار اللي محتاجه', 'Browse sections'), tx('افتح القسم اللي محتاجه من الصفحة الرئيسية أو البحث.','Open a section from the home screen or search.')]].map(([I, t, b], i) => (
            <li key={t} className="relative rounded-[22px] border border-line bg-paper p-6 dark:border-night-line dark:bg-night">
              <span className="rf-num absolute top-5 text-[44px] font-extrabold leading-none text-brand/15 [inset-inline-end:20px]">{i + 1}</span>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand text-white"><I size={20} /></span>
              <h3 className="mt-4 text-[18px] font-bold text-nile dark:text-white">{t}</h3>
              <p className="mt-1.5 text-[14px] leading-7 text-slate-600 dark:text-slate-300">{b}</p>
            </li>))}
        </ol>
      </Section>

      <Section>
        <div className="grid items-center gap-8 overflow-hidden rounded-[28px] bg-nile p-8 text-white sm:p-12 lg:grid-cols-[1fr_auto]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[12px] font-bold text-brass"><Gift size={14} />{tx('ادعُ صحابك', 'Invite friends')}</span>
            <h2 className="mt-4 text-[26px] font-extrabold leading-snug sm:text-[32px]" style={{ color: '#fff' }}>{tx('شارك كود دعوتك مع صحابك', 'Share your invite code with friends')}</h2>
            <p className="mt-3 max-w-xl text-[15px] leading-8 text-white/75">{tx('كودك موجود في صفحة «حسابي». شروط احتساب نقاط الدعوة وقيمتها بتتحدد من الإعدادات الموضحة داخل التطبيق.', 'Your code is on your profile. Referral point amounts and eligibility follow the settings explained in the app.')}</p>
          </div>
          <DownloadLink {...download} big className="justify-self-center" />
        </div>
      </Section>

      {cfg.landingShowPlans !== false && <Section id="pro" className="bg-white dark:bg-night-2" eyebrow={tx('الباقات', 'Plans')} title={tx('مجاني للكل، وبرو لمزايا أكتر', 'Free for everyone, Pro for more')}>
        <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
          <div className="rounded-[24px] border border-line bg-paper p-7 dark:border-night-line dark:bg-night">
            <h3 className="text-[18px] font-bold text-nile dark:text-white">{tx('مجاني', 'Free')}</h3>
            <p className="mt-1 text-[32px] font-extrabold text-nile dark:text-white">0 <span className="text-[15px] font-semibold text-slate-500">{tx('جنيه', 'EGP')}</span></p>
            <ul className="mt-5 space-y-2.5 text-[14px] text-slate-700 dark:text-slate-200">{[(HEALTH_FEATURES?tx('كل المصالح والمواصلات والصلاة والأسرة', 'All services, transit, prayer and family'):tx('كل المصالح والمواصلات والصلاة', 'All services, transit and prayer')), tx(`خزنة بسعة ${policy.freeDocuments} مستند في المجاني`, `Vault with ${policy.freeDocuments} document slots on Free`), tx('المساعد الذكي بعدد أسئلة يومي', 'Assistant with daily questions'), tx('المجتمع والنقاط وكود الدعوة', 'Community, points and invite code')].map(p => <li key={p} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-brand" />{p}</li>)}</ul>
          </div>
          <div className="relative rounded-[24px] border-2 border-brass bg-white p-7 shadow-[0_24px_60px_-34px_rgba(138,106,43,.6)] dark:bg-night-2">
            <span className="absolute -top-3 rounded-full bg-brass px-3 py-1 text-[11px] font-extrabold text-nile [inset-inline-start:24px]"><Star size={11} className="-mt-0.5 me-1 inline" />{tx('رفيق برو', 'Rafeeq Pro')}</span>
            <h3 className="text-[18px] font-bold text-nile dark:text-white">{tx('برو', 'Pro')}</h3>
            <ul className="mt-5 space-y-2.5 text-[14px] text-slate-700 dark:text-slate-200">{[tx(`خزنة بسعة لحد ${policy.proDocuments} مستند`, `Vault with up to ${policy.proDocuments} document slots`), tx('سمات ألوان حصرية وأفاتارات وإطارات متحركة', 'Exclusive themes, avatars and animated frames'), tx('اسم متوهج وشارة «رفيق برو» في المجتمع', 'Glowing name and Pro badge in the community'), (HEALTH_FEATURES?tx('أسئلة أكتر للمساعد يومياً ومشاركة الأسرة مع شريكك', 'More daily assistant questions and family sharing'):tx('أسئلة أكتر للمساعد يومياً', 'More daily assistant questions'))].map(p => <li key={p} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-brass-deep dark:text-brass" />{p}</li>)}</ul>
          </div>
        </div>
      </Section>}

      {cfg.landingShowFaq !== false && <Section id="faq" eyebrow={tx('الأسئلة', 'FAQ')} title={tx('أسئلة بتتسأل كتير', 'Frequently asked')}>
        <div className="mx-auto max-w-3xl divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-white dark:divide-night-line dark:border-night-line dark:bg-night-2">
          {FAQ.map(([q, a], i) => (
            <div key={i+q}>
              <button onClick={() => setFaq(faq === i ? -1 : i)} aria-expanded={faq === i} aria-controls={`faq-answer-${i}`} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-start text-[16px] font-bold text-nile dark:text-white">{q}<ChevronDown size={18} className={'shrink-0 text-slate-400 transition-transform ' + (faq === i ? 'rotate-180' : '')} /></button>
              <p id={`faq-answer-${i}`} hidden={faq !== i} className="rs-fade px-6 pb-5 text-[15px] leading-8 text-slate-600 dark:text-slate-300">{a}</p>
            </div>))}
        </div>
      </Section>}

      <section className="rs-hero">
        <div className="rs-wrap py-16 text-center">
          <img src="/icon.svg" width="64" height="64" alt="" className="mx-auto rounded-[28%] shadow-lg" />
          <h2 className="mt-5 text-[28px] font-extrabold sm:text-[36px]" style={{ color: '#fff' }}>{tx('خلّي رفيق معاك في كل مشوار', 'Take Rafeeq on every errand')}</h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-8 text-white/75">{tx('مجاني، خفيف، وبيتحدث باستمرار.', 'Free, light, and constantly updated.')}</p>
          <div className="mt-7 flex justify-center"><DownloadLink {...download} big /></div>
        </div>
      </section>

      </main>
      <footer className="border-t border-line bg-white dark:border-night-line dark:bg-night-2">
        <div className="rs-wrap grid gap-8 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5"><img src="/icon.svg" width="34" height="34" alt="" className="rounded-[28%]" /><span className="text-[17px] font-extrabold text-nile dark:text-white">{tx('رفيق', 'Rafeeq')}</span></div>
            <p className="mt-3 max-w-sm text-[13px] leading-7 text-slate-500 dark:text-slate-400">{tx('رفيق مبادرة مستقلة وغير رسمية، ومش بيمثل أي جهة حكومية. راجع المصدر الرسمي دائماً قبل أي إجراء.', 'Rafeeq is an independent, unofficial initiative and does not represent any government body. Always verify with official sources.')}</p>
          </div>
          <div>
            <p className="mb-3 text-[13px] font-bold text-nile dark:text-white">{tx('أدلة', 'Guides')}</p>
            <ul className="space-y-2 text-[14px] text-slate-600 dark:text-slate-300">
              {[['/services', tx('المصالح الحكومية', 'Government services')], ['/transit', tx('المواصلات', 'Transit')], ['/schools', tx('المدارس', 'Schools')], ['/help', tx('المساعدة', 'Help')], ['/about', tx('عن رفيق', 'About')]].map(([h, l]) => <li key={h}><a href={h} className="hover:text-brand">{l}</a></li>)}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-[13px] font-bold text-nile dark:text-white">{tx('الخصوصية والدعم', 'Privacy & support')}</p>
            <ul className="space-y-2 text-[14px] text-slate-600 dark:text-slate-300">
              <li><a href="/privacy.html" className="hover:text-brand">{tx('سياسة الخصوصية', 'Privacy policy')}</a></li>
              <li><a href="/delete-account.html" className="hover:text-brand">{tx('حذف الحساب', 'Delete account')}</a></li>
              <li><a href="mailto:rafeeqapp.eg@gmail.com" className="hover:text-brand" dir="ltr">rafeeqapp.eg@gmail.com</a></li>
            </ul>
            {cfg.landingShowSupport !== false && <div className="mt-4 flex flex-wrap gap-2">
              {pricing?.instapayEnabled!==false&&<a href={INSTAPAY} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[12px] font-bold text-white"><InstaPayLogo />{tx('ادعمنا (تبرع اختياري)', 'Support (optional donation)')}</a>}
              {pricing?.paypalEnabled!==false&&<a href={PAYPAL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-paper px-3 py-1.5 text-[12px] font-bold text-nile dark:bg-night dark:text-white"><PayPalLogo />PayPal</a>}
            </div>}
            {!!socials.length && <div className="mt-3 flex flex-wrap gap-2">{socials.map(([e, a, u]) => <a key={e} href={u} target="_blank" rel="noreferrer" aria-label={en ? e : a} title={en ? e : a} className="grid h-9 min-w-9 place-items-center rounded-lg bg-paper px-2 text-[12px] font-bold text-nile hover:text-brand dark:bg-night dark:text-slate-200">{SOCIAL_LOGO_PATHS[e.toLowerCase()]?<SocialLogo platform={e.toLowerCase()} />:(en ? e : a)}</a>)}</div>}
          </div>
        </div>
        <p className="border-t border-line py-4 text-center text-[12px] text-slate-500 dark:border-night-line dark:text-slate-400" dir="ltr">© {new Date().getFullYear()} Rafeeq</p>
      </footer>

      {installHelp && <div className="fixed inset-x-0 bottom-0 z-50 p-3 sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm" role="dialog" aria-labelledby="install-help-title">
        <div className="rs-fade rounded-2xl border border-line bg-white p-4 shadow-2xl dark:border-night-line dark:bg-night-2">
          <div className="flex items-start justify-between gap-3"><p id="install-help-title" className="text-[15px] font-bold text-nile dark:text-white">{tx('تثبيت رفيق على أندرويد', 'Install Rafeeq on Android')}</p><button onClick={closeInstallHelp} aria-label={tx('إغلاق', 'Close')} className="rs-icon-btn shrink-0 text-slate-400"><X size={18} /></button></div>
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-[13px] leading-6 text-slate-600 dark:text-slate-300">
            <li>{tx('افتح الملف من الإشعارات أو «التنزيلات».', 'Open the file from notifications or Downloads.')}</li>
            <li>{tx('لو ظهر تحذير، اختار «الإعدادات» واسمح بالتثبيت من المتصفح.', 'If warned, allow installs from your browser in Settings.')}</li>
            <li>{tx('اضغط «تثبيت» وبعدين «فتح».', 'Tap Install, then Open.')}</li>
          </ol>
        </div>
      </div>}
    </div>
  )
}

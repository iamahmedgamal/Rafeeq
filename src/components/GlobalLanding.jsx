import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore'
import {
  Activity, ArrowLeftRight, Baby, BookOpen, CheckCircle2, ChevronDown,
  Download, FileText, Globe, Landmark, MapPin, Moon, Search, ShieldCheck,
  Sparkles, Sun, Train, Volume2
} from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { APP_VERSION } from '../utils/updater'
import { BUILTIN } from '../data/services'
import { METRO_LINES, solveMetroRoute } from '../data/transit'
import LandingMockups from './LandingMockups'
import { InstaPayLogo, PayPalLogo } from './PayBrandLogos'

const ALL_METRO_STATIONS = Array.from(new Set(METRO_LINES.flatMap(l => l.stations))).sort((a, b) => a.localeCompare(b, 'ar'))

export default function GlobalLanding({
  theme = 'light',
  setTheme = () => {},
  lang = 'ar',
  setLang = () => {},
  t = k => k,
  Logo,
  APK_URL = '',
  INSTAPAY = '',
  PAYPAL = ''
}) {
  const isEn = lang === 'en'
  const [cfg, setCfg] = useState({
    apkUrl: APK_URL,
    playStoreUrl: '',
    fbUrl: '',
    igUrl: '',
    ttUrl: '',
    ytUrl: '',
    landingTitle: '',
    landingSubtitle: '',
    landingBadge: '',
    landingCta: '',
    landingNotice: '',
    landingShowMockups: true,
    landingShowPlans: true,
    landingShowFaq: true,
    landingShowSupport: true,
    proPriceMonthly: 49,
    proPriceYearly: 399
  })

  // Live Sandbox Demo states
  const [demoTab, setDemoTab] = useState('metro')
  const [mFrom, setMFrom] = useState('عدلي منصور')
  const [mTo, setMTo] = useState('السادات')
  const [svcQuery, setSvcQuery] = useState('')
  const [infoModal, setInfoModal] = useState(null) // 'sources' | 'status' | 'changelog' | 'report' | null
  const [openFaq, setOpenFaq] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [reportText, setReportText] = useState('')
  const [reportStatus, setReportStatus] = useState('')

  useEffect(() => {
    try {
      getDoc(doc(db, 'settings', 'app')).then(d => {
        if (d.exists()) {
          const x = d.data()
          setCfg(c => ({ ...c, ...x, apkUrl: x.apkUrl || APK_URL }))
        }
      }).catch(() => {})
    } catch {}
    try {
      if (!sessionStorage.getItem('rfq_visit_logged')) {
        sessionStorage.setItem('rfq_visit_logged', '1')
        ensureAuth().then(u => u?.uid && addDoc(collection(db, 'events'), { p: 'landing_visit', ts: serverTimestamp(), u: u.uid })).catch(() => {})
      }
    } catch {}
  }, [APK_URL])

  const dlUrl = cfg.playStoreUrl || cfg.apkUrl
  const dlLabel = cfg.landingCta?.trim() || (cfg.playStoreUrl ? t('downloadPlay') : t('downloadApk'))
  const socials = [
    [isEn ? 'Facebook' : 'فيسبوك', cfg.fbUrl],
    [isEn ? 'Instagram' : 'إنستجرام', cfg.igUrl],
    [isEn ? 'TikTok' : 'تيك توك', cfg.ttUrl],
    [isEn ? 'YouTube' : 'يوتيوب', cfg.ytUrl]
  ].filter(([, u]) => u)

  const metroResult = useMemo(() => {
    try {
      return solveMetroRoute(mFrom, mTo, { includeLine4: false })
    } catch {
      return null
    }
  }, [mFrom, mTo])

  const filteredServices = useMemo(() => {
    const q = svcQuery.trim().toLowerCase()
    const list = BUILTIN || []
    if (!q) return list.slice(0, 4)
    return list.filter(s => `${s.name} ${s.source || ''} ${(s.docs || []).join(' ')}`.toLowerCase().includes(q)).slice(0, 6)
  }, [svcQuery])

  const submitPublicReport = async () => {
    if (!reportText.trim()) return
    try {
      const u = await ensureAuth()
      await addDoc(collection(db, 'tickets'), {
        text: `[Website Report] ${reportText.trim()}`,
        serviceId: 'website_general',
        serviceName: 'تقرير من الموقع العام',
        uid: u.uid,
        email: u.email || '',
        name: u.displayName || 'زائر الموقع',
        ip: '',
        device: navigator.userAgent.slice(0, 120),
        status: 'open',
        lastBy: 'user',
        updatedAt: serverTimestamp(),
        ts: serverTimestamp()
      })
      setReportStatus(isEn ? 'Thank you! Your report was sent to the Rafeeq review team.' : 'تم إرسال ملاحظتك لفريق مراجعة رفيق بنجاح. شكراً لمساهمتك!')
      setReportText('')
    } catch {
      setReportStatus(isEn ? 'Could not send right now. Please try again.' : 'تعذر الإرسال حالياً، حاول مرة أخرى.')
    }
  }

  return (
    <div className="rf-landing min-h-screen w-full bg-paper text-ink dark:bg-night dark:text-softgray" dir={isEn ? 'ltr' : 'rtl'}>
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-md dark:border-night-line dark:bg-night-2/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            {Logo ? <Logo s={38} /> : <div className="grid h-9 w-9 place-items-center rounded-xl bg-nile font-extrabold text-white">R</div>}
            <div>
              <p className="text-sm font-extrabold text-nile dark:text-white">{t('appName')}</p>
              <p className="text-[11px] font-semibold text-brand">{t('tagline')}</p>
            </div>
          </div>

          <nav className="hidden items-center gap-5 text-xs font-bold text-slate-600 md:flex dark:text-slate-300">
            <a href="#live-demo" className="hover:text-brand">{isEn ? 'Try Live' : 'جرّب بنفسك'}</a>
            <a href="#bento-features" className="hover:text-brand">{isEn ? 'Features' : 'الأقسام'}</a>
            <a href="#plans" className="hover:text-brand">{isEn ? 'Plans' : 'الباقات'}</a>
            <button type="button" onClick={() => setInfoModal('sources')} className="hover:text-brand">{isEn ? 'Sources' : 'المصادر'}</button>
            <button type="button" onClick={() => setInfoModal('status')} className="hover:text-brand">{isEn ? 'Status' : 'حالة النظام'}</button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-xl border border-line bg-paper p-2 text-nile dark:border-night-line dark:bg-night dark:text-mint"
              aria-label={isEn ? 'Toggle theme' : 'تغيير المظهر'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              onClick={() => setLang(isEn ? 'ar' : 'en')}
              className="rounded-xl border border-line bg-paper px-3 py-1.5 text-xs font-bold text-nile dark:border-night-line dark:bg-night dark:text-mint"
            >
              {isEn ? 'عربي' : 'EN'}
            </button>
            {dlUrl && (
              <a href={dlUrl} target="_blank" rel="noreferrer" className="rf-grad-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold">
                <Download size={14} />
                {isEn ? 'Get App' : 'حمّل التطبيق'}
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6">
        {/* Notices & Official Disclaimer */}
        <div className="space-y-2.5">
          {cfg.landingNotice?.trim() && (
            <div className="rounded-2xl border border-brand/30 bg-brand/10 px-4 py-2.5 text-center text-xs font-bold text-nile dark:text-mint">
              {cfg.landingNotice}
            </div>
          )}
          <div className="rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-2.5 text-center text-[11px] font-semibold leading-5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
            {isEn
              ? 'Independent, unofficial Egyptian Super App — not affiliated with any government entity. Always verify fees and procedures with official portals.'
              : 'تطبيق رفيق مبادرة مصرية مستقلة وغير رسمية — لا يمثل أي جهة حكومية. راجع البوابات الرسمية الموثقة دائماً قبل أي إجراء.'}
          </div>
        </div>

        {/* Hero Bento Section */}
        <section className="grid grid-cols-1 gap-6 rounded-[28px] bg-gradient-to-br from-nile via-[#0F363C] to-brand p-6 text-white shadow-lg lg:grid-cols-12 lg:p-10">
          <div className="flex flex-col justify-center space-y-4 lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold text-mint">
              <Sparkles size={14} className="text-brass" />
              <span>{cfg.landingBadge?.trim() || `v${APP_VERSION} · ${isEn ? 'Egyptian Super App' : 'رفيقك اليومي الشامل في مصر'}`}</span>
            </div>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              {cfg.landingTitle || (isEn ? 'Your Gov Services, Transit, Family & Mushaf in One Place' : 'خلّص ورقك، احسب مشوارك، وتابع أسرتك ومصحفك من مكان واحد')}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-white/90 sm:text-base">
              {cfg.landingSubtitle || t('landingHero')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {dlUrl ? (
                <a href={dlUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-brass px-6 py-3.5 text-sm font-extrabold text-nile shadow-md transition hover:opacity-95">
                  <Download size={18} />
                  {dlLabel}
                </a>
              ) : (
                <span className="rounded-2xl bg-white/15 px-4 py-3 text-xs font-bold text-white">
                  {isEn ? 'APK / Store link published soon' : 'رابط التحميل سيظهر هنا فور النشر'}
                </span>
              )}
              <a href="#live-demo" className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/20">
                {isEn ? 'Try Live Without Installing' : 'جرّب الأدوات أونلاين الآن'}
              </a>
            </div>
          </div>

          {/* Right Bento KPI Grid */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <Landmark size={22} className="mb-2 text-brass" />
              <p className="text-2xl font-extrabold">{BUILTIN?.length || 29}+</p>
              <p className="mt-0.5 text-xs text-white/85">{isEn ? 'Verified Gov Guides' : 'دليل مصلحة حكومية موثق'}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <Train size={22} className="mb-2 text-mint" />
              <p className="text-2xl font-extrabold">150+</p>
              <p className="mt-0.5 text-xs text-white/85">{isEn ? 'Metro, BRT, LRT & Monorail' : 'محطة مترو وBRT ومونوريل'}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <BookOpen size={22} className="mb-2 text-brass" />
              <p className="text-2xl font-extrabold">604</p>
              <p className="mt-0.5 text-xs text-white/85">{isEn ? 'Offline Mushaf + 8 Reciters' : 'صفحة مصحف أوفلاين وتفسير'}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <ShieldCheck size={22} className="mb-2 text-mint" />
              <p className="text-2xl font-extrabold">100%</p>
              <p className="mt-0.5 text-xs text-white/85">{isEn ? 'Local AES-GCM Vault Privacy' : 'تشفير محلي لخزنة أوراقك'}</p>
            </div>
          </div>
        </section>

        {/* Interactive Live Try-Before-Download Sandbox */}
        <section id="live-demo" className="rounded-[24px] border border-line bg-white p-5 shadow-sm sm:p-7 dark:border-night-line dark:bg-night-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-nile sm:text-xl dark:text-white">
                {isEn ? 'Try Rafeeq Engines Live in Your Browser' : 'جرّب محركات رفيق الحقيقية مباشرة قبل التحميل'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isEn ? '100% deterministic, zero sign-up required.' : 'تعمل فوراً بدون تسجيل دخول وبنفس بيانات التطبيق الموثقة.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                ['metro', isEn ? 'Metro Calculator' : 'حاسبة المترو'],
                ['gov', isEn ? 'Gov Services' : 'باحث المصالح'],
                ['quran', isEn ? 'Mushaf & Tafsir' : 'المصحف والتفسير']
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDemoTab(id)}
                  className={
                    'rounded-xl px-3.5 py-2 text-xs font-bold transition ' +
                    (demoTab === id ? 'bg-brand text-white' : 'bg-paper text-slate-700 dark:bg-night dark:text-slate-300')
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {demoTab === 'metro' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                <div>
                  <label className="mb-1 block text-xs font-bold">{isEn ? 'From Station' : 'محطة الركوب'}</label>
                  <select value={mFrom} onChange={e => setMFrom(e.target.value)} className="w-full rounded-xl border border-line bg-paper p-2.5 text-sm font-semibold dark:border-night-line dark:bg-night">
                    {ALL_METRO_STATIONS.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => { const tmp = mFrom; setMFrom(mTo); setMTo(tmp) }}
                  className="grid h-10 w-10 place-items-center self-center rounded-xl border border-line bg-paper text-brand dark:border-night-line dark:bg-night"
                  aria-label="تبديل المحطتين"
                >
                  <ArrowLeftRight size={16} />
                </button>
                <div>
                  <label className="mb-1 block text-xs font-bold">{isEn ? 'To Station' : 'محطة النزول'}</label>
                  <select value={mTo} onChange={e => setMTo(e.target.value)} className="w-full rounded-xl border border-line bg-paper p-2.5 text-sm font-semibold dark:border-night-line dark:bg-night">
                    {ALL_METRO_STATIONS.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>
              {metroResult && !metroResult.error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/25 bg-mint-wash/50 p-4 text-xs dark:border-night-line dark:bg-night">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-brand px-2.5 py-1 font-extrabold text-white">{metroResult.ticketLabel} · {metroResult.fare} ج.م</span>
                    <span className="font-bold text-nile dark:text-white">{metroResult.stationsCount} محطة</span>
                    <span className="text-slate-600 dark:text-slate-300">~{metroResult.minutes} دقيقة</span>
                  </div>
                  {metroResult.transfers?.length > 0 && (
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      تبديل في: {metroResult.transfers.map(tr => tr.station).join(' ← ')}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {demoTab === 'gov' && (
            <div className="space-y-4">
              <div className="relative">
                <Search size={16} className="absolute right-3.5 top-3 text-slate-400" />
                <input
                  value={svcQuery}
                  onChange={e => setSvcQuery(e.target.value)}
                  placeholder={isEn ? 'Search services (ID card, passport, traffic, notary...)' : 'ابحث باسم المصلحة أو الورق المطلوب (بطاقة، جواز، فيش، شهر عقاري...)'}
                  className="w-full rounded-xl border border-line bg-paper py-2.5 pl-4 pr-10 text-sm dark:border-night-line dark:bg-night"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredServices.map(s => (
                  <div key={s.id} className="rounded-2xl border border-line bg-paper p-3.5 dark:border-night-line dark:bg-night">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-nile dark:text-white">{s.name}</h3>
                      {s.link && <a href={s.link} target="_blank" rel="noreferrer" className="shrink-0 text-[11px] font-bold text-brand underline">{isEn ? 'Official' : 'الرسمي'}</a>}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{s.source}</p>
                    <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                      <strong>الأوراق:</strong> {(s.docs || []).slice(0, 2).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {demoTab === 'quran' && (
            <div className="space-y-3 rounded-2xl border border-[#E5D9BE] bg-[#FFFDF7] p-5 text-right text-[#172A2E] dark:border-night-line dark:bg-night dark:text-softgray">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-brand">سورة الفاتحة · مصحف المدينة أوفلاين (604 صفحة)</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-wash px-2.5 py-0.5 text-[11px] font-bold text-nile dark:bg-night-2 dark:text-mint">
                  <Volume2 size={13} /> 8 قرّاء · التفسير الميسر والجلالين
                </span>
              </div>
              <p className="text-center font-serif text-xl font-bold leading-loose">
                ﴿ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴾
              </p>
              <p className="rounded-xl bg-white/80 p-3 text-xs leading-6 text-slate-700 dark:bg-night-2 dark:text-slate-300">
                <strong>التفسير الميسر:</strong> الثناء على الله بصفاته التي كلُّها أوصاف كمال، وبنعمه الظاهرة والباطنة، الدينية والدنيوية، وهو سبحانه المربي لجميع العالمين.
              </p>
            </div>
          )}
        </section>

        {/* Bento Feature Architecture */}
        <section id="bento-features" className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/15"><Landmark size={22} /></div>
            <h3 className="text-base font-extrabold text-nile dark:text-white">{isEn ? 'Gov Services & Smart Locator' : 'المصالح الحكومية وأقرب مكتب'}</h3>
            <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {isEn ? 'Step-by-step checklists, official portal links, bill slab calculators, and GPS nearest branch lookup across 27 governorates.' : 'قوائم أوراق ورسوم محدثة، حاسبة فواتير الكهرباء والمياه والغاز، وتحديد أقرب سجل مدني أو جوازات بالـ GPS.'}
            </p>
          </article>
          <article className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/15"><Train size={22} /></div>
            <h3 className="text-base font-extrabold text-nile dark:text-white">{isEn ? 'Unified Egypt Transit' : 'مواصلات مصر الكاملة'}</h3>
            <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {isEn ? 'Metro lines 1-3, 30 BRT stops, 13 LRT & 37 Monorail stations, 22 ENR Train routes, intercity buses, and community route updates.' : 'المترو (89 محطة)، الأتوبيس الترددي BRT (30 محطة)، القطار الكهربائي LRT، المونوريل، قطارات السكة الحديد، ومواقف المحافظات.'}
            </p>
          </article>
          <article className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/15"><Baby size={22} /></div>
            <h3 className="text-base font-extrabold text-nile dark:text-white">{isEn ? 'Family Care & Encrypted Vault' : 'صحة الأسرة والخزنة المشفرة'}</h3>
            <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-300">
              {isEn ? 'Fever & medicine timeline, MOHP vaccination schedule, shareable Health Card PNG, and AES-GCM local document Vault.' : 'سجل الحرارة والأدوية الموحد، جدول تطعيمات وزارة الصحة، بطاقة صحة الطفل، وخزنة أوراق مشفرة محلياً بالبصمة.'}
            </p>
          </article>
        </section>

        {/* App Live Screen Mockups */}
        {cfg.landingShowMockups !== false && <LandingMockups isEn={isEn} />}

        {/* Plans Comparison */}
        {cfg.landingShowPlans !== false && (
          <section id="plans" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[24px] border border-line bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-2">
              <h3 className="mb-3 text-base font-extrabold text-nile dark:text-white">{t('freePlan')}</h3>
              <ul className="space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brand" /><span>{isEn ? 'All government guides, transit calculators, schools directory & expat embassies' : 'جميع المصالح الحكومية، المواصلات، القطارات، دليل المدارس، والمصريين بالخارج'}</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brand" /><span>{isEn ? 'Full 604-page Offline Mushaf, Tafsir, 8 reciters, Adhkar, Qibla & Prayer alerts' : 'المصحف أوفلاين بالتفسير والتلاوة، مواقيت الصلاة والأذان، وبوصلة القبلة'}</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brand" /><span>{isEn ? 'Local child health tracker & on-device encrypted Vault' : 'متابعة صحة الطفل محلياً وخزنة الأوراق المشفرة على جهازك'}</span></li>
              </ul>
            </div>
            <div className="rounded-[24px] border-2 border-brass/70 bg-white p-6 shadow-sm dark:bg-night-2">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-extrabold text-brand">{t('proPlan')}</h3>
                <span className="rounded-full bg-nile px-3 py-1 text-[11px] font-extrabold text-brass">
                  {cfg.proPriceMonthly || 49} {isEn ? 'EGP/mo' : 'ج/شهرياً'}
                </span>
              </div>
              <ul className="space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brass-deep dark:text-brass" /><span>{isEn ? 'Real-time shared Family Hub between spouses with role permissions' : 'مشاركة ملف الأسرة لحظياً بين الزوج والزوجة بصلاحيات محددة'}</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brass-deep dark:text-brass" /><span>{isEn ? 'Multiple children, duplicate-dose guard & unlimited encrypted Vault' : 'تعدد ملفات الأطفال + منع تكرار الجرعات + خزنة مفتوحة بدون حد'}</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brass-deep dark:text-brass" /><span>{isEn ? '5 exclusive Pro themes, 25 daily AI queries & Community Pro frame' : '5 ثيمات حصرية + 25 سؤال ذكاء اصطناعي يومياً + إطار وأفاتارات Pro'}</span></li>
              </ul>
            </div>
          </section>
        )}

        {/* Public Governance Links Bar (SEO, Sources, Status, Changelog, Report) */}
        <section className="flex flex-wrap items-center justify-center gap-2.5">
          {[
            ['sources', FileText, isEn ? 'Official Data Sources' : 'مصادر البيانات الرسمية'],
            ['status', Activity, isEn ? 'System Status (Operational)' : 'حالة الأنظمة والمصادر'],
            ['changelog', Sparkles, isEn ? `Changelog (v${APP_VERSION})` : `سجل التحديثات (v${APP_VERSION})`],
            ['report', MapPin, isEn ? 'Report Incorrect Info' : 'الإبلاغ عن معلومة غير دقيقة']
          ].map(([k, Icon, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setInfoModal(k)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-white px-4 py-2 text-xs font-bold text-nile shadow-sm transition hover:border-brand dark:border-night-line dark:bg-night-2 dark:text-mint"
            >
              <Icon size={14} className="text-brand" />
              {lbl}
            </button>
          ))}
        </section>

        {/* FAQ & Privacy */}
        <section className="space-y-3">
          {cfg.landingShowFaq !== false && (
            <div className="rounded-[24px] border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
              <button type="button" onClick={() => setOpenFaq(v => !v)} className="flex w-full items-center justify-between text-sm font-bold">
                <span>{isEn ? 'Frequently Asked Questions' : 'الأسئلة الشائعة (FAQ)'}</span>
                <ChevronDown size={16} className={'transition-transform ' + (openFaq ? 'rotate-180' : '')} />
              </button>
              {openFaq && (
                <div className="mt-3 space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                  <p><strong>• {isEn ? 'Is Rafeeq free?' : 'هل التطبيق مجاني؟'}</strong> {isEn ? 'Yes, all core features (government services, transit, offline Mushaf, Adhkar, and schools) are completely free.' : 'نعم، كل الخدمات الأساسية (المصالح الحكومية، المواصلات، المصحف أوفلاين، الأذكار، المدارس) مجانية بالكامل.'}</p>
                  <p><strong>• {isEn ? 'Are Vault documents uploaded online?' : 'هل مستندات الخزنة بتترفع على الإنترنت؟'}</strong> {isEn ? 'No, all Vault photos and documents are AES-GCM encrypted and stored strictly on your device.' : 'لا، كل صور ومستندات الخزنة بتتشفر بتقنية AES-GCM وتتحفظ محلياً على جهازك فقط.'}</p>
                  <p><strong>• {isEn ? 'Does Ask Rafeeq AI read my private records?' : 'هل المساعد الذكي يطلع على الخزنة أو الأسرة؟'}</strong> {isEn ? 'Never. Only your question and public Rafeeq service guides are processed.' : 'إطلاقاً. المساعد الذكي معزول تماماً عن الخزنة وسجلات الأسرة ولا يعتمد إلا على دليل المصالح العام.'}</p>
                </div>
              )}
            </div>
          )}

          <div className="rounded-[24px] border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
            <button type="button" onClick={() => setShowPrivacy(v => !v)} className="flex w-full items-center justify-between text-sm font-bold">
              <span className="flex items-center gap-2"><ShieldCheck size={17} className="text-brand" />{t('privacyTitle')}</span>
              <ChevronDown size={16} className={'transition-transform ' + (showPrivacy ? 'rotate-180' : '')} />
            </button>
            {showPrivacy && (
              <div className="mt-3 space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                <p>{isEn ? 'Disclaimer: Rafeeq is an independent initiative and does not represent any Egyptian government entity.' : 'إخلاء مسؤولية: رفيق مبادرة مستقلة ولا يمثل أي جهة حكومية في مصر. راجع الجهة المختصة دائماً قبل أي إجراء.'}</p>
                <p>{isEn ? 'Privacy: Local Vault and unshared family records never leave your device.' : 'الخصوصية: بيانات الخزنة وسجلات الأسرة المحلية تُحفظ على جهازك فقط.'}</p>
              </div>
            )}
          </div>
        </section>

        {/* Support & Socials */}
        <footer className="space-y-3 pb-6 text-center text-sm">
          {cfg.landingShowSupport !== false && (
            <>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t('supportProject')} · تطبيق رفيق</p>
              <div className="flex flex-wrap justify-center gap-2">
                <a className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-xs font-bold text-white" href={INSTAPAY} target="_blank" rel="noreferrer"><InstaPayLogo />{isEn ? 'Support via InstaPay' : 'ادعم عبر إنستا باي'}</a>
                <a className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-xs font-bold text-nile shadow-sm dark:bg-night-2 dark:text-white" href={PAYPAL} target="_blank" rel="noreferrer"><PayPalLogo />PayPal</a>
              </div>
            </>
          )}
          {!!socials.length && (
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {socials.map(([label, url]) => (
                <a key={label} href={url} target="_blank" rel="noreferrer" className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink dark:border-night-line dark:bg-night-2 dark:text-softgray">{label}</a>
              ))}
            </div>
          )}
        </footer>
      </main>

      {/* Public Info / Sources / Status / Report Modal */}
      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm" onClick={() => setInfoModal(null)}>
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-right shadow-2xl dark:bg-night-2" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-nile dark:text-white">
                {infoModal === 'sources' && 'مصادر البيانات الرسمية والمفتوحة'}
                {infoModal === 'status' && 'حالة أنظمة ومصادر رفيق'}
                {infoModal === 'changelog' && `سجل التحديثات — الإصدار v${APP_VERSION}`}
                {infoModal === 'report' && 'الإبلاغ عن معلومة أو رسوم غير دقيقة'}
              </h3>
              <button type="button" onClick={() => setInfoModal(null)} className="rounded-lg bg-paper px-2.5 py-1 text-xs font-bold dark:bg-night">إغلاق</button>
            </div>

            {infoModal === 'sources' && (
              <ul className="space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                <li>• <strong>الخدمات الحكومية:</strong> بوابة مصر الرقمية (digital.gov.eg)، وزارة الداخلية (moi.gov.eg)، وزارة الصحة (mohp.gov.eg).</li>
                <li>• <strong>المواصلات والقطارات:</strong> الهيئة القومية للأنفاق (nat.gov.eg)، مترو القاهرة، وسكك حديد مصر (obs.enr.gov.eg).</li>
                <li>• <strong>المصحف والتلاوة:</strong> مصحف المدينة (AlQuran Cloud / EveryAyah) ومجمع الملك فهد للتفسير الميسر.</li>
                <li>• <strong>الخرائط والطقس:</strong> OpenStreetMap (ODbL) وOpen-Meteo (CC BY 4.0).</li>
              </ul>
            )}

            {infoModal === 'status' && (
              <div className="space-y-2 text-xs">
                {[
                  ['دليل الخدمات والمواصلات الأوفلاين', 'يعمل بكفاءة 100%'],
                  ['المصحف أوفلاين والتلاوة والتفسير', 'متاح ويعمل'],
                  ['مواقيت الصلاة والقبلة والطقس', 'متصل ومحدّث'],
                  ['بوابة الإدارة والرادار الحكومي', 'مفعّلة وتحت المراجعة الدورية']
                ].map(([n, st]) => (
                  <div key={n} className="flex items-center justify-between rounded-xl bg-paper p-3 dark:bg-night">
                    <span className="font-bold">{n}</span>
                    <span className="rounded-full bg-emerald/15 px-2.5 py-0.5 font-bold text-brand">{st}</span>
                  </div>
                ))}
              </div>
            )}

            {infoModal === 'changelog' && (
              <ul className="space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                <li>• <strong>v{APP_VERSION}:</strong> موقع تسويقي تفاعلي مع تجربة حية للمترو والمصالح والمصحف، مركز الأتمتة وفاحص الروابط، منظم يومك الذكي، وبوصلة القبلة أوفلاين.</li>
                <li>• <strong>v1.7.0:</strong> إصلاح كاش المصحف والتلاوة آية بآية والتفسير، توسعة LRT والمونوريل، وسجل الحرارة والأدوية الموحد.</li>
              </ul>
            )}

            {infoModal === 'report' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-300">لو لاحظت تغييراً في رسوم مصلحة حكومية، عنوان مكتب، أو مواعيد مترو/قطار، بلغنا فوراً للمراجعة:</p>
                <textarea rows={4} value={reportText} onChange={e => setReportText(e.target.value)} placeholder="اكتب اسم الخدمة والمعلومة الصحيحة أو رابط المصدر..." className="w-full rounded-xl border border-line bg-paper p-3 text-xs dark:border-night-line dark:bg-night" />
                <button type="button" onClick={submitPublicReport} className="w-full rounded-xl bg-brand py-2.5 text-xs font-bold text-white">إرسال للمراجعة</button>
                {reportStatus && <p className="text-xs font-bold text-brand">{reportStatus}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

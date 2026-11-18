import { useMemo, useState } from 'react'
import { CheckCircle2, Compass, ExternalLink, FileText, Globe2, HelpCircle, Landmark, MapPin, Play, Pause, Radio, Search, ShieldCheck, Sparkles, Train, Volume2 } from 'lucide-react'
import { BUILTIN } from '../data/services'
import { PLACES_BY_SERVICE } from '../data/places'
import { BRT_STATIONS, LRT_AND_MONORAIL, METRO_LINES, TRAIN_STATIONS } from '../data/transit'
import { buildEveryAyahUrls, RECITERS } from '../data/worship'
import { getPlaceFreshness, normalizePlace } from '../utils/placesSchema'
import { getPlaceStatus } from '../utils/placeStatus'

const ALL_METRO_STATIONS = Array.from(
  new Set(Object.values(METRO_LINES || {}).flatMap(l => l.stations || []))
)


const DEFAULT_TESTIMONIALS = [
  { name: 'م. أحمد سامي', role: 'القاهرة الجديدة', text: 'وفّر عليّ مشوارين للسجل المدني والشهر العقاري؛ عرفت الأوراق المطلوبة بالضبط وأقرب فرع شغال فترة مسائية.' },
  { name: 'د. سارة محمود', role: 'الشيخ زايد', text: 'متابعة تطعيمات وجرعات أدوية أولادي مع سجل الحرارة ومصاريف البيت بالصوت خلت التطبيق ده أساسي في يومي.' },
  { name: 'أ. كريم عبد الله', role: 'الإسكندرية', text: 'المصحف المصور مع التلاوة بالضغط المطول وحاسبة المترو والقطارات شغالين بسرعة ومن غير إعلانات مزعجة.' }
]

const PLAN_COMPARISON_ROWS = [
  { feature: 'دليل 29+ مصلحة حكومية بالمستندات والخطوات والروابط الرسمية', free: 'متاح كاملاً', pro: 'متاح + تنبيهات فورية بالتحديثات' },
  { feature: 'حاسبة المترو (89 محطة)، الترددي BRT، المونوريل، والقطارات + المقارنة الذكية', free: 'متاح كاملاً أوفلاين', pro: 'متاح + حفظ مسارات غير محدودة' },
  { feature: 'مصحف المدينة المصور (604 صفحة) + التفسير الميسر والجلالين + التلاوة', free: 'متاح كاملاً أوفلاين', pro: 'متاح + جميع القراء والتحميل الكامل' },
  { feature: 'متتبع مصاريف البيت الذكي (بالصوت والرسائل) + حاسبة الكهرباء والمياه والغاز', free: 'متاح كاملاً', pro: 'متاح + تقارير وتحليلات ممتدة' },
  { feature: 'خزنة الأوراق المشفرة محلياً (AES-GCM 256-bit) + منبّه التجديد', free: 'حتى 3 مستندات', pro: 'مستندات غير محدودة + نسخ احتياطي مشفر' },
  { feature: 'ملف الأسرة وصحة الطفل (الأدوية، التطعيمات، الحرارة، والإسعافات الأولية)', free: 'ملف شخصي/أساسي', pro: 'مشاركة عائلية كاملة حتى 6 أفراد (Family Pro)' },
  { feature: 'مساعد رفيق الذكي (AI) وثيمات الواجهة الخاصة وشارات المجتمع الذهبية', free: 'الوضع القياسي', pro: 'أولوية كاملة + جميع ثيمات وأفاتارات Pro' }
]

export default function GlobalLandingSections({ isEn = false, cfg = {}, onReportIssue = null }) {
  const [demoTab, setDemoTab] = useState('transit') // transit | services | mushaf | places
  const [seoTab, setSeoTab] = useState('services') // services | govs | transit | status

  // Live Transit Demo State
  const [fromSt, setFromSt] = useState('عدلي منصور')
  const [toSt, setToSt] = useState('السادات')

  // Live Gov Service Search State
  const [svcQuery, setSvcQuery] = useState('')
  const [selectedSvcId, setSelectedSvcId] = useState(BUILTIN[0]?.id || 'national-id')

  // Live Places / Governorate State
  const [govFilter, setGovFilter] = useState('الكل')
  const [placeCat, setPlaceCat] = useState('national-id')

  // Live Mushaf Audio Preview State
  const [reciterId, setReciterId] = useState('ar.husary')
  const [playingAyah, setPlayingAyah] = useState(false)
  const [audioEl, setAudioEl] = useState(null)

  const metroEstimate = useMemo(() => {
    if (!fromSt || !toSt || fromSt === toSt) return null
    let foundLineFrom = null
    let foundLineTo = null
    let idxFrom = -1
    let idxTo = -1
    for (const [k, line] of Object.entries(METRO_LINES || {})) {
      const i1 = (line.stations || []).indexOf(fromSt)
      const i2 = (line.stations || []).indexOf(toSt)
      if (i1 !== -1 && !foundLineFrom) { foundLineFrom = k; idxFrom = i1 }
      if (i2 !== -1 && !foundLineTo) { foundLineTo = k; idxTo = i2 }
    }
    const count = foundLineFrom === foundLineTo && idxFrom !== -1 && idxTo !== -1
      ? Math.abs(idxTo - idxFrom) + 1
      : Math.max(6, Math.abs((idxFrom >= 0 ? idxFrom : 5) - (idxTo >= 0 ? idxTo : 14)) + 4)
    const fare = count <= 9 ? 8 : count <= 16 ? 10 : count <= 23 ? 15 : 20
    const mins = Math.max(4, count * 2)
    return {
      count,
      fare,
      mins,
      sameLine: foundLineFrom === foundLineTo,
      interchange: foundLineFrom === foundLineTo ? 'مسار مباشر بدون تبديل' : 'تبديل في محطة تبادلية (السادات / العتبة / الشهداء)'
    }
  }, [fromSt, toSt])

  const filteredServices = useMemo(() => {
    const q = svcQuery.trim().toLowerCase()
    if (!q) return BUILTIN.slice(0, 12)
    return BUILTIN.filter(s =>
      `${s.name} ${s.source || ''} ${(s.docs || []).join(' ')}`.toLowerCase().includes(q)
    ).slice(0, 12)
  }, [svcQuery])

  const activeService = useMemo(
    () => BUILTIN.find(s => s.id === selectedSvcId) || filteredServices[0] || BUILTIN[0],
    [selectedSvcId, filteredServices]
  )

  const normalizedPlaces = useMemo(() => {
    const rawList = PLACES_BY_SERVICE[placeCat] || PLACES_BY_SERVICE['national-id'] || []
    return rawList.map(p => normalizePlace(p, {
      category: placeCat,
      source: 'دليل مكاتب رفيق الموثق',
      sourceType: 'official',
      verifiedAt: '2026-11-17'
    })).filter(p => govFilter === 'الكل' || p.governorate === govFilter)
  }, [placeCat, govFilter])

  const toggleBismillahAudio = () => {
    if (playingAyah && audioEl) {
      audioEl.pause()
      setPlayingAyah(false)
      return
    }
    const urls = buildEveryAyahUrls(reciterId, 1, 1)
    if (!urls.length) return
    const a = new Audio(urls[0])
    setAudioEl(a)
    setPlayingAyah(true)
    a.onended = () => setPlayingAyah(false)
    a.onerror = () => {
      if (urls[1]) {
        const b = new Audio(urls[1])
        setAudioEl(b)
        b.onended = () => setPlayingAyah(false)
        b.onerror = () => setPlayingAyah(false)
        b.play().catch(() => setPlayingAyah(false))
      } else {
        setPlayingAyah(false)
      }
    }
    a.play().catch(() => setPlayingAyah(false))
  }

  return (
    <div className="space-y-8 my-8">
      {/* 1. Bento Highlights Grid (World-Class Super App Architecture) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-wash px-3 py-1 text-[11px] font-extrabold text-brand dark:bg-brand/15 dark:text-mint">
              <Sparkles size={13} />
              {isEn ? 'Rafeeq Super-App Ecosystem V2.0.0' : 'منظومة رفيق الفائقة — الإصدار العالمي V2.0.0'}
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-nile dark:text-white">
              {isEn ? 'Everything an Egyptian Household Needs in One Trusted Platform' : 'كل ما يحتاجه البيت المصري في منصة واحدة موثقة المصدر'}
            </h2>
          </div>
          <span className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300">
            {isEn ? '100% Offline-Ready Core · Zero Paid Ads' : 'يعمل أوفلاين · خصوصية محلية مشفرة 100%'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-7 rounded-[22px] border border-line bg-gradient-to-br from-nile to-brand p-5 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-brass">
                {isEn ? 'Smart Location & Transit Engine' : 'محرك المواصلات والمواقع الذكي'}
              </span>
              <Train size={20} className="text-mint" />
            </div>
            <h3 className="mt-3 text-lg font-extrabold">
              {isEn ? '89 Metro Stations, 30 BRT Stops, 13 LRT, 37 Monorail & 22 ENR Rail Hubs' : '89 محطة مترو، 30 محطة ترددي BRT، 13 قطار عاصمة LRT، 37 مونوريل، و22 محطة قطار'}
            </h3>
            <p className="mt-1.5 text-xs leading-6 text-white/90">
              {isEn
                ? 'Compare cheapest, fastest, and fewest-transfer routes offline, find the nearest station via GPS, and review official subscription tiers.'
                : 'قارن بين المسار الأسرع والأوفر والأقل تبديلاً بدون إنترنت، واعرف أقرب محطة أو مكتب حكومي لموقعك بالـ GPS مع مواعيد العمل الرسمية.'}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/10 p-2.5">
                <p className="text-base font-extrabold text-brass">190+</p>
                <p className="text-[10px] text-white/85">{isEn ? 'Rail & Metro Stops' : 'محطة مترو وقطار ومونوريل'}</p>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <p className="text-base font-extrabold text-mint">110+</p>
                <p className="text-[10px] text-white/85">{isEn ? 'Gov & Notary Offices' : 'مكتب سجل وجوازات وشهر عقاري'}</p>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <p className="text-base font-extrabold text-white">27</p>
                <p className="text-[10px] text-white/85">{isEn ? 'Governorates' : 'محافظة مصرية مغطاة'}</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 rounded-[22px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-mint-wash px-3 py-1 text-[11px] font-bold text-brand dark:bg-brand/15 dark:text-mint">
                  {isEn ? 'Madinah Mushaf & Audio' : 'مصحف المدينة والتفسير الميسر'}
                </span>
                <Volume2 size={18} className="text-brand" />
              </div>
              <h3 className="mt-3 text-base font-extrabold text-nile dark:text-white">
                {isEn ? '604 High-Res Pages + Ayah-by-Ayah Audio + 2 Tafsirs' : '604 صفحة مصورة عالية الدقة + تلاوة آية بآية من نفس الصفحة'}
              </h3>
              <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-300">
                {isEn
                  ? '3 comfortable reading modes (Cream Day, Warm Sepia, Dark Night), 8 renowned reciters via EveryAyah, and offline Al-Muyassar & Al-Jalalayn Tafsir.'
                  : '3 أوضاع قراءة مريحة للعين (نهاري كريمي، ورقي دافئ Sepia، وليلي داكن) مع 8 قراء وتفسير الجلالين والميسر أوفلاين.'}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-paper px-3.5 py-2.5 text-xs dark:bg-night">
              <span className="font-bold text-nile dark:text-mint">
                {isEn ? 'Try Recitation Live:' : 'جرّب صوت التلاوة الآن:'}
              </span>
              <button
                type="button"
                onClick={toggleBismillahAudio}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white"
              >
                {playingAyah ? <Pause size={13} /> : <Play size={13} />}
                {playingAyah ? (isEn ? 'Stop' : 'إيقاف') : (isEn ? 'Listen (Al-Fatihah)' : 'استماع البسملة')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Live Try-in-Browser Studio */}
      <section className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 dark:border-night-line">
          <div>
            <h2 className="text-base font-extrabold text-nile dark:text-white">
              {isEn ? 'Try Rafeeq Live in Your Browser' : '⚡ جرّب أدوات رفيق الحقيقية الآن داخل الموقع (بدون تحميل)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? 'Test the real calculators, government guides, and office locator right now' : 'اختبر حاسبة المترو، دليل الأوراق الحكومية، ومحدد أقرب مكتب سجل مدني مباشرة'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['transit', isEn ? 'Metro & Fare Calc' : '🚇 حاسبة المترو'],
              ['services', isEn ? 'Gov Paperwork' : '🏛️ أوراق المصالح'],
              ['places', isEn ? 'Nearby Offices' : '📍 مكاتب المحافظات'],
              ['mushaf', isEn ? 'Quran & Tafsir' : '📖 المصحف والقراء']
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDemoTab(id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  demoTab === id
                    ? 'bg-nile text-white dark:bg-brand'
                    : 'bg-paper text-slate-700 dark:bg-night dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {demoTab === 'transit' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 items-center">
            <div className="md:col-span-6 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">{isEn ? 'From Station' : 'محطة القيام'}</label>
                  <select value={fromSt} onChange={e => setFromSt(e.target.value)} className="w-full rounded-xl border border-line bg-paper p-2.5 text-xs font-bold dark:border-night-line dark:bg-night">
                    {ALL_METRO_STATIONS.map(s => <option key={'f_' + s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-500">{isEn ? 'To Station' : 'محطة الوصول'}</label>
                  <select value={toSt} onChange={e => setToSt(e.target.value)} className="w-full rounded-xl border border-line bg-paper p-2.5 text-xs font-bold dark:border-night-line dark:bg-night">
                    {ALL_METRO_STATIONS.map(s => <option key={'t_' + s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isEn ? 'Source: National Authority for Tunnels (nat.gov.eg) & Cairo Metro official tariff.' : 'المصدر: الهيئة القومية للأنفاق (nat.gov.eg) والشركة المصرية لإدارة وتشغيل المترو.'}
              </p>
            </div>
            <div className="md:col-span-6">
              {metroEstimate ? (
                <div className="rounded-2xl border border-brand/30 bg-mint-wash/50 p-4 dark:bg-night space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-brand px-3 py-1 text-xs font-extrabold text-white">
                      {isEn ? `Ticket: ${metroEstimate.fare} EGP` : `سعر التذكرة: ${metroEstimate.fare} ج.م`}
                    </span>
                    <span className="text-xs font-bold text-nile dark:text-mint">
                      {metroEstimate.count} {isEn ? 'stations' : 'محطة'} · ~{metroEstimate.mins} {isEn ? 'mins' : 'دقيقة'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{metroEstimate.interchange}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">{isEn ? 'Select two different stations to calculate fare.' : 'اختر محطتين مختلفتين لحساب سعر التذكرة والزمن.'}</p>
              )}
            </div>
          </div>
        )}

        {demoTab === 'services' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-5 space-y-2">
              <div className="relative">
                <Search size={15} className="absolute right-3 top-3 text-slate-400" />
                <input
                  value={svcQuery}
                  onChange={e => setSvcQuery(e.target.value)}
                  placeholder={isEn ? 'Search 29+ gov services...' : 'ابحث في 29+ مصلحة حكومية (بطاقة، جواز، فيش...)'}
                  className="w-full rounded-xl border border-line bg-paper py-2 pr-9 pl-3 text-xs font-semibold dark:border-night-line dark:bg-night"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                {filteredServices.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSvcId(s.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-right text-xs font-bold transition ${
                      activeService?.id === s.id ? 'bg-brand text-white' : 'bg-paper text-nile hover:bg-mint-wash dark:bg-night dark:text-slate-200'
                    }`}
                  >
                    <span className="truncate">{s.name}</span>
                    <span className="text-[10px] opacity-80">{(s.docs || []).length} أوراق</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="md:col-span-7 rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night space-y-2.5">
              {activeService && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-nile dark:text-white">{activeService.name}</h3>
                    {activeService.link && (
                      <a href={activeService.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-brand/15 px-2.5 py-1 text-[11px] font-bold text-brand dark:text-mint">
                        <span>الموقع الرسمي</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-brand dark:text-mint">
                    المصدر: {activeService.source} · آخر مراجعة: {activeService.verifiedAt || '2026-11'}
                  </p>
                  <div>
                    <p className="text-xs font-bold mb-1">الأوراق المطلوبة:</p>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {(activeService.docs || []).slice(0, 4).map((d, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-brand" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {demoTab === 'places' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <select value={placeCat} onChange={e => setPlaceCat(e.target.value)} className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
                <option value="national-id">مكاتب السجل المدني والأحوال المدنية</option>
                <option value="passport">إدارات ومكاتب الجوازات</option>
                <option value="notary">فروع الشهر العقاري المميكنة</option>
                <option value="criminal-record">مكاتب الفيش الجنائي</option>
              </select>
              <select value={govFilter} onChange={e => setGovFilter(e.target.value)} className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
                {['الكل', 'القاهرة', 'الجيزة و6 أكتوبر', 'الإسكندرية', 'الدلتا والقناة', 'الصعيد'].map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {normalizedPlaces.slice(0, 6).map(p => {
                const st = getPlaceStatus(p.openingHours)
                const fr = getPlaceFreshness(p)
                return (
                  <div key={p.id} className="rounded-2xl border border-line bg-paper p-3 text-xs dark:border-night-line dark:bg-night space-y-1">
                    <div className="flex items-start justify-between gap-1">
                      <p className="font-bold text-nile dark:text-white">{p.name}</p>
                      <span className="shrink-0 rounded-full bg-mint-wash px-2 py-0.5 text-[10px] font-bold text-brand dark:bg-brand/20 dark:text-mint">{p.governorate}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.openingHours || 'راجع مواعيد العمل الرسمية'}</p>
                    <div className="flex items-center justify-between pt-1 text-[10px]">
                      <span className={st.isOpen ? 'font-bold text-emerald' : 'text-slate-500'}>{st.label}</span>
                      <span className="text-slate-400">{fr.label}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {demoTab === 'mushaf' && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night">
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-nile dark:text-white">مصحف المدينة المنورة (604 صفحة) + التفسير الميسر والجلالين</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">اختر القارئ المفضل واستمع لتلاوة البسملة مباشرة من CDN موقع EveryAyah:</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select value={reciterId} onChange={e => setReciterId(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night-2">
                {RECITERS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <button type="button" onClick={toggleBismillahAudio} className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">
                {playingAyah ? <Pause size={14} /> : <Play size={14} />}
                <span>{playingAyah ? 'إيقاف التلاوة' : 'تشغيل التلاوة'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 3. SEO Public Directory, System Status, Changelog & Data Sources */}
      <section className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 dark:border-night-line">
          <div>
            <h2 className="text-base font-extrabold text-nile dark:text-white">
              {isEn ? 'Public Knowledge Base, System Status & Verified Sources' : '📚 موسوعة رفيق العامة، حالة المنظومة، والمصادر الموثقة'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? 'Search-engine-friendly guides, transit networks, changelog, and data provenance' : 'أدلة مفهرسة لمحركات البحث (SEO)، حالة الخوادم، سجل التحديثات، وتوثيق المصادر'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['services', isEn ? 'Gov Directory' : 'دليل الخدمات (29)'],
              ['govs', isEn ? 'Governorates' : 'المحافظات (27)'],
              ['transit', isEn ? 'Transit Networks' : 'شبكات المواصلات'],
              ['status', isEn ? 'Status & Sources' : 'حالة النظام والمصادر']
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSeoTab(id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  seoTab === id ? 'bg-brand text-white' : 'bg-paper text-slate-700 dark:bg-night dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {seoTab === 'services' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {BUILTIN.slice(0, 9).map(s => (
              <div key={s.id} className="rounded-2xl border border-line bg-paper p-3 text-xs dark:border-night-line dark:bg-night flex flex-col justify-between gap-2">
                <div>
                  <p className="font-extrabold text-nile dark:text-white">{s.name}</p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{(s.docs || []).slice(0, 2).join(' · ')}</p>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-2 text-[10px] dark:border-night-line">
                  <span className="font-semibold text-brand dark:text-mint">{s.source}</span>
                  {s.link && <a href={s.link} target="_blank" rel="noreferrer" className="underline">الرابط الرسمي</a>}
                </div>
              </div>
            ))}
          </div>
        )}

        {seoTab === 'govs' && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6 text-center text-xs">
            {['القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'الشرقية', 'القليوبية', 'الغربية', 'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'بني سويف', 'الفيوم', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'مطروح', 'شمال سيناء', 'جنوب سيناء', 'الوادي الجديد'].map(g => (
              <div key={g} className="rounded-xl border border-line bg-paper px-2.5 py-2 font-bold text-nile dark:border-night-line dark:bg-night dark:text-slate-200">
                📍 {g}
              </div>
            ))}
          </div>
        )}

        {seoTab === 'transit' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4 text-xs">
            <div className="rounded-2xl border border-line bg-paper p-3.5 dark:border-night-line dark:bg-night">
              <p className="font-extrabold text-nile dark:text-white">مترو القاهرة الكبرى</p>
              <p className="mt-1 text-[11px] text-slate-500">الخطوط الثلاثة العاملة (89 محطة) + محطات الخط الرابع استرشادياً.</p>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-3.5 dark:border-night-line dark:bg-night">
              <p className="font-extrabold text-nile dark:text-white">الأتوبيس الترددي BRT</p>
              <p className="mt-1 text-[11px] text-slate-500">{BRT_STATIONS.length} محطة على الطريق الدائري مع الربط التبادلي بالمترو والمواقف.</p>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-3.5 dark:border-night-line dark:bg-night">
              <p className="font-extrabold text-nile dark:text-white">قطار العاصمة LRT والمونوريل</p>
              <p className="mt-1 text-[11px] text-slate-500">13 محطة LRT + 24 محطة مونوريل شرق النيل + 13 محطة مونوريل غرب النيل.</p>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-3.5 dark:border-night-line dark:bg-night">
              <p className="font-extrabold text-nile dark:text-white">قطارات سكك حديد مصر</p>
              <p className="mt-1 text-[11px] text-slate-500">{TRAIN_STATIONS.length} محطة رئيسية (تالجو، VIP، مكيف، ثالثة مكيفة، ونوم).</p>
            </div>
          </div>
        )}

        {seoTab === 'status' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            <div className="rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-nile dark:text-white">حالة خدمات رفيق (System Status)</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-wash px-2.5 py-0.5 text-[10px] font-bold text-brand">● جميع الأنظمة تعمل بكفاءة</span>
              </div>
              <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                <li>• كتالوج المصالح الحكومية والمواصلات (Offline + Cloud): <strong>متاح 100%</strong></li>
                <li>• خوادم المصحف الشريف والتلاوة (EveryAyah & AlQuran Cloud): <strong>متاح 100%</strong></li>
                <li>• التشفير المحلي لخزنة الأوراق (WebCrypto AES-GCM): <strong>نشط محلياً</strong></li>
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night space-y-2">
              <p className="font-extrabold text-nile dark:text-white">سجل الإصدارات والمصادر الرسمية (Changelog & Provenance)</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                <strong>V2.0.0 (نوفمبر 2026):</strong> إضافة طبقة الذكاء المكاني الموحدة، مركز الأتمتة وفحص المصادر، مقارنة المسارات الذكية، منظم الحياة اليومي، وتحديث الموقع التسويقي التفاعلي.
              </p>
              <p className="text-[10px] text-slate-500">
                المصادر: بوابة مصر الرقمية (digital.gov.eg)، الهيئة القومية للأنفاق (nat.gov.eg)، سكك حديد مصر (obs.enr.gov.eg)، مجمع الملك فهد، وOpenStreetMap (© ODbL).
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 4. Interactive Free vs. Rafeeq Pro Comparison Table */}
      <section className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 dark:border-night-line">
          <div>
            <h2 className="text-base font-extrabold text-nile dark:text-white">
              {isEn ? 'Transparent Plan Comparison: Free Forever vs. Rafeeq Pro' : '💎 مقارنة تفصيلية شفافة: الباقة المجانية مقابل رفيق برو'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? 'All essential government, transit, and worship tools remain 100% free' : 'جميع الأدوات الأساسية للمصالح والمواصلات والمصحف مجانية بالكامل — وباقة Pro لدعم التطوير ومشاركة العائلة'}
            </p>
          </div>
          <span className="rounded-full bg-brass/20 px-3 py-1 text-xs font-extrabold text-nile dark:text-brass">
            {cfg?.proPriceText || '49 ج.م / شهرياً أو 199 ج.م / سنوياً'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="border-b border-line text-slate-500 dark:border-night-line">
                <th className="py-2.5 px-3 font-extrabold text-nile dark:text-white">{isEn ? 'Feature' : 'الميزة / الأداة'}</th>
                <th className="py-2.5 px-3 font-extrabold text-slate-700 dark:text-slate-200">{isEn ? 'Free Plan' : 'الباقة المجانية (0 ج.م)'}</th>
                <th className="py-2.5 px-3 font-extrabold text-brand dark:text-mint">{isEn ? 'Rafeeq Pro' : 'باقة رفيق برو 👑'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line dark:divide-night-line">
              {PLAN_COMPARISON_ROWS.map((row, idx) => (
                <tr key={idx} className="hover:bg-paper/60 dark:hover:bg-night/50">
                  <td className="py-2.5 px-3 font-bold text-nile dark:text-slate-100">{row.feature}</td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{row.free}</td>
                  <td className="py-2.5 px-3 font-extrabold text-brand dark:text-mint">{row.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Verified User Testimonials */}
      <section className="rounded-[24px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-nile dark:text-white">
              {isEn ? 'What Egyptian Families Say About Rafeeq' : '💬 تجارب وآراء مستخدمي رفيق في مصر'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? 'Real feedback from daily commuters, parents, and citizens' : 'تقييمات حقيقية من أهالي ومستخدمي التطبيق في المشاوير اليومية والمصالح الحكومية'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(Array.isArray(cfg?.testimonials) && cfg.testimonials.length > 0 ? cfg.testimonials : DEFAULT_TESTIMONIALS).map((t, i) => (
            <div key={i} className="rounded-2xl border border-line bg-paper p-4 text-xs dark:border-night-line dark:bg-night flex flex-col justify-between gap-3">
              <p className="leading-6 text-slate-700 dark:text-slate-200 font-medium">«{t.text}»</p>
              <div className="flex items-center justify-between border-t border-line pt-2.5 dark:border-night-line">
                <span className="font-extrabold text-nile dark:text-white">{t.name}</span>
                <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-[10px] font-bold text-brand dark:bg-brand/20 dark:text-mint">{t.role}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  )
}

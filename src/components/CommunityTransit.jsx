import { englishUiText } from '../utils/englishUiText.js'
import { apiUrl } from '../utils/apiBase'
import { getSavedLang } from '../utils/i18nData'
import { trEn } from '../utils/i18nContent'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp, limit} from 'firebase/firestore'
import { Flag, Plus, ThumbsUp, Bus, Train, Navigation, MapPin } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { addConfirmed } from '../utils/confirmedWrite'
import { canSubmitTransitAction, fareReviewed, REPORT_REASONS, ROUTE_STATUSES } from '../utils/transitModeration'
import { EmptyState, ErrorState, StatusBadge } from './ui/StateViews'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent } from '../utils/appContent'
import { uiTextMap } from '../utils/uiText'
import { MICROBUS_HUBS, PUBLIC_BUSES, INTERCITY_BUSES, TRAIN_STATIONS, TRAIN_CLASSES, METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL } from '../data/transit'
import { arDate } from '../utils/dateFormat'
import { intercityCompanies, busOperators, egyptCities } from '../utils/transitOptions'
import { fixHamza } from '../utils/arabicHamza'
import { COMMUNITY_READ, communityReadView } from '../utils/communityRead'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

const TRANSPORT_MODES = [
  { id: 'microbus', labelAr: 'ميكروباص', labelEn: 'Microbus', prefix: 'ميكروباص' },
  { id: 'bus', labelAr: 'نقل عام / ميني باص', labelEn: 'Public Bus / Minibus', prefix: 'أتوبيس' },
  { id: 'intercity', labelAr: 'سوبر جيت / سفر', labelEn: 'Intercity Coach', prefix: 'باص سفر' },
  { id: 'train', labelAr: 'قطارات', labelEn: 'Rail', prefix: 'قطار' },
  { id: 'metro', labelAr: 'مترو الأنفاق', labelEn: 'Metro', prefix: 'مترو' },
  { id: 'brt', labelAr: 'الأتوبيس الترددي', labelEn: 'BRT', prefix: 'BRT' },
  { id: 'lrt', labelAr: 'قطار العاصمة', labelEn: 'LRT', prefix: 'LRT' },
  { id: 'monorail', labelAr: 'المونوريل', labelEn: 'Monorail', prefix: 'مونوريل' }
]

// The lists below are built from src/data/transit.js, so the form can only offer a company, an operator or a
// city the data can actually match. These three typed arrays hold only what the data does not carry, and each
// value is skipped when the data already names it.
const EXTRA_COMPANIES = [
  'سويفل (Swvl)',
  'الحصان الذهبي (Golden Horse)',
  'الاتحاد العربي للنقل البري (مشغّل سوبر جيت)'
]

const EXTRA_CITIES = [
  '6 أكتوبر والشيخ زايد',
  'العاشر من رمضان',
  'بنها (القليوبية)',
  'طنطا (الغربية)',
  'المنصورة (الدقهلية)',
  'الزقازيق (الشرقية)',
  'شبين الكوم (المنوفية)',
  'دمنهور (البحيرة)',
  'كفر الشيخ',
  'دمياط ورأس البر',
  'بورسعيد',
  'الإسماعيلية',
  'السويس والعين السخنة',
  'الغردقة والجونة',
  'شرم الشيخ ودهب',
  'مرسى مطروح والساحل الشمالي',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج'
]

const INTERCITY_COMPANIES = intercityCompanies(EXTRA_COMPANIES)
const BUS_OPERATORS = busOperators()
const EGYPT_CITIES = egyptCities(EXTRA_CITIES)



// A page of community routes per read. The list is browsed, not audited: the newest thirty are what a
// rider came for, and "show more" is the only thing that widens the read.
const ROUTE_LIMIT_FIRST = 30
const ROUTE_LIMIT_MAX = 100

export default function CommunityTransit({ openSignal = 0, activeMode = 'community', lang = 'ar' }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  const isEn = lang === 'en'
  const [routes, setRoutes] = useState([])
  // Three facts, three states: the read came back with rows, the read came back empty, or the read failed. The card
  // used to print "no routes added yet" for the last two, which reads as a fact about the world when it is a fact
  // about us. See src/utils/communityRead.js for the mapping and tests/communityRoutesReadState.test.mjs for the guard.
  const [readState, setReadState] = useState('loading')
  const [readErrorCode, setReadErrorCode] = useState('')
  const [retryTick, setRetryTick] = useState(0)
  const [routeLimit, setRouteLimit] = useState(ROUTE_LIMIT_FIRST)
  const [showForm, setShowForm] = useState(false)
  const [modeFilter, setModeFilter] = useState('all')
  const [selectedMode, setSelectedMode] = useState('microbus')
  const [selectedProvider, setSelectedProvider] = useState('')
  const [lineNo, setLineNo] = useState('')
  const formRef = useRef(null)

  // Opened from the "suggest a route" button at the top of the transit page
  useEffect(() => {
    if (!openSignal) return
    setShowForm(true)
    if (activeMode === 'buses') setSelectedMode('bus')
    else if (activeMode === 'intercity') setSelectedMode('intercity')
    else if (activeMode === 'trains') setSelectedMode('train')
    else if (activeMode === 'metro' || activeMode === 'brt' || activeMode === 'lrt' || activeMode === 'monorail') setSelectedMode(activeMode)
    else setSelectedMode('microbus')
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80)
  }, [openSignal, activeMode])

  const [reportId, setReportId] = useState(null)
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0].id)
  const [reportNote, setReportNote] = useState('')
  const [reportProposed, setReportProposed] = useState('')
  const [lastActionMs, setLastActionMs] = useState(0)
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ name: '', origin: '', destination: '', stops: '', fare: '', schedule: '', description: '', serviceClass: '' })
  // Two different things can be missing: a whole line, or one stop or موقف we do not carry at all.
  const [entry, setEntry] = useState('line')
  const [stop, setStop] = useState({ name: '', line: '', place: '', note: '' })

  useEffect(() => {
    // One page of routes, not the whole collection: the first screen is what a rider reads, and the rest
    // is a tap away. Paused while the app is in the background (free-tier reads).
    const q = query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'), limit(routeLimit))
    let stop = null
    const start = () => {
      if (stop) return
      stop = onSnapshot(
        q,
        snap => { setRoutes(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setReadState('ready'); setReadErrorCode('') },
        error => { setReadState('error'); setReadErrorCode(String(error?.code || '')) }
      )
    }
    const halt = () => { if (stop) { stop(); stop = null } }
    const onVisibility = () => { if (document.visibilityState === 'hidden') halt(); else start() }
    if (document.visibilityState !== 'hidden') start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => { document.removeEventListener('visibilitychange', onVisibility); halt() }
  }, [routeLimit, retryTick])

  // Dynamic places suggestions based on selected transport mode
  const placeSuggestions = useMemo(() => {
    const hubNames = (MICROBUS_HUBS || []).map(h => h.hub)
    const hubRoutes = (MICROBUS_HUBS || []).flatMap(h => h.routes || []).slice(0, 35)
    const trainNames = (TRAIN_STATIONS || []).map(t => t.name)
    const metroNames = (METRO_STATIONS || []).map(m => m.name)
    const brtNames = (BRT_ROUTE?.stations || [])
    if (selectedMode === 'intercity') return Array.from(new Set([...EGYPT_CITIES, ...hubNames]))
    if (selectedMode === 'train') return Array.from(new Set([...trainNames, ...EGYPT_CITIES]))
    if (selectedMode === 'metro') return metroNames
    if (selectedMode === 'brt') return brtNames
    if (selectedMode === 'lrt') return (LRT_AND_MONORAIL.find(n => n.id === 'lrt')?.stations || []).map(s => s.name)
    if (selectedMode === 'monorail') return LRT_AND_MONORAIL.filter(n => n.id.startsWith('monorail')).flatMap(n => n.stations.map(s => s.name))
    if (selectedMode === 'bus') return Array.from(new Set([...hubNames, ...metroNames.slice(0, 25), ...EGYPT_CITIES.slice(0, 10)]))
    return Array.from(new Set([...hubNames, ...hubRoutes, ...EGYPT_CITIES]))
  }, [selectedMode])

  const providerOptions = useMemo(() => {
    if (selectedMode === 'intercity') return INTERCITY_COMPANIES
    if (selectedMode === 'bus') return BUS_OPERATORS
    if (selectedMode === 'train') return (TRAIN_CLASSES || []).map(c => c.label).filter(Boolean)
    if (selectedMode === 'metro') return ['مترو الأنفاق']
    if (selectedMode === 'brt') return ['الأتوبيس الترددي']
    if (selectedMode === 'lrt') return ['قطار العاصمة']
    if (selectedMode === 'monorail') return ['مونوريل شرق النيل', 'مونوريل غرب النيل']
    // Microbus hubs are origin/destination places, not transport operators.
    return []
  }, [selectedMode])

  const submitRoute = async e => {
    e.preventDefault()
    const modeObj = TRANSPORT_MODES.find(m => m.id === selectedMode) || TRANSPORT_MODES[0]
    const originClean = form.origin.trim()
    const destClean = form.destination.trim()
    const autoName = form.name.trim() || [
      modeObj.prefix,
      selectedProvider ? `(${selectedProvider})` : '',
      lineNo.trim() ? ts('خط {line}', {line: lineNo.trim()}) : '',
      originClean && destClean ? `${originClean} - ${destClean}` : ''
    ].filter(Boolean).join(' ')

    if (!autoName || !originClean || !destClean) {
      setMsg(isEn ? 'Please select or enter the origin and destination' : tx('ct-hint-pick-points'))
      return
    }
    if (!canSubmitTransitAction(lastActionMs, 30000)) {
      setMsg(isEn ? 'Please wait 30 seconds before adding another route' : ts('انتظر 30 ثانية قبل إرسال خط جديد'))
      return
    }
    try {
      const u = await ensureAuth()
      if (u.isAnonymous) {
        setMsg(isEn ? 'Please sign in with Google first to add a route.' : ts('سجّل الدخول بحساب جوجل الأول عشان تضيف خط جديد.'))
        return
      }
      await addConfirmed({ db, path: 'transitRoutes', payload: {
        name: autoName,
        mode: selectedMode,
        provider: selectedProvider || modeObj.prefix,
        serviceClass: form.serviceClass || '',
        lineNo: lineNo.trim(),
        description: form.description.trim(),
        origin: originClean,
        destination: destClean,
        stops: form.stops.split(/[،,]/).map(s => s.trim()).filter(Boolean),
        fare: form.fare.trim(),
        schedule: form.schedule.trim(),
        status: 'unconfirmed',
        version: 1,
        confirmCount: 0,
        reportCount: 0,
        history: [],
        createdBy: u.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      } })
      setLastActionMs(Date.now())
      setForm({ name: '', origin: '', destination: '', stops: '', fare: '', schedule: '', description: '', serviceClass: '' })
      setLineNo('')
      setShowForm(false)
      setMsg(isEn ? 'Your suggestion is saved for review. Every suggestion is reviewed, and the ones that hold up help other riders find the line.' : ts('وصلنا اقتراحك واتحفظ للمراجعة. كل اقتراح بيتراجع، واللي بيتأكد منه بيساعد ركاب تانيين يلاقوا الخط صح.'))
    } catch {
      setMsg(isEn ? 'Failed to save route. Check your connection.' : tx('ct-save-failed'))
    }
  }

  // A stop we do not carry goes to its own store, unconfirmed, and only a reviewer changes its state.
  // It never touches transitRoutes or the data the screens read, so a suggestion cannot change what riders see.
  const submitStop = async e => {
    e.preventDefault()
    const name = stop.name.trim()
    const place = stop.place.trim()
    if (name.length < 2 || place.length < 3) {
      setMsg(isEn ? 'Write the stop name and where it actually stands.' : ts('اكتب اسم الموقف ومكانه الصح.'))
      return
    }
    if (!canSubmitTransitAction(lastActionMs, 30000)) {
      setMsg(isEn ? 'Please wait 30 seconds before sending another suggestion' : ts('انتظر 30 ثانية قبل ما تبعت اقتراح تاني'))
      return
    }
    try {
      const u = await ensureAuth()
      if (u.isAnonymous) {
        setMsg(isEn ? 'Please sign in with Google first to suggest a stop.' : ts('سجّل الدخول بحساب جوجل الأول عشان تقترح موقف.'))
        return
      }
      await addConfirmed({ db, path: 'transitStops', payload: {
        name: name.slice(0, 120),
        mode: selectedMode,
        line: stop.line.trim().slice(0, 120),
        place: place.slice(0, 200),
        note: stop.note.trim().slice(0, 500),
        status: 'unconfirmed',
        createdBy: u.uid,
        createdAt: serverTimestamp()
      } })
      setLastActionMs(Date.now())
      setStop({ name: '', line: '', place: '', note: '' })
      setShowForm(false)
      setMsg(isEn ? 'We have your stop suggestion. Every suggestion is reviewed, and the ones that hold up help other riders find the stop.' : ts('وصلنا اقتراح الموقف. كل اقتراح بيتراجع، واللي بيتأكد منه بيساعد ركاب تانيين يلاقوا الموقف.'))
    } catch {
      setMsg(isEn ? 'The suggestion was not sent. Try again.' : ts('الاقتراح مابعتش. جرّب تاني.'))
    }
  }

  const confirmRoute = async r => {
    if (!canSubmitTransitAction(lastActionMs, 5000)) return
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const res = await fetch(apiUrl('/api/transit'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'vote', routeId: r.id })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        // The server's own message is a diagnostic, not this screen's voice: it was printed raw, in whatever language the
        // endpoint answered in. The person gets the screen's sentence; the detail goes to the console for us (23 Dec 2026).
        if (data?.error) console.warn('[community-transit] vote refused:', String(data.error).slice(0, 200))
        setMsg(tx('ct-connect-failed'))
        return
      }
      setLastActionMs(Date.now())
      setMsg(tx('ct-confirm-saved'))
    } catch {
      setMsg(tx('ct-confirm-failed'))
    }
  }

  const sendReport = async r => {
    if (!canSubmitTransitAction(lastActionMs, 10000)) {
      setMsg(tx('ct-report-cooldown'))
      return
    }
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const res = await fetch(apiUrl('/api/transit'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'report',
          routeId: r.id,
          reason: reportReason,
          note: reportNote.trim(),
          proposed: reportProposed.trim()
        })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        setMsg(data.error || tx('ct-report-failed'))
        return
      }
      setLastActionMs(Date.now())
      setReportId(null)
      setReportNote('')
      setReportProposed('')
      setMsg(ts('وصلنا بلاغك، وكل بلاغ بيتراجع. البيانات المعروضة مش هتتغير لحد ما يتراجع، والتصحيح اللي يطلع صح بيساعد ركاب تانيين.'))
    } catch {
      setMsg(tx('ct-report-connect-failed'))
    }
  }

  const inp = 'min-h-11 w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-xs outline-none focus:border-emerald dark:border-night-line dark:bg-night'
  // A retry re-opens the read from scratch; the card goes back to loading so it cannot show a stale sentence.
  const retryRead = () => { setReadState('loading'); setReadErrorCode(''); setRetryTick(t => t + 1) }
  const communityView = communityReadView({ state: readState, errorCode: readErrorCode, online: typeof navigator === 'undefined' ? true : navigator.onLine !== false, routeCount: routes.length })
  const visibleRoutes = routes
    .filter(r => r.status !== 'rejected')
    .filter(r => modeFilter === 'all' || r.mode === modeFilter || (r.name || '').includes(TRANSPORT_MODES.find(m => m.id === modeFilter)?.prefix || ''))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold"><Bus size={17} className="text-brand" />{isEn ? 'Community Transit Routes & Suggestions' : tx('ct-heading')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{isEn ? 'Pick the transport type, company or hub, origin & destination in seconds.' : tx('ct-intro')}</p>
        </div>
        <button onClick={() => setShowForm(v => !v)} className="min-h-11 inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white shadow-sm">
          <Plus size={14} />{showForm ? (isEn ? 'Cancel' : tx('ct-cancel')) : (isEn ? 'Add / Suggest Route' : tx('ct-add-line'))}
        </button>
      </div>

      {msg && <div className="rounded-2xl bg-mint/50 px-3.5 py-2 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">{msg}</div>}

      {showForm && (
        <form ref={formRef} onSubmit={entry === 'line' ? submitRoute : submitStop} className="scroll-mt-20 space-y-3 rounded-3xl border-2 border-brand/30 bg-white p-4 shadow-md dark:border-night-line dark:bg-night-2">
          {/* What is missing: a whole line, or one stop we do not carry? */}
          <div className="flex flex-wrap gap-1.5">
            {[['line', isEn ? 'Add a whole line' : ts('أضف خط كامل')], ['stop', isEn ? 'Add a stop here' : ts('أضف محطة هنا')]].map(([id, label]) => (
              <button key={id} type="button" onClick={() => setEntry(id)} className={'min-h-11 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ' + (entry === id ? 'bg-nile text-white dark:bg-brand' : 'bg-paper text-nile hover:bg-mint-wash dark:bg-night dark:text-slate-200')}>{label}</button>
            ))}
          </div>
          {/* Step 1: Select Transport Type */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold text-nile dark:text-mint">
              {isEn ? '1. Select Transport Type:' : ts('1. اختر نوع المواصلة:')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TRANSPORT_MODES.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { setSelectedMode(m.id); setSelectedProvider('') }}
                  className={'min-h-11 rounded-xl px-3 py-1.5 text-xs font-bold transition ' + (selectedMode === m.id ? 'bg-brand text-white shadow-sm' : 'bg-paper text-nile hover:bg-mint-wash dark:bg-night dark:text-slate-200')}
                >
                  {isEn ? m.labelEn : m.labelAr}
                </button>
              ))}
            </div>
          </div>

          {entry === 'line' && <>
          {/* Step 2: Select Company / Hub / Train Class from existing data */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {providerOptions.length > 0 && <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                {selectedMode === 'intercity'
                  ? (isEn ? '2. Select Bus Company:' : ts('2. اختر شركة الباص:'))
                  : selectedMode === 'bus'
                  ? (isEn ? '2. Select Bus Operator:' : ts('2. اختر جهة الأتوبيس / الميني باص:'))
                  : selectedMode === 'train'
                  ? (isEn ? '2. Select Train Class:' : ts('2. اختر درجة القطار:'))
                  : (isEn ? '2. Select Network:' : ts('2. اختر الشبكة:'))}
              </label>
              <select className={inp} value={selectedProvider} onChange={e => setSelectedProvider(e.target.value)}>
                <option value="">{isEn ? '— Optional —' : tx('ct-optional')}</option>
                {providerOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                {selectedMode === 'bus'
                  ? (isEn ? 'Bus / Line Number (e.g. M5, 111):' : ts('رقم الأتوبيس / الخط (مثال: M5 أو 111):'))
                  : selectedMode === 'train'
                  ? (isEn ? 'Train Number (Optional, e.g. 980):' : ts('رقم القطار إن وجد (مثال: 980):'))
                  : (isEn ? 'Custom Route / Line Name (Optional):' : tx('ct-extra-name'))}
              </label>
              <input
                className={inp}
                placeholder={selectedMode === 'bus' ? ts('مثال: M5 أو 356') : ts('يُملأ تلقائياً من اختياراتك لو تركته فارغاً')}
                value={selectedMode === 'bus' || selectedMode === 'train' ? lineNo : form.name}
                onChange={e => {
                  if (selectedMode === 'bus' || selectedMode === 'train') setLineNo(e.target.value)
                  else setForm({ ...form, name: e.target.value })
                }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">{isEn ? 'Service class (optional):' : tx('ct-service-class')}</label>
            <select className={inp} value={form.serviceClass} onChange={e => setForm({ ...form, serviceClass: e.target.value })}>
              <option value="">{isEn ? 'No preference' : tx('ct-no-class')}</option>
              {(selectedMode === 'intercity' ? ['اقتصادي','مكيف','سياحي','VIP','رجال أعمال','مميز'] : selectedMode === 'train' ? ['ثالثة تهوية','ثالثة مكيفة','ثانية مكيفة','أولى مكيفة','VIP','نوم'] : selectedMode === 'bus' ? ['عادي','مكيف','ميني باص','مميز'] : ['عادي','مكيف','مميز']).map(x => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>

          {/* Step 3: Origin & Destination with Datalist of all Stations, Hubs & Cities */}
          <datalist id="rfq-transit-places-list">
            {placeSuggestions.map(p => <option key={p} value={p} />)}
          </datalist>

          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold text-nile dark:text-mint">
              {isEn ? '3. From (Origin) & To (Destination) — Pick from list or type any area:' : ts('3. من فين لفين؟ (اختر من القائمة المنسدلة أو اكتب اسم المنطقة/المدينة):')}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                list="rfq-transit-places-list"
                className={inp}
                placeholder={isEn ? 'From (Origin station / hub / city)...' : tx('ct-from-placeholder')}
                value={form.origin}
                onChange={e => setForm({ ...form, origin: e.target.value })}
              />
              <input
                list="rfq-transit-places-list"
                className={inp}
                placeholder={isEn ? 'To (Destination station / hub / city)...' : tx('ct-to-placeholder')}
                value={form.destination}
                onChange={e => setForm({ ...form, destination: e.target.value })}
              />
            </div>
            {/* Quick-pick popular origin/destination chips */}
            <div className="flex flex-wrap items-center gap-1 text-xs">
              <span className="shrink-0 font-bold text-slate-400">{isEn ? 'Quick pick:' : tx('ct-quick-pick')}</span>
              {placeSuggestions.slice(0, 8).map(pl => (
                <button
                  key={pl}
                  type="button"
                  onClick={() => {
                    if (!form.origin) setForm(f => ({ ...f, origin: pl }))
                    else if (!form.destination && form.origin !== pl) setForm(f => ({ ...f, destination: pl }))
                    else setForm(f => ({ ...f, origin: pl }))
                  }}
                  className="min-h-11 shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 font-bold text-nile hover:border-brand dark:border-night-line dark:bg-night dark:text-slate-200"
                >
                  {pl}
                </button>
              ))}
            </div>
          </div>

          {/* Step 4: Quick Fare Picker + Schedule + Notes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold text-nile dark:text-mint">
              {isEn ? '4. Fare & Schedule (enter only if confirmed):' : ts('4. الأجرة والمواعيد (اكتب السعر لو متأكد منه فقط):')}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input className={inp} placeholder={isEn ? 'Fare paid / confirmed (optional)' : ts('الأجرة لو متأكد (اختياري، بتتراجع قبل ما تظهر)')} value={form.fare} onChange={e => setForm({ ...form, fare: e.target.value })} />
              <input className={inp} placeholder={isEn ? 'Operating Hours / Schedule (Optional)' : tx('ct-hours')} value={form.schedule} onChange={e => setForm({ ...form, schedule: e.target.value })} />
            </div>
          </div>

          <input className={inp} placeholder={isEn ? 'Intermediate stops separated by comma (Optional)' : tx('ct-stops')} value={form.stops} onChange={e => setForm({ ...form, stops: e.target.value })} />
          <textarea className={inp} rows={2} placeholder={isEn ? 'Helpful notes for passengers (e.g. where exactly it stands)...' : tx('ct-note-placeholder')} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </>}

          {entry === 'stop' && <>
            <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{isEn ? ts('A stop or موقف we do not carry. Say where it actually stands; a reviewer checks it before anything changes on the screen.') : ts('موقف أو محطة مش موجودة عندنا. اكتب مكانها الصح، والاقتراح بيتراجع قبل ما أي حاجة تتغير على الشاشة.')}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">{isEn ? 'Stop or station name:' : ts('اسم الموقف أو المحطة:')}</label>
                <input className={inp} value={stop.name} onChange={e => setStop({ ...stop, name: e.target.value })} placeholder={isEn ? 'e.g. the new Giza stand' : ts('مثال: موقف الجيزة الجديد')}/>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">{isEn ? 'Which line stands there (optional):' : ts('الخط أو الميكروباص اللي بيقف هناك (اختياري):')}</label>
                <input className={inp} value={stop.line} onChange={e => setStop({ ...stop, line: e.target.value })} placeholder={isEn ? 'e.g. microbus 956' : ts('مثال: ميكروباص 956')}/>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">{isEn ? 'Where exactly is it? (a landmark a stranger can find)' : ts('مكانها فين بالظبط؟ (علامة يعرفها اللي مش من هناك)')}</label>
              <input className={inp} value={stop.place} onChange={e => setStop({ ...stop, place: e.target.value })} placeholder={isEn ? 'e.g. under the ring road bridge, beside the pharmacy' : ts('مثال: تحت كوبري الدائري، جنب الصيدلية')}/>
            </div>
            <textarea className={inp} rows={2} placeholder={isEn ? 'Anything else that helps the reviewer (optional)' : ts('أي حاجة تانية تساعد المراجع (اختياري)')} value={stop.note} onChange={e => setStop({ ...stop, note: e.target.value })} />
          </>}
          <button type="submit" className="min-h-11 w-full rounded-xl bg-brand py-2.5 text-xs font-extrabold text-white shadow-sm">
            {entry === 'line' ? (isEn ? 'Submit Route Suggestion' : tx('ct-publish')) : (isEn ? 'Send the stop suggestion' : ts('ابعت اقتراح المحطة'))}
          </button>
        </form>
      )}

      {/* Filter Community Routes by Mode */}
      {routes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setModeFilter('all')} className={'inline-flex min-h-11 items-center rounded-full px-3 py-1 text-xs font-bold ' + (modeFilter === 'all' ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>
            {isEn ? 'All Routes' : tx('ct-all-lines')}
          </button>
          {TRANSPORT_MODES.map(m => (
            <button key={m.id} type="button" onClick={() => setModeFilter(m.id)} className={'inline-flex min-h-11 items-center rounded-full px-3 py-1 text-xs font-bold ' + (modeFilter === m.id ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>
              {isEn ? m.labelEn : m.labelAr}
            </button>
          ))}
        </div>
      )}

      {visibleRoutes.map(r => {
        const st = ROUTE_STATUSES[r.status] || ROUTE_STATUSES.unconfirmed
        return (
          <div key={r.id} className="space-y-2 rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-ink dark:text-softgray">{fixHamza(r.name)}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{r.origin} ← {r.destination}</p>
              </div>
              <StatusBadge label={st.label} tone={st.tone} />
            </div>
            {!!r.stops?.length && <p className="text-xs text-slate-600 dark:text-slate-300">{englishUiText("المحطات:", lang)}{" "}{r.stops.join(' · ')}</p>}
            {r.description && <p className="text-xs text-slate-500 dark:text-slate-400">{r.description}</p>}
            <div className="flex flex-wrap gap-3 text-xs text-slate-500">
              {r.fare && (fareReviewed(r) ? <span>{ts('الأجرة:')} <strong>{r.fare}</strong>{" "}{englishUiText("· اتراجعت", lang)}{" "}{arDate(String(r.fareReview.verifiedAt).slice(0,10))} ({r.fareReview.evidence})</span> : <span>{ts('الأجرة: مش معروضة لحد ما تتراجع وتتوثق من مصدر')}</span>)}
              {r.schedule && <span>{ts('المواعيد:')} <strong>{r.schedule}</strong></span>}
              <span>{ts('تأكيدات:')} <strong>{r.confirmCount || 0}</strong></span>
              <span>{ts('إبلاغات:')} <strong>{r.reportCount || 0}</strong></span>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => confirmRoute(r)} className="min-h-11 inline-flex items-center gap-1 rounded-xl bg-mint/40 px-3 py-1.5 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">
                <ThumbsUp size={13} /> {ts('تأكيد المعلومة')}
              </button>
              <button onClick={() => setReportId(reportId === r.id ? null : r.id)} className="min-h-11 inline-flex items-center gap-1 rounded-xl bg-softgray px-3 py-1.5 text-xs font-semibold text-ink dark:bg-night-line dark:text-softgray">
                <Flag size={13} /> {ts('إبلاغ عن تغيير')}
              </button>
            </div>
            {reportId === r.id && (
              <div className="space-y-2 rounded-2xl border border-softgray bg-cream p-3 dark:border-night-line dark:bg-night">
                <select className={inp} value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  {REPORT_REASONS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
                {(reportReason === 'fare_change' || reportReason === 'stops_changed' || reportReason === 'stop_wrong_place') && <input className={inp} aria-label={tx('ct-correct-verdict')} placeholder={reportReason === 'fare_change' ? tx('ct-correct-fare') : reportReason === 'stop_wrong_place' ? ts('اكتب المكان الصح للمحطة أو الموقف') : tx('ct-correct-route')} value={reportProposed} onChange={e => setReportProposed(e.target.value)} />}
                <input className={inp} placeholder={tx('ct-details-optional')} value={reportNote} onChange={e => setReportNote(e.target.value)} />
                <p className="text-xs text-slate-500">{ts('اقتراحك بيروح للمراجعة، وكل بلاغ بيتراجع. اللي معروض دلوقتي مش بيتغير لحد ما يتراجع، والتصحيح اللي يطلع صح بيوصل لباقي الركاب.')}</p>
                <button onClick={() => sendReport(r)} className="min-h-11 rounded-xl bg-coral px-4 py-1.5 text-xs font-bold text-white">{ts('إرسال البلاغ')}</button>
              </div>
            )}
          </div>
        )
      })}

      {routes.length >= routeLimit && routeLimit < ROUTE_LIMIT_MAX && (
        <button type="button" onClick={() => setRouteLimit(n => Math.min(n + ROUTE_LIMIT_FIRST, ROUTE_LIMIT_MAX))} className="min-h-11 w-full rounded-xl border border-softgray bg-white py-2.5 text-xs font-bold text-ink dark:border-night-line dark:bg-night-2 dark:text-softgray">
          {isEn ? 'Show more routes' : ts('اعرض خطوط أكثر')}
        </button>
      )}

      {communityView === COMMUNITY_READ.EMPTY && <EmptyState lang={lang} title={isEn ? 'No community routes added yet' : tx('ct-empty-none')} description={isEn ? 'Be the first to suggest a route to help others.' : tx('ct-empty-first')} action={<button type="button" onClick={() => setShowForm(true)} className="mt-1 min-h-11 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{isEn ? 'Add a route' : tx('ct-empty-add')}</button>} />}
      {(communityView === COMMUNITY_READ.OFFLINE || communityView === COMMUNITY_READ.UNREADABLE) && (
        <ErrorState
          title={isEn
            ? (communityView === COMMUNITY_READ.OFFLINE ? 'We could not reach the server' : 'We could not read the community routes')
            : tx(communityView === COMMUNITY_READ.OFFLINE ? 'ct-read-offline' : 'ct-read-failed')}
          description={isEn
            ? (communityView === COMMUNITY_READ.OFFLINE
              ? 'Community routes are read from the server. Try again when the connection is back; this does not mean there are none.'
              : 'This does not mean there are no routes. Try again in a moment.')
            : tx(communityView === COMMUNITY_READ.OFFLINE ? 'ct-read-offline-first' : 'ct-read-failed-first')}
          onRetry={retryRead}
          lang={lang}
        />
      )}
    </div>
  )
}

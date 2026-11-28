import { apiUrl } from '../utils/apiBase'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp, limit} from 'firebase/firestore'
import { Flag, Plus, ThumbsUp, Bus, Train, Navigation, MapPin } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { canSubmitTransitAction, fareReviewed, REPORT_REASONS, ROUTE_STATUSES } from '../utils/transitModeration'
import { EmptyState, StatusBadge } from './ui/StateViews'
import { MICROBUS_HUBS, PUBLIC_BUSES, INTERCITY_BUSES, TRAIN_STATIONS, TRAIN_CLASSES, METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL } from '../data/transit'
import { dmy } from '../utils/dateFormat'

const TRANSPORT_MODES = [
  { id: 'microbus', labelAr: 'ميكروباص', labelEn: 'Microbus', prefix: 'ميكروباص' },
  { id: 'bus', labelAr: 'نقل عام / ميني باص', labelEn: 'Public Bus / Minibus', prefix: 'أتوبيس' },
  { id: 'intercity', labelAr: 'سوبر جيت / سفر', labelEn: 'Intercity Coach', prefix: 'باص سفر' },
  { id: 'train', labelAr: 'قطارات', labelEn: 'Rail', prefix: 'قطار' },
  { id: 'metro', labelAr: 'مترو الأنفاق', labelEn: 'Metro', prefix: 'مترو' },
  { id: 'brt', labelAr: 'الترددي BRT', labelEn: 'BRT', prefix: 'BRT' },
  { id: 'lrt', labelAr: 'قطار العاصمة LRT', labelEn: 'LRT', prefix: 'LRT' },
  { id: 'monorail', labelAr: 'المونوريل', labelEn: 'Monorail', prefix: 'مونوريل' }
]

const INTERCITY_COMPANIES = [
  'سوبر جيت (الاتحاد العربي للنقل البري)',
  'الاتحاد العربي للنقل البري (مشغّل سوبر جيت)',
  'الحصان الذهبي (Golden Horse)',
  'جو باص (Go Bus)',
  'بلو باص (Blue Bus)',
  'سويفل (Swvl)',
  'وايت باص (White Bus)',
  'شرق الدلتا للنقل والسياحة',
  'غرب ووسط الدلتا للنقل والسياحة',
  'الصعيد للنقل والسياحة (EGBus)',
  'أخرى'
]

const BUS_OPERATORS = [
  'هيئة النقل العام بالقاهرة',
  'مواصلات مصر (Mwasalat Misr)',
  'ميني باص / جمعية نقل جماعي',
  'نقل داخلي بالمحافظات',
  'أتوبيس العاصمة الإدارية'
]

const EGYPT_CITIES = [
  'القاهرة (رمسيس / الترجمان / ألماظة)',
  'الجيزة (المنيب / مشعل / الحصري)',
  'الإسكندرية (محرم بك / سيدي جابر)',
  '6 أكتوبر والشيخ زايد',
  'القاهرة الجديدة (التجمع الخامس)',
  'العاصمة الإدارية الجديدة',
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
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'العريش (شمال سيناء)',
  'الخارجة والداخلة (الوادي الجديد)'
]



export default function CommunityTransit({ openSignal = 0, activeMode = 'community', lang = 'ar' }) {
  const isEn = lang === 'en'
  const [routes, setRoutes] = useState([])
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

  useEffect(() => {
    // Capped at 100 routes and paused while the app is in the background (free-tier reads).
    const q = query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'), limit(100))
    let stop = null
    const start = () => { if (!stop) stop = onSnapshot(q, snap => setRoutes(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => {}) }
    const halt = () => { if (stop) { stop(); stop = null } }
    const onVisibility = () => { if (document.visibilityState === 'hidden') halt(); else start() }
    if (document.visibilityState !== 'hidden') start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => { document.removeEventListener('visibilitychange', onVisibility); halt() }
  }, [])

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
    if (selectedMode === 'brt') return ['الأتوبيس الترددي BRT']
    if (selectedMode === 'lrt') return ['قطار العاصمة LRT']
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
      lineNo.trim() ? `خط ${lineNo.trim()}` : '',
      originClean && destClean ? `${originClean} - ${destClean}` : ''
    ].filter(Boolean).join(' ')

    if (!autoName || !originClean || !destClean) {
      setMsg(isEn ? 'Please select or enter the origin and destination' : 'اختر أو اكتب نقطة البداية ونقطة الوصول')
      return
    }
    if (!canSubmitTransitAction(lastActionMs, 30000)) {
      setMsg(isEn ? 'Please wait 30 seconds before adding another route' : 'انتظر 30 ثانية قبل إرسال خط جديد')
      return
    }
    try {
      const u = await ensureAuth()
      if (u.isAnonymous) {
        setMsg(isEn ? 'Please sign in with Google first to add a route.' : 'سجّل الدخول بحساب جوجل الأول عشان تضيف خط جديد.')
        return
      }
      await addDoc(collection(db, 'transitRoutes'), {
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
      })
      setLastActionMs(Date.now())
      setForm({ name: '', origin: '', destination: '', stops: '', fare: '', schedule: '', description: '', serviceClass: '' })
      setLineNo('')
      setShowForm(false)
      setMsg(isEn ? 'Route submitted as unconfirmed until community/admin verification.' : 'تمت إضافة الخط بحالة "غير مؤكد" لحين تأكيد المجتمع أو مراجعة الإدارة.')
    } catch {
      setMsg(isEn ? 'Failed to save route. Check your connection.' : 'تعذر حفظ الخط، تأكد من الاتصال بالإنترنت.')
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
        setMsg(data.error || 'تعذر الاتصال بالسيرفر، جرّب تاني.')
        return
      }
      setLastActionMs(Date.now())
      setMsg('تم تسجيل تأكيدك للخط.')
    } catch {
      setMsg('تعذر الاتصال بالخادم لتسجيل التأكيد.')
    }
  }

  const sendReport = async r => {
    if (!canSubmitTransitAction(lastActionMs, 10000)) {
      setMsg('انتظر قليلاً قبل إرسال بلاغ آخر')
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
        setMsg(data.error || 'تعذر إرسال البلاغ.')
        return
      }
      setLastActionMs(Date.now())
      setReportId(null)
      setReportNote('')
      setReportProposed('')
      setMsg('تم إرسال البلاغ للمراجعة دون حذف البيانات السابقة.')
    } catch {
      setMsg('تعذر الاتصال بالخادم لإرسال البلاغ.')
    }
  }

  const inp = 'w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-xs outline-none focus:border-emerald dark:border-night-line dark:bg-night'
  const visibleRoutes = routes
    .filter(r => r.status !== 'rejected')
    .filter(r => modeFilter === 'all' || r.mode === modeFilter || (r.name || '').includes(TRANSPORT_MODES.find(m => m.id === modeFilter)?.prefix || ''))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold"><Bus size={17} className="text-brand" />{isEn ? 'Community Transit Routes & Suggestions' : 'خطوط المواصلات المجتمعية واقتراح الخطوط'}</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{isEn ? 'Pick the transport type, company or hub, origin & destination in seconds.' : 'اختر نوع المواصلة (ميكروباص، نقل عام، سوبر جيت، قطار) وحدد البداية والوصول والأجرة بضغطة زر.'}</p>
        </div>
        <button onClick={() => setShowForm(v => !v)} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white shadow-sm">
          <Plus size={14} />{showForm ? (isEn ? 'Cancel' : 'إلغاء') : (isEn ? 'Add / Suggest Route' : 'أضف خط مواصلات')}
        </button>
      </div>

      {msg && <div className="rounded-2xl bg-mint/50 px-3.5 py-2 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">{msg}</div>}

      {showForm && (
        <form ref={formRef} onSubmit={submitRoute} className="scroll-mt-20 space-y-3 rounded-3xl border-2 border-brand/30 bg-white p-4 shadow-md dark:border-night-line dark:bg-night-2">
          {/* Step 1: Select Transport Type */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-extrabold text-nile dark:text-mint">
              {isEn ? '1. Select Transport Type:' : '1. اختر نوع المواصلة:'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TRANSPORT_MODES.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { setSelectedMode(m.id); setSelectedProvider('') }}
                  className={'rounded-xl px-3 py-1.5 text-[11px] font-bold transition ' + (selectedMode === m.id ? 'bg-brand text-white shadow-sm' : 'bg-paper text-nile hover:bg-mint-wash dark:bg-night dark:text-slate-200')}
                >
                  {isEn ? m.labelEn : m.labelAr}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Select Company / Hub / Train Class from existing data */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {providerOptions.length > 0 && <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {selectedMode === 'intercity'
                  ? (isEn ? '2. Select Bus Company:' : '2. اختر شركة الباص:')
                  : selectedMode === 'bus'
                  ? (isEn ? '2. Select Bus Operator:' : '2. اختر جهة الأتوبيس / الميني باص:')
                  : selectedMode === 'train'
                  ? (isEn ? '2. Select Train Class:' : '2. اختر درجة القطار:')
                  : (isEn ? '2. Select Network:' : '2. اختر الشبكة:')}
              </label>
              <select className={inp} value={selectedProvider} onChange={e => setSelectedProvider(e.target.value)}>
                <option value="">{isEn ? '— Optional —' : '— اختياري —'}</option>
                {providerOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>}

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {selectedMode === 'bus'
                  ? (isEn ? 'Bus / Line Number (e.g. M5, 111):' : 'رقم الأتوبيس / الخط (مثال: M5 أو 111):')
                  : selectedMode === 'train'
                  ? (isEn ? 'Train Number (Optional, e.g. 980):' : 'رقم القطار إن وجد (مثال: 980):')
                  : (isEn ? 'Custom Route / Line Name (Optional):' : 'اسم إضافي للخط أو الشركة (اختياري):')}
              </label>
              <input
                className={inp}
                placeholder={selectedMode === 'bus' ? 'مثال: M5 أو 356' : 'يُملأ تلقائياً من اختياراتك لو تركته فارغاً'}
                value={selectedMode === 'bus' || selectedMode === 'train' ? lineNo : form.name}
                onChange={e => {
                  if (selectedMode === 'bus' || selectedMode === 'train') setLineNo(e.target.value)
                  else setForm({ ...form, name: e.target.value })
                }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">{isEn ? 'Service class (optional):' : 'فئة الخدمة (اختياري):'}</label>
            <select className={inp} value={form.serviceClass} onChange={e => setForm({ ...form, serviceClass: e.target.value })}>
              <option value="">{isEn ? 'Not specified' : 'غير محددة'}</option>
              {(selectedMode === 'intercity' ? ['اقتصادي','مكيف','سياحي','VIP','رجال أعمال','مميز'] : selectedMode === 'train' ? ['ثالثة تهوية','ثالثة مكيفة','ثانية مكيفة','أولى مكيفة','VIP','نوم'] : selectedMode === 'bus' ? ['عادي','مكيف','ميني باص','مميز'] : ['عادي','مكيف','مميز']).map(x => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>

          {/* Step 3: Origin & Destination with Datalist of all Stations, Hubs & Cities */}
          <datalist id="rfq-transit-places-list">
            {placeSuggestions.map(p => <option key={p} value={p} />)}
          </datalist>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-extrabold text-nile dark:text-mint">
              {isEn ? '3. From (Origin) & To (Destination) — Pick from list or type any area:' : '3. من فين لفين؟ (اختر من القائمة المنسدلة أو اكتب اسم المنطقة/المدينة):'}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                list="rfq-transit-places-list"
                className={inp}
                placeholder={isEn ? 'From (Origin station / hub / city)...' : 'من: نقطة البداية (اختر أو اكتب)...'}
                value={form.origin}
                onChange={e => setForm({ ...form, origin: e.target.value })}
              />
              <input
                list="rfq-transit-places-list"
                className={inp}
                placeholder={isEn ? 'To (Destination station / hub / city)...' : 'إلى: نقطة النهاية / الوصول (اختر أو اكتب)...'}
                value={form.destination}
                onChange={e => setForm({ ...form, destination: e.target.value })}
              />
            </div>
            {/* Quick-pick popular origin/destination chips */}
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              <span className="shrink-0 font-bold text-slate-400">{isEn ? 'Quick pick:' : 'اختيار سريع:'}</span>
              {placeSuggestions.slice(0, 8).map(pl => (
                <button
                  key={pl}
                  type="button"
                  onClick={() => {
                    if (!form.origin) setForm(f => ({ ...f, origin: pl }))
                    else if (!form.destination && form.origin !== pl) setForm(f => ({ ...f, destination: pl }))
                    else setForm(f => ({ ...f, origin: pl }))
                  }}
                  className="shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 font-bold text-nile hover:border-brand dark:border-night-line dark:bg-night dark:text-slate-200"
                >
                  {pl}
                </button>
              ))}
            </div>
          </div>

          {/* Step 4: Quick Fare Picker + Schedule + Notes */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-extrabold text-nile dark:text-mint">
              {isEn ? '4. Fare & Schedule (enter only if confirmed):' : '4. الأجرة والمواعيد (اكتب السعر لو متأكد منه فقط):'}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input className={inp} placeholder={isEn ? 'Fare paid / confirmed (optional)' : 'الأجرة لو متأكد (اختياري، بتتراجع قبل ما تظهر)'} value={form.fare} onChange={e => setForm({ ...form, fare: e.target.value })} />
              <input className={inp} placeholder={isEn ? 'Operating Hours / Schedule (Optional)' : 'مواعيد العمل أو القيام (اختياري)'} value={form.schedule} onChange={e => setForm({ ...form, schedule: e.target.value })} />
            </div>
          </div>

          <input className={inp} placeholder={isEn ? 'Intermediate stops separated by comma (Optional)' : 'المحطات أو المناطق الوسيطة في الطريق (اختياري — افصل بفاصلة ،)'} value={form.stops} onChange={e => setForm({ ...form, stops: e.target.value })} />
          <textarea className={inp} rows={2} placeholder={isEn ? 'Helpful notes for passengers (e.g. where exactly it stands)...' : 'ملاحظة تساعد الركاب (مثال: بيقف قدام مخرج مترو كذا أو بياخد الدائري)...'} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="w-full rounded-xl bg-brand py-2.5 text-xs font-extrabold text-white shadow-sm">
            {isEn ? 'Submit Route Suggestion' : 'نشر خط المواصلات لمساعدة الناس ✓'}
          </button>
        </form>
      )}

      {/* Filter Community Routes by Mode */}
      {routes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setModeFilter('all')} className={'rounded-full px-3 py-1 text-[11px] font-bold ' + (modeFilter === 'all' ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>
            {isEn ? 'All Routes' : 'كل الخطوط المضافة'}
          </button>
          {TRANSPORT_MODES.map(m => (
            <button key={m.id} type="button" onClick={() => setModeFilter(m.id)} className={'rounded-full px-3 py-1 text-[11px] font-bold ' + (modeFilter === m.id ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>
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
                <h4 className="text-sm font-bold text-ink dark:text-softgray">{r.name}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{r.origin} ← {r.destination}</p>
              </div>
              <StatusBadge label={st.label} tone={st.tone} />
            </div>
            {!!r.stops?.length && <p className="text-[11px] text-slate-600 dark:text-slate-300">المحطات: {r.stops.join(' · ')}</p>}
            {r.description && <p className="text-[11px] text-slate-500 dark:text-slate-400">{r.description}</p>}
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
              {r.fare && (fareReviewed(r) ? <span>الأجرة: <strong>{r.fare}</strong> · اتراجعت {dmy(String(r.fareReview.verifiedAt).slice(0,10))} ({r.fareReview.evidence})</span> : <span>الأجرة: مش معروضة لحد ما تتراجع وتتوثق من مصدر</span>)}
              {r.schedule && <span>المواعيد: <strong>{r.schedule}</strong></span>}
              <span>تأكيدات: <strong>{r.confirmCount || 0}</strong></span>
              <span>إبلاغات: <strong>{r.reportCount || 0}</strong></span>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => confirmRoute(r)} className="inline-flex items-center gap-1 rounded-xl bg-mint/40 px-3 py-1.5 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">
                <ThumbsUp size={13} /> تأكيد المعلومة
              </button>
              <button onClick={() => setReportId(reportId === r.id ? null : r.id)} className="inline-flex items-center gap-1 rounded-xl bg-softgray px-3 py-1.5 text-xs font-semibold text-ink dark:bg-night-line dark:text-softgray">
                <Flag size={13} /> إبلاغ عن تغيير
              </button>
            </div>
            {reportId === r.id && (
              <div className="space-y-2 rounded-2xl border border-softgray bg-cream p-3 dark:border-night-line dark:bg-night">
                <select className={inp} value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  {REPORT_REASONS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
                {(reportReason === 'fare_change' || reportReason === 'stops_changed') && <input className={inp} aria-label="الصحيح في رأيك" placeholder={reportReason === 'fare_change' ? 'الأجرة الصحيحة في رأيك' : 'المحطات أو المسار الصحيح'} value={reportProposed} onChange={e => setReportProposed(e.target.value)} />}
                <input className={inp} placeholder="تفاصيل أو مصدر (اختياري)" value={reportNote} onChange={e => setReportNote(e.target.value)} />
                <p className="text-[11px] text-slate-500">اقتراحك بيروح للمراجعة. المعروض دلوقتي مش بيتغير لحد ما يتراجع.</p>
                <button onClick={() => sendReport(r)} className="rounded-xl bg-coral px-4 py-1.5 text-xs font-bold text-white">إرسال البلاغ</button>
              </div>
            )}
          </div>
        )
      })}

      {!visibleRoutes.length && <EmptyState title={isEn ? 'No community routes added yet' : 'لا توجد خطوط مجتمعية مضافة بعد'} description={isEn ? 'Be the first to suggest a route to help others.' : 'كن أول من يضيف خط مواصلات ليساعد غيره.'} action={<button type="button" onClick={() => setShowForm(true)} className="mt-1 min-h-11 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{isEn ? 'Add a route' : 'ضيف خط'}</button>} />}
    </div>
  )
}

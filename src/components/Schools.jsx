import { englishUiText } from '../utils/englishUiText.js'
import {usePublishedConfig} from '../utils/publishedConfig'
import {normalizeAppContent,mergeSchoolPortalOverrides} from '../utils/appContent'
import { SCHOOL_FLOWS } from '../data/schoolFlows'
import { telHref } from '../utils/telHref'
import { latinDigitsDeep } from '../utils/digits.js'
import { mergeSchoolTextOverrides, mergeSchoolDocumentOverrides, schoolDocumentKey } from '../utils/schoolContent'
import CatalogEvidence from './ui/CatalogEvidence'
import { SectionSwitch } from './ui/StateViews'
import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter } from 'firebase/firestore'
import { ExternalLink, MapPin, Phone, GraduationCap, CheckSquare, Square, HelpCircle, Search, Image, Wallet, CalendarDays, AlertTriangle, Layers, ChevronDown } from 'lucide-react'
import { db } from '../firebase'
import { SCHOOLS, SCHOOLS_META, SCHOOL_PORTALS, EDUCATION_GUIDE, loadEgyptSchoolsInfo } from '../data/schools'
import { feeView, schoolStages, UNCONFIRMED_LABEL } from '../utils/schoolFees'
import { catalogSearchKey, hasCatalogCoordinates, mergeSchoolDirectory, schoolRegion, schoolSearchKey, schoolFieldEvidence } from '../utils/catalogBrowse'
import { getCurrentCoords } from '../utils/location'
import { haversineKm } from '../utils/placesSchema'
import { cachedSchoolPayload, readSchoolSource, schoolBulkPayload, mergeManagedSchoolPage, SCHOOL_MANAGED_LIMIT } from '../utils/schoolSourceRead'
import { arDate } from '../utils/dateFormat.js'
import { trEn, schoolDisplayNameEn } from '../utils/i18nContent'
import PlaceLocationQuality from './PlaceLocationQuality'
import { fixHamza } from '../utils/arabicHamza'
import { schoolPortalLabel } from '../utils/officialGovernmentHost'
import SourcesLink from './SourcesLink'

const SCHOOLS_CACHE_KEY = 'rfq_schools_sync_cache_v1'
const PAGE_SIZE = 25


// The same school type appears under two spellings in the merged data; show one option for each.
const TYPE_ALIAS = { 'مدارس التكنولوجيا التطبيقية': 'التكنولوجيا التطبيقية', 'إنترناشونال (أمريكي/بريطاني)': 'إنترناشونال', 'مدارس خاصة لغات': 'لغات / خاص' }
const typeKey = t => TYPE_ALIAS[t] || t

// Merged sources name some schools "Arabic - English". Show one language: the Arabic part when the tail is Latin only.
const schoolDisplayName = name => {
  const text = String(name || '')
  const cut = text.lastIndexOf(' - ')
  if (cut > 0) {
    const head = text.slice(0, cut).trim(), tail = text.slice(cut + 3).trim()
    if (/[\u0600-\u06FF]/.test(head) && tail && !/[\u0600-\u06FF]/.test(tail)) return head
  }
  return text
}
const kmLabel = (km, en) => km < 1 ? (en ? 'Under 1' : 'أقل من 1') : String(Math.round(km * 10) / 10)

// The same area appears under two naming conventions across the merged sources; merge the options without rewriting school data.
const AREA_ALIAS = { 'التجمع الخامس': 'القاهرة · التجمع الخامس', 'القاهرة الجديدة / التجمع الخامس': 'القاهرة · التجمع الخامس', 'القاهرة الجديدة / التجمع الثالث': 'القاهرة · التجمع التالت', 'التجمع الأول / البنفسج': 'القاهرة · التجمع الأول', 'المعادي': 'القاهرة · المعادي', 'المعادي / دجلة': 'القاهرة · المعادي', 'المعادي الجديدة / زهراء المعادي': 'القاهرة · زهراء المعادي', 'المريوطية / الهرم': 'الجيزة · المريوطية', 'الأندلس (القاهرة الجديدة)': 'القاهرة · القاهرة الجديدة', 'الياسمين (القاهرة الجديدة)': 'القاهرة · القاهرة الجديدة', 'القاهرة · وسط القاهرة': 'القاهرة · وسط البلد', 'الجيزة · حدائق أكتوبر': 'الجيزة · 6 أكتوبر' }
const areaKey = a => AREA_ALIAS[a] || a
// Arabic count agreement for مدرسة: 2 takes the dual, 3-10 the plural, otherwise the singular.
const schoolUnit = (n, en) => en ? (n === 1 ? 'school' : 'schools') : n === 2 ? 'مدرستين' : (n >= 3 && n <= 10) ? 'مدارس' : 'مدرسة'

// Bundled schools (schools.js + the lazy egyptschools.info chunk) are the source of truth: no Firestore reads for the directory (free-tier limits).
// Set true only to re-enable the server catalog.
const SCHOOLS_REMOTE = false
export default function Schools({ onOpenService, lang='ar', initialQuery = '', onConsumeInitialQuery }) {
  const en = lang === 'en'
  const appContent=usePublishedConfig('appContent',normalizeAppContent)
  const [sub, setSub] = useState(() => String(initialQuery || '').trim() ? 'dir' : 'wizard')
  // The application guide is reference reading that sat under every Schools pane; it folds here.
  const [guideOpen, setGuideOpen] = useState(false)
  // Item 19 (Muse comparison, 10 Dec): the screen used to answer a question the reader had not asked yet - it
  // opened on the first flow, so steps and papers for a government first-time applicant were on screen before
  // anyone said which case they are in. The status is chosen first; the steps wait for it.
  const [flowId, setFlowId] = useState(null)
  const [filter, setFilter] = useState('الكل')
  const [region, setRegion] = useState('الكل')
  const [areaFilter, setAreaFilter] = useState('الكل')
  const [q, setQ] = useState(() => String(initialQuery || '').trim())
  const [stage, setStage] = useState('الكل')
  const [egyptRows, setEgyptRows] = useState([])
  const [egyptState, setEgyptState] = useState('idle')
  const [egyptRetry, setEgyptRetry] = useState(0)
  const dq = useDeferredValue(q)
  const [nearestSchool, setNearestSchool] = useState(null)
  const [locBusy, setLocBusy] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [cardBusy, setCardBusy] = useState(false)
  const [cardError, setCardError] = useState('')

  const previewSchool = async (school, index) => {
    if (cardBusy) return
    setCardBusy(true)
    setCardError('')
    try {
      const docs = [
        school.address && (en ? `Address: ${school.address}` : `العنوان: ${school.address}`),
        school.fees && (en ? `Indicative fees: ${school.fees} · check with the school` : `مصروفات استرشادية: ${school.fees} · راجع المدرسة`),
        school.phone && (en ? `Phone: ${school.phone}` : `التليفون: ${school.phone}`),
      ].filter(Boolean)
      const blob = await generateServiceSummaryCardPng({
        name: school.name,
        badge: en ? 'School directory · Rafeeq' : 'دليل المدارس · رفيق',
        subtitle: [school.type, school.area].filter(Boolean).join(' · '),
        detailsTitle: en ? 'Available school data' : 'بيانات المدرسة المتاحة',
        docs,
      })
      if (!blob) throw new Error('School card image could not be generated')
      await shareOrDownloadPngBlob(blob, `rafeeq-school-${school.id || index}.png`, school.name, { preview: true })
    } catch {
      setCardError(lang === 'en' ? 'Could not generate the school card. Try again.' : 'بطاقة المدرسة ما اتجهزتش. جرّب تاني.')
    } finally {
      setCardBusy(false)
    }
  }
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [checkedDocs, setCheckedDocs] = useState({})
  const [syncedSchools, setSyncedSchools] = useState(() => {
    try { return cachedSchoolPayload(localStorage.getItem(SCHOOLS_CACHE_KEY)) }
    catch { return { items: [], syncedAt: '' } }
  })
  const [managedSchools, setManagedSchools] = useState([])
  const [managedState, setManagedState] = useState('idle')
  const [bulkState, setBulkState] = useState('loading')
  const [sourceRetry, setSourceRetry] = useState(0)
  const [managedMore, setManagedMore] = useState(false)
  const [managedAppendFailed, setManagedAppendFailed] = useState(false)
  const managedCursor = useRef(null), managedEpoch = useRef(0), managedLock = useRef(false)
  const loadManaged = useCallback(async (append = false) => {
    if (!SCHOOLS_REMOTE) { setManagedState('ready'); return }
    if (managedLock.current || (append && !managedCursor.current)) return
    managedLock.current = true
    const request = ++managedEpoch.current
    const after = append ? managedCursor.current : null
    setManagedState('loading')
    setManagedAppendFailed(false)
    const result = await readSchoolSource(async () => {
      const snapshot = await getDocsFromServer(query(collection(db, 'schoolsCatalog'), orderBy('name'), orderBy(documentId()), ...(after ? [startAfter(after)] : []), limit(SCHOOL_MANAGED_LIMIT + 1)))
      const page = snapshot.docs.slice(0, SCHOOL_MANAGED_LIMIT)
      return { rows: page.map(item => ({ ...item.data(), id: item.id })), cursor: page.at(-1) || null, more: snapshot.docs.length > SCHOOL_MANAGED_LIMIT }
    })
    if (request !== managedEpoch.current) return
    managedLock.current = false
    setManagedState(result.state)
    if (result.state === 'ready') {
      managedCursor.current = result.value.cursor
      setManagedMore(result.value.more)
      setManagedSchools(old => mergeManagedSchoolPage(append ? old : [], result.value.rows))
    } else setManagedAppendFailed(append)
  }, [])
  // Global search hands over a picked school: open the directory pre-filtered, then clear the handoff.
  useEffect(() => {
    const incoming = String(initialQuery || '').trim()
    if (!incoming) return
    setQ(incoming)
    setSub('dir')
    setVisibleCount(PAGE_SIZE)
    onConsumeInitialQuery?.()
  }, [initialQuery])

  useEffect(() => {
    if (sub === 'dir') loadManaged()
    return () => { managedEpoch.current++; managedLock.current = false }
  }, [sub, sourceRetry, loadManaged])

  useEffect(() => {
    if (sub !== 'dir' || egyptState === 'ready') return
    let active = true
    setEgyptState('loading')
    loadEgyptSchoolsInfo().then(rows => { if (active) { setEgyptRows(Array.isArray(rows) ? rows : []); setEgyptState('ready') } }).catch(() => { if (active) setEgyptState('failed') })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub, egyptRetry])

  useEffect(() => {
    if (!SCHOOLS_REMOTE) { setBulkState('ready'); return }
    let active = true
    setBulkState('loading')
    readSchoolSource(async () => schoolBulkPayload(await getDocFromServer(doc(db, 'schoolsCatalog', 'egyptschools_info'))))
      .then(result => {
        if (!active) return
        setBulkState(result.state)
        if (result.state !== 'ready') return
        setSyncedSchools(result.value)
        try { localStorage.setItem(SCHOOLS_CACHE_KEY, JSON.stringify(result.value)) } catch { /* in-memory result remains usable */ }
      })
    return () => { active = false }
  }, [sourceRetry])

  const allSchools = useMemo(() => mergeSchoolDirectory(SCHOOLS, egyptRows, syncedSchools?.items, managedSchools).map(row => latinDigitsDeep(row)), [egyptRows, syncedSchools, managedSchools])

  const types = useMemo(() => {
    // Options come only from schools that match the other active filters, so no option leads to an empty list.
    const set = new Set()
    allSchools.forEach(s => {
      if (!s.type) return
      if (region !== 'الكل' && schoolRegion(s) !== region) return
      if (areaFilter !== 'الكل' && areaKey(s.area) !== areaFilter) return
      if (stage !== 'الكل' && !schoolStages(s).includes(stage)) return
      set.add(typeKey(s.type))
    })
    if (filter !== 'الكل') set.add(filter)
    return ['الكل', ...[...set].sort((a, b) => a.localeCompare(b, 'ar'))]
  }, [allSchools, region, areaFilter, stage, filter])

  const regions = ['الكل', trEn('القاهرة', lang), trEn('الجيزة و6 أكتوبر', lang), trEn('الإسكندرية', lang), trEn('الدلتا والقناة', lang), trEn('الصعيد', lang), trEn('سيناء والبحر الأحمر', lang), trEn('مطروح والوادي الجديد', lang), trEn('أخرى', lang)]

  const areas = useMemo(() => {
    const set = new Set()
    allSchools.forEach(s => { if (s.area && (region === 'الكل' || schoolRegion(s) === region)) set.add(areaKey(s.area)) })
    return ['الكل', ...[...set].sort((a, b) => a.localeCompare(b, 'ar'))]
  }, [allSchools, region])

  const flows=useMemo(()=>mergeSchoolDocumentOverrides(mergeSchoolTextOverrides(SCHOOL_FLOWS,appContent.items,'schoolFlow'),appContent.items),[appContent])
  const educationGuide=useMemo(()=>mergeSchoolTextOverrides(EDUCATION_GUIDE,appContent.items,'schoolGuide'),[appContent])
  const curFlow = flowId ? (flows.find(f => f.id === flowId) || null) : null
  const toggleDoc = key => setCheckedDocs(p => ({ ...p, [key]: !p[key] }))

  // Search key and region are computed once per data change, not on every keystroke.
  const indexed = useMemo(() => allSchools.map(s => ({ s, key: schoolSearchKey(s), region: schoolRegion(s) })), [allSchools])
  const stages = useMemo(() => {
    const set = new Set()
    allSchools.forEach(s => schoolStages(s).forEach(x => set.add(x)))
    const order = [trEn('الحضانة', lang), trEn('التمهيدي', lang), trEn('الابتدائي', lang), trEn('الإعدادي', lang), trEn('الثانوي', lang)]
    return ['الكل', ...order.filter(x => set.has(x)), ...[...set].filter(x => !order.includes(x))]
  }, [allSchools])
  const list = useMemo(() => {
    const nq = catalogSearchKey(dq)
    return indexed.filter(({ s, key, region: r }) =>
      (filter === 'الكل' || typeKey(s.type) === filter) &&
      (region === 'الكل' || r === region) &&
      (areaFilter === 'الكل' || areaKey(s.area) === areaFilter) &&
      (stage === 'الكل' || schoolStages(s).includes(stage)) &&
      (!nq || key.includes(nq))
    ).map(x => x.s)
  }, [indexed, filter, region, areaFilter, stage, dq])

  const shown = list.slice(0, visibleCount)

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><SourcesLink lang={lang} className="text-xs" /></div>
      {/* The section bar keeps its tiles but loses the box border: the line under it read as a divider. */}
      {/* Ahmed: the line under the section bar has no purpose. Drop the bar's own box border and background. */}
      <div className="rf-tabs-bare">
        <style>{'.rf-tabs-bare>[role="group"]{border:0;background:transparent}'}</style>
        <SectionSwitch label={trEn('أقسام المدارس', lang)} value={sub} onChange={setSub}
          options={ [['wizard',trEn('خطوات التقديم', lang)],['portals',trEn('بوابات التقديم', lang)],['dir',egyptState === 'ready' ? `دليل المدارس (${list.length})` : 'دليل المدارس']] } />
      </div>

      {/* Main, 10 Dec (item 24): a nursery in Giza and 6 October took three filters to reach inside the directory.
          One entry on the first screen opens it already filtered. */}
      <div className="flex flex-wrap gap-2">
        <button type="button" data-testid="schools-nursery-entry" onClick={()=>{setSub('dir');setStage(trEn('الحضانة', lang));setRegion(trEn('الجيزة و6 أكتوبر', lang))}} className="rf-tap inline-flex min-h-11 items-center rounded-full border border-brand px-3 text-xs font-bold text-brand dark:border-mint dark:text-mint">{trEn('حضانة في الجيزة وأكتوبر', lang)}</button>
      </div>

      {sub === 'wizard' && (
        <div className="rf-pane-in space-y-3">
          <div className="rounded-3xl bg-white p-4 dark:bg-night-2 space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold"><HelpCircle size={16} className="text-emerald" />{trEn('اختار حالتك:', lang)}</h3>
            <div className="flex flex-wrap gap-1.5">
              {flows.map(f => (
                <button key={f.id} onClick={() => setFlowId(f.id)} className={'rounded-2xl border px-3 py-1.5 text-xs font-bold ' + (flowId === f.id ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-700 dark:border-night-line dark:bg-night-2 dark:text-slate-200')}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {!curFlow && <p data-testid="schools-pick-status" className="rounded-3xl border border-line bg-white p-5 text-xs leading-6 text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300">{trEn('اختار حالتك من فوق الأول، وبعدها تظهر الخطوات والأوراق.', lang)}</p>}
          {curFlow && <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-night-2 space-y-3">
            {/* 9 Dec, Ahmed: the flow name is a sentence («أول مرة — مدرسة حكومية / تجريبية لغات»), and it was
                laid out as a 40×40 icon badge, so the text spilled out of its box and painted over the age box
                below it and over the «خطوات التقديم» line. It is a heading: it takes its own height. */}
            <h4 dir="auto" className="text-[15px] font-extrabold leading-6 text-nile dark:text-white">{curFlow.label}</h4>
            {curFlow.contentSource&&<SchoolTextEvidence row={curFlow} lang={lang}/>}
            <p className="rounded-xl bg-emerald/10 p-2.5 text-xs leading-6">{curFlow.age}</p>
            <div>
              <h5 className="mb-1 text-xs font-bold">{trEn('الخطوات:', lang)}</h5>
              <ol className="list-decimal space-y-1 pr-4 text-xs leading-6 text-slate-600 dark:text-slate-300">
                {curFlow.steps.map((st, i) => <li key={i}>{st}</li>)}
              </ol>
            </div>

            <div>
              <h5 className="mb-1.5 text-xs font-bold">{trEn('أوراق التجهيز والتنبيهات (علّم على الأوراق فقط):', lang)}</h5>
              <div className="space-y-1.5">
                {curFlow.docs.map((d, idx) => {
                  const key = schoolDocumentKey(curFlow.id,idx,d), done = !!checkedDocs[key]
                  return (
                    <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-700/50">
                      {d.classification==='guidance'?<p className="font-semibold">{trEn('شرط أو تنبيه، مش ورقة', lang)}: {d.label}</p>:<button onClick={() => toggleDoc(key)} className="flex items-center gap-2 text-right">
                        {done ? <CheckSquare size={15} className="shrink-0 text-brand" /> : <Square size={15} className="shrink-0 text-slate-400" />}
                        <span className={done ? 'line-through text-slate-400' : 'font-semibold'}>{d.label}</span>
                      </button>}
                      {d.contentSource&&<p className="w-full text-xs leading-6">{trEn('تعديل هذا البند فقط، مش تأكيد اكتمال الملف أو فتح التقديم.', lang)} <bdi>{d.contentSource.date}</bdi></p>}
                      {!done && d.classification!=='guidance' && d.serviceId && onOpenService && (
                        <button onClick={() => onOpenService(d.serviceId)} className="rounded-lg bg-emerald/15 px-2.5 py-1 text-xs font-bold text-brand-ink underline dark:text-mint">
                          {trEn('أستخرجها منين؟', lang)}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>}
        </div>
      )}

      {sub === 'portals' && (
        <div className="rf-pane-in rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
          <div className="space-y-2">
            {mergeSchoolPortalOverrides(SCHOOL_PORTALS, appContent.items).map((p, i) => (
              <a key={i} href={p.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-700/60">
                <span>{fixHamza(p.name)}</span>
                <ExternalLink size={15} className="shrink-0 text-emerald" />
              </a>
            ))}
          </div>
        </div>
      )}

      {sub === 'dir' && (
        <div className="rf-pane-in w-full min-w-0 space-y-3">
          <div data-testid="school-source-status" role="status" className={'space-y-2 rounded-2xl border p-3 text-xs leading-6 ' + (bulkState === 'ready' && managedState === 'ready' && egyptState !== 'failed' ? 'border-slate-200 bg-slate-50 text-slate-700 dark:border-night-line dark:bg-night-2 dark:text-slate-200' : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100')}>
            {egyptState === 'loading' && <p>{trEn('جاري تحميل مدارس egyptschools.info من التطبيق.', lang)}</p>}
            {egyptState === 'failed' && <p>{trEn('مدارس egyptschools.info ما اتحمّلتش.', lang)} <button type="button" onClick={() => setEgyptRetry(v => v + 1)} className="min-h-11 font-bold underline">{trEn('جرّب تاني', lang)}</button></p>}
            {(bulkState === 'loading' || managedState === 'loading') && <p>{trEn('جاري مراجعة اتصال دليل المدارس. البيانات الظاهرة قد تكون محفوظة من قبل.', lang)}</p>}
            {(bulkState === 'failed' || managedState === 'failed') && <p>{trEn('تحديث دليل المدارس ما اكتملش. المعروض من الدليل الأساسي وآخر بيانات اتحملت، وممكن ما يشملش أحدث التعديلات. ده مش تأكيد إن مفيش مدارس أو تعديلات.', lang)}</p>}
            {bulkState === 'ready' && managedState === 'ready' && <p>{trEn('اتحمّلت بيانات الدليل المتاحة. ده مش تحقق رسمي جديد من كل مدرسة أو مصروفاتها.', lang)}</p>}
            {(managedSchools.length > 0 || managedMore) && <p>{trEn('البحث والترتيب هنا في البيانات المحمّلة بس', lang)}{englishUiText(". الإضافات الإدارية:", lang)}{" "}{managedSchools.length}{" "}{englishUiText("سجل محمّل بالاسم.", lang)}{" "}{managedMore ? trEn('فيه سجلات تانية، حمّل الدفعة التالية عشان تدخل في البحث.', lang) : managedState === 'ready' ? trEn('وصلنا لنهاية القراءة دي، والتحديث يبدأ من الأول.', lang) : ''}</p>}
            {managedAppendFailed && <p>{trEn('الدفعة التالية ما اتحمّلتش. السجلات السابقة ومكان الاستكمال محفوظين، جرّب نفس الدفعة تاني.', lang)}</p>}
            {managedMore && <button type="button" disabled={managedState === 'loading'} onClick={() => loadManaged(true)} className="min-h-11 rounded-xl bg-brand px-3 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{managedState === 'loading' ? trEn('جاري تحميل الإضافات…', lang) : managedAppendFailed ? trEn('إعادة محاولة الدفعة التالية', lang) : trEn('تحميل 100 مدرسة أخرى', lang)}</button>}
            {(bulkState === 'failed' || managedState === 'failed') && <button type="button" disabled={bulkState === 'loading' || managedState === 'loading'} onClick={() => setSourceRetry(value => value + 1)} className="min-h-11 rounded-xl bg-brand px-3 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{trEn('إعادة تحميل دليل المدارس', lang)}</button>}
          </div>
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mint-wash/50 p-3 text-xs dark:bg-night">
              <div>
                <p className="flex items-center gap-1 font-extrabold text-nile dark:text-white"><MapPin size={14} aria-hidden="true" />{trEn('ترتيب تقريبي للمدارس حسب موقعك (GPS)', lang)}</p>
                {nearestSchool ? (
                  <>
                  <p className="mt-0.5 text-xs font-bold text-brand">{schoolDisplayName(nearestSchool.school.name)}{nearestSchool.school.coordinatesVerified === true ? ` (${kmLabel(nearestSchool.km, en)} ${en?'km':'كم'})` : ` (${en?'about':'تقريباً'} ${kmLabel(nearestSchool.km, en)} ${en?'km':'كم'}، ${en?'by':'حسب إ'}حداثيات من دليل قديم . مش ترتيب دقيق — راجع عنوان المدرسة قبل ما تروح)`}</p>
                  {(nearestSchool.school.address || nearestSchool.school.area) && <p className="text-xs text-slate-600 dark:text-slate-300">{nearestSchool.school.address || nearestSchool.school.area}</p>}
                  {/* No map affordance without a sourced, dated pin: an unverified school shows its address and nothing that looks like directions. */}
                  {nearestSchool.school.coordinatesVerified === true && <a href={`https://www.google.com/maps/dir/?api=1&destination=${nearestSchool.school.lat},${nearestSchool.school.lng}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white"><MapPin size={14} aria-hidden="true" />{trEn('افتح في الخرائط', lang)}</a>}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">{trEn('الترتيب بالمسافة التقريبية. إحداثيات كتير من المدارس من دليل قديم — اتأكد من العنوان قبل ما تروح.', lang, 'Ranking is by approximate distance. Many school coordinates come from an old directory — confirm the address before you go.')}</p>
                )}
              </div>
              <button type="button" disabled={locBusy} onClick={async () => {
                setLocBusy(true)
                setLocationError('')
                setNearestSchool(null)
                try {
                  const c = await getCurrentCoords()
                  if (!c.ok || !hasCatalogCoordinates(c)) {
                    setLocationError(c.error || trEn('مش قادرين نحدد موقعك دلوقتي.', lang))
                    return
                  }
                  let best = null, min = Infinity
                  allSchools.filter(s => hasCatalogCoordinates(s) && !s.coordinateConflict).forEach(sc => {
                    const d = haversineKm(c.lat, c.lng, sc.lat, sc.lng)
                    if (d !== null && d < min) { min = d; best = sc }
                  })
                  if (best) setNearestSchool({ school: best, km: Number(min.toFixed(1)) })
                  else setLocationError(trEn('الدليل مفيهوش مدارس بإحداثيات متاحة.', lang))
                } catch {
                  setLocationError(trEn('مش قادرين نحدد موقعك دلوقتي.', lang))
                } finally {
                  setLocBusy(false)
                }
              }} className="rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white">
                {locBusy ? trEn('جاري التحديد...', lang) : trEn('أقرب مدرسة لي الآن', lang)}
              </button>
            </div>
            {locationError && <p role="status" className="text-xs text-amber-800 dark:text-amber-300">{locationError}</p>}
            <div className="rf-field flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-600 dark:bg-slate-700">
              <Search size={15} className="text-slate-400" />
              <input type="search" aria-label={trEn('ابحث في دليل المدارس', lang)} value={q} onChange={e => { setQ(e.target.value); setVisibleCount(PAGE_SIZE) }} placeholder={trEn('ابحث باسم المدرسة أو المنطقة أو العنوان...', lang)} className="w-full bg-transparent text-sm outline-none" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {regions.map(r => (<button key={r} type="button" aria-pressed={region === r} onClick={() => { setRegion(r); setAreaFilter('الكل'); setVisibleCount(PAGE_SIZE) }} className={'rounded-full px-2.5 py-1 text-xs font-bold ' + (region === r ? 'bg-nile text-white dark:bg-brand' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{r}</button>))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select aria-label={trEn('المرحلة', lang)} value={stage} onChange={e => { setStage(e.target.value); setVisibleCount(PAGE_SIZE) }} className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-600 dark:bg-slate-700">
                {stages.map(t => <option key={t} value={t}>{t === 'الكل' ? trEn('كل المراحل', lang) : t}</option>)}
              </select>
              {region === 'الكل' ? (
                <p className="flex min-h-11 items-center rounded-xl border border-dashed border-slate-300 px-3 text-xs font-bold text-slate-500 dark:border-slate-600 dark:text-slate-400">{trEn('اختار المحافظة من فوق عشان تظهرلك مناطقها', lang)}</p>
              ) : (
                <div role="group" aria-label={trEn('المنطقة', lang)} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:col-span-1">
                  {areas.map(a => (<button key={a} type="button" aria-pressed={areaFilter === a} onClick={() => { setAreaFilter(a); setVisibleCount(PAGE_SIZE) }} className={'shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ' + (areaFilter === a ? 'bg-brand text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200')}>{a === 'الكل' ? `كل المناطق (${areas.length - 1})` : a}</button>))}
                </div>
              )}
              <select aria-label={trEn('نوع المدرسة', lang)} value={filter} onChange={e => { setFilter(e.target.value); setVisibleCount(PAGE_SIZE) }} className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-600 dark:bg-slate-700">
                {types.map(t => <option key={t} value={t}>{t === 'الكل' ? trEn('كل أنواع المدارس', lang) : t}</option>)}
              </select>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{en?'Showing':'عرض'} {shown.length} {en?'of':'من أصل'} {list.length} {schoolUnit(list.length)}</p>
          </div>

          {!shown.length && <p role="status" className="text-center text-xs text-slate-500">{trEn('مفيش مدارس مطابقة للبحث ده. جرّب جزء من اسم المدرسة أو اسم المحافظة بدل الاسم الكامل.', lang)}</p>}
          {cardError&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{cardError}</p>}
          {shown.map((s, i) => (
            <div key={s.id || i} className="rounded-3xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
              <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 dir="auto" className="break-words text-base font-bold leading-snug text-nile dark:text-white">{en?schoolDisplayNameEn(s,lang):schoolDisplayName(s.name)}</h4>
                  {s.type && <span className="mt-0.5 inline-block text-xs font-semibold text-brand">{s.type}</span>}
                  <div className="mt-1"><PlaceLocationQuality place={s} areaLabel={s.area} lang={lang} showHint={false} testId="school-row-quality"/></div>
                </div>
                <span className="shrink-0 rounded-xl bg-emerald/15 px-2.5 py-1 text-xs font-bold text-brand-ink dark:text-mint">{s.area}</span>
              </div>
              {s.schoolEdit?.verification!=='unconfirmed'&&!Object.keys(schoolFieldEvidence(s)).length && <CatalogEvidence record={s} lang={lang}/>}
              {s.schoolEdit?.verification==='unconfirmed'&&<p data-testid="school-manual-entry" className="text-xs leading-5 text-amber-700 dark:text-amber-300">{trEn('اتعدّلت يدويًا ولسه ما اتأكدتش ·', lang)} <bdi dir="auto" className="whitespace-nowrap">{arDate(s.schoolEdit.sourceDate)}</bdi></p>}
              {s.address && <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{fixHamza(s.address)}</p>}
              {(schoolStages(s).length > 0 || s.gender) && <p className="mb-2 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300"><Layers size={13} className="mt-0.5 shrink-0" aria-hidden="true" /><span>{[schoolStages(s).join(en?', ':'، '), s.gender].filter(Boolean).join(' · ')}</span></p>}
              {!s.sourceUrl && !s.source && !Object.keys(schoolFieldEvidence(s)).length && (s.address||s.phone||hasCatalogCoordinates(s)) && <p className="mb-2 text-xs text-amber-700 dark:text-amber-300" data-testid="school-contact-unsourced">{trEn('بعض بيانات الدليل قديمة. أي مراجعة مسجلة تخص حقولها فقط، ومش تأكيد للإحداثيات أو المصروفات — راجع الجهة قبل ما تروح.', lang, 'Some directory data is old. Any recorded review covers its own fields only, and is not a confirmation of coordinates or costs — check with the office before you go.')}</p>}
              {!!Object.keys(schoolFieldEvidence(s)).length && <div className="mb-2 space-y-1 text-xs leading-5 text-brand dark:text-mint" data-testid="school-field-evidence">
                {Object.entries(schoolFieldEvidence(s)).filter(([field]) => ['address', 'phone', 'name', 'area'].includes(field)).map(([field, evidence]) => <p key={field}>{({address:trEn('العنوان', lang),phone:trEn('التليفون', lang),name:trEn('الاسم', lang),area:trEn('المنطقة', lang)})[field]}{englishUiText(": مراجعة من", lang)}{" "}<a href={evidence.url} target="_blank" rel="noreferrer" className="underline">{trEn('مصدر الجهة', lang)}</a> · <bdi>{arDate(evidence.checkedAt)}</bdi></p>)}
                <p className="text-amber-700 dark:text-amber-300">{trEn('المراجعة للحقول المذكورة فقط. باقي البيانات، ومنها الإحداثيات والمصروفات، لسه محتاجة تأكيد.', lang)}</p>
              </div>}
              {s.source && <SourceLine s={s} lang={lang} />}
              {(() => { const f = feeView(s); return f ? <FeeBlock f={f} lang={lang} /> : null })()}
              {!s.feeInfo && s.fees && <div className="mb-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><p className="font-bold">{trEn('المصروفات:', lang)} {s.fees}</p><p className="text-xs opacity-80">{trEn('مصروفات تقريبية استرشادية — قد تختلف حسب المرحلة والصف، راجع المدرسة', lang)}</p></div>}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3 dark:border-night-line">
                {hasCatalogCoordinates(s) && s.coordinatesVerified === true && <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white"><MapPin size={14} />{trEn('الموقع', lang)}</a>}
                {telHref(s.phone) && <a href={telHref(s.phone)} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700" dir="ltr"><Phone size={14} />{s.phone}{!s.sourceUrl && !s.source && !schoolFieldEvidence(s).phone && <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">{trEn('(راجع الرقم)', lang, '(check the number)')}</span>}</a>}
                {/^https?:\/\//i.test(s.url || s.sourceUrl || '') && <a href={s.url || s.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700"><ExternalLink size={14} />{trEn('المصدر / الموقع', lang)}</a>}
                <button onClick={() => { const t = s.type || ""; setFlowId(/نيل|يابان|stem/i.test(t) ? "nile_ejs_stem" : /حكوم|تجريب/i.test(t) ? "gov_first" : "priv_first"); setSub("wizard"); }} className="inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-2 text-xs font-bold text-brand-ink dark:text-mint">{trEn('شروط التقديم والأوراق', lang)}</button>
                <button type="button" disabled={cardBusy} onClick={() => previewSchool(s, i)} className="inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-2 text-xs font-bold text-brand-ink dark:text-mint"><Image size={15} aria-hidden="true"/>{lang==='en'?'Preview school card':trEn('معاينة بطاقة المدرسة', lang)}</button>
              </div>
            </div>
          ))}

          {shown.length < list.length && (
            <button onClick={() => setVisibleCount(c => c + PAGE_SIZE)} className="w-full rounded-2xl bg-white py-3 text-xs font-bold text-brand shadow-sm dark:bg-night-2">
              {trEn('عرض المزيد', lang)} ({list.length - shown.length} {en?'schools left':'مدرسة متبقية'})
            </button>
          )}
        </div>
      )}

      <p className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('المواعيد بتتغير كل سنة. راجع بوابة التقديم قبل ما تبدأ.', lang)}</p>
      <details className="text-xs text-slate-500 dark:text-slate-400"><summary className="cursor-pointer">{trEn('عن مصادر دليل المدارس', lang)}</summary>      <p className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
        {SCHOOLS_META.note}<br />
        {trEn('المصدر:', lang)} <a href="https://egyptschools.info/" target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('دليل المدارس المصرية (EgyptSchools.info)', lang)}</a> {trEn('وبوابات وزارة التربية والتعليم', lang)}
        {typeof syncedSchools?.syncedAt === 'string' && syncedSchools.syncedAt ? ` ${en?'· last synced:':'· آخر مزامنة:'} ${arDate(syncedSchools.syncedAt.slice(0, 10))}` : ` · تاريخ قديم في الدليل (${arDate(SCHOOLS_META.legacyVerifiedAt)}) وده مش تحقق من الصفحات الرسمية، راجع بوابة الجهة قبل التقديم`}
      </p>
</details>

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <button type="button" aria-expanded={guideOpen} aria-controls="schools-education-guide" onClick={()=>setGuideOpen(v=>!v)} className="flex min-h-11 w-full items-center justify-between gap-2 text-start">
          <span className="font-bold text-sm text-nile dark:text-white">{trEn('دليل التقديم والتربية والتعليم', lang)}</span>
          <ChevronDown size={16} aria-hidden="true" className={'shrink-0 text-slate-400 transition-transform '+(guideOpen?'rotate-180':'')}/>
        </button>
        {guideOpen && <div id="schools-education-guide" className="space-y-2.5">
          {educationGuide.map(g => (
            <div key={g.id} className="rounded-2xl border border-line bg-paper p-3 text-xs space-y-1.5 dark:border-night-line dark:bg-night">
              <p className="font-extrabold text-brand">{g.title}</p>
              {g.contentSource&&<SchoolTextEvidence row={g} lang={lang}/>}
              <ul className="list-disc pr-4 space-y-1 text-slate-600 dark:text-slate-300">
                {g.points.map((pt, i) => <li key={i}>{pt}</li>)}
              </ul>
              {(() => { let host = ''; try { host = new URL(g.url).hostname } catch {} return <a href={g.url} target="_blank" rel="noreferrer" className="inline-block pt-1 text-xs font-bold text-brand hover:underline">{lang === 'en' ? 'Official portal' : schoolPortalLabel(host)}</a> })()}
            </div>
          ))}
        </div>}
      </div>
    </div>
  )
}

function SchoolTextEvidence({row, lang='ar'}){const en=lang==='en';return <p data-testid="school-text-source" className="text-xs leading-6 text-brand">{trEn('تعديل إداري بمصدر وتاريخ، مش تأكيد فتح التقديم أو اكتمال الشروط.', lang)} <bdi dir="ltr">{row.contentSource.date}</bdi>. {trEn('المراجعة تخص:', lang)} {row.contentSource.fields.map(key=>({age:(en?"Age conditions":"شروط السن"),steps:(en?"Steps":"الخطوات"),title:(en?"Address":"العنوان"),points:"النقاط"})[key]).join("، ")}{englishUiText(". باقي النصوص والأوراق مش مراجَعة تلقائيًا.", lang)}</p>}

function FeeBlock({ f, lang = 'ar' }) {
  const en = lang === 'en'
  const tone = f.unsure ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' : 'bg-mint-wash/60 text-nile dark:bg-night dark:text-slate-100'
  return (
    <div data-testid="school-fee" className={'mb-2 rounded-xl px-2.5 py-2 text-xs ' + tone}>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
        <Wallet size={14} className="shrink-0" aria-hidden="true" />
        {f.amountText ? <span>{trEn('المصروفات من', lang)} <bdi dir="rtl">{f.amountText}</bdi></span> : <span>{trEn('المصروفات', lang)}</span>}
        {f.unsure && <span data-testid="school-fee-unsure" className="inline-flex items-center gap-1 rounded-lg bg-amber-200/70 px-1.5 py-0.5 text-xs text-amber-950 dark:bg-amber-900/60 dark:text-amber-100"><AlertTriangle size={11} aria-hidden="true" />{UNCONFIRMED_LABEL}{f.date ? <> · <bdi dir="auto">{arDate(f.date)}</bdi></> : null}</span>}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs opacity-90">
        {f.year && <><CalendarDays size={12} className="shrink-0" aria-hidden="true" />
        <span>{trEn('العام الدراسي', lang)} <bdi dir="ltr">{f.year}</bdi></span></>}
        {f.stale && <span className="font-bold text-red-700 dark:text-red-300">{trEn('قديمة', lang)}</span>}
        {f.date && <span>{trEn('· آخر تحديث للصفحة', lang)} <bdi dir="auto">{arDate(f.date)}</bdi></span>}
      </p>
      <p className="mt-1 text-xs">
        {f.sourceUrl ? trEn('المصدر على صفحة المصادر.', lang) : trEn('الرقم ده من رصد رفيق، والمدرسة مش ناشرة مصدر على صفحتها', lang)} · {trEn('آخر مصروفات معروفة،', lang)} <b>{trEn('راجع المدرسة', lang)}</b> {en ? 'to confirm' : 'للتأكيد'}
      </p>
      {(f.byGrade.length > 0 || f.notes.length > 0) && (
        <details className="mt-1.5 text-xs">
          <summary className="min-h-8 cursor-pointer py-1 font-bold">{trEn('تفاصيل المصروفات', lang)}</summary>
          {f.byGrade.length > 0 && <ul className="list-disc space-y-0.5 pr-4">{f.byGrade.map((x, i) => <li key={i}><bdi>{x}</bdi></li>)}</ul>}
          {f.notes.length > 0 && <ul className="mt-1 list-disc space-y-0.5 pr-4 opacity-90">{f.notes.map((x, i) => <li key={i}>{x}</li>)}</ul>}
        </details>
      )}
    </div>
  )
}

const FIELD_AR = lang => ({ area: trEn('المنطقة', lang), address: trEn('العنوان', lang), phone: trEn('التليفون', lang), coordinates: trEn('الموقع على الخريطة', lang), languages: trEn('اللغات', lang), stages: trEn('المراحل', lang), fees: trEn('المصروفات', lang) })
function SourceLine({ s, lang = 'ar' }) {
  const en = lang === 'en'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s.sourceUpdatedAt || '') ? arDate(s.sourceUpdatedAt) : ''
  const open = (Array.isArray(s.unconfirmed) ? s.unconfirmed : []).filter(k => k !== 'fees' || !s.feeInfo).map(k => FIELD_AR(lang)[k]).filter(Boolean)
  return (
    <div data-testid="school-source" className="mb-2 space-y-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
      {!s.feeInfo && <p>{trEn('المصدر:', lang)} {/^https:\/\//.test(s.url || '') ? <a href={s.url} target="_blank" rel="noreferrer" className="font-bold underline">{s.source}</a> : s.source}{date && <> {trEn('· آخر تحديث', lang)} <bdi dir="ltr">{date}</bdi></>}</p>}
      {open.length > 0 && <p className="flex items-start gap-1 text-amber-800 dark:text-amber-300"><AlertTriangle size={12} className="mt-1 shrink-0" aria-hidden="true" /><span><b>{UNCONFIRMED_LABEL}:</b> {open.join(en?', ':'، ')}{date && <> · <bdi dir="ltr">{date}</bdi></>}</span></p>}
    </div>
  )
}


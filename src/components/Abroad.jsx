import LocalGold from './LocalGold'
import ShareCardButton from './ShareCardButton'
import { appPricesCardSpec } from '../utils/shareCardSpecs'
import RateReport from './RateReport'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { writeTicket } from '../utils/ticketWrite'
import { db, ensureAuth } from '../firebase'
import { APP_VERSION, APP_BUILD } from '../utils/updater'
import { orderedRates } from '../utils/fxLabels'
import { rateSourceNote } from '../utils/rateSourceNote'
import { embassyDetailsFor, embassyMapAllowed } from '../utils/embassyDetails'
import EmbassySelector from './EmbassySelector'
import { telHref } from '../utils/telHref'
import { useEffect, useState } from 'react'

// A source name alone says nothing about where the number came from; the domain is what a reader can check.
const sourceHost=url=>{try{return new URL(String(url)).hostname.replace(/^www\./,'')}catch{return ''}}
import { ExternalLink, MapPin, Phone, Globe, Coins, BookOpen } from 'lucide-react'
import { ABROAD_META, ABROAD_SERVICES, CONSULAR_SERVICES_GUIDE, CURRENCY_NAMES_AR, EMBASSIES } from '../data/abroad'
import VisaGuide from './VisaGuide'
import { EMBASSY_CHECKS, EMBASSY_CHECKED_AT } from '../data/embassyChecks'
import { useExchangeRates } from '../utils/useExchangeRates'
import { convertExchangeAmount } from '../utils/exchangeRates'
import { exchangeUpdatedLabel, exchangeRateLabel, exchangeRateValue } from '../utils/exchangeDisplay'
import { trEn } from '../utils/i18nContent'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent, embassyNoteFor, consularGuideFor, mergeAbroadServiceOverrides } from '../utils/appContent'
import { arDate } from '../utils/dateFormat.js'
import { formatPrayerTime } from '../utils/prayerCalendar'

// The provider sends its own date for the day the times belong to; the app prints dates dd/mm/yyyy everywhere.
const apiDateToDmy = value => {
  const dmy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(value || ''))
  if (dmy) return `${dmy[1]}/${dmy[2]}/${dmy[3]}`
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''))
  return ymd ? `${ymd[3]}/${ymd[2]}/${ymd[1]}` : ''
}

export default function Abroad({ initialSection = 'currency', initialCountry = '', onOpenSupport, lang = 'ar' }) {
  const en = lang === 'en'
  const appContent = usePublishedConfig('appContent', normalizeAppContent)
  const [sel, setSel] = useState(0)
  const [section, setSection] = useState(['visas','embassies','currency'].includes(initialSection)?initialSection:'currency')
  // The footer names the sources the visible section actually uses. AlAdhan only feeds the prayer times, and those
  // name it with its host on their own line, so the embassy footer does not claim it. The visa section reads neither
  // AlAdhan nor the expatriates platform: its own per-country sources are listed inside the guide.
  const footerDrops = section === 'visas' ? ['AlAdhan', 'منصة أبنائنا'] : section === 'embassies' ? ['AlAdhan'] : []
  const footerSource = ABROAD_META.source.split(' · ').filter(s => !footerDrops.some(d => s.startsWith(d))).join(' · ')
  useEffect(() => { setSection(['visas','embassies','currency'].includes(initialSection) ? initialSection : 'currency') }, [initialSection])
  const [prayer, setPrayer] = useState(null)
  const { snapshot: rates, loading: ratesLoading, refresh: refreshRates } = useExchangeRates()
  // The sentence under the prices describes whichever source the snapshot came from.
  const rateNote=rateSourceNote(rates)
  // The price carries an age and the screen has to say it. Under a day it reads normally, a day to two days
  // it is named by its day so it cannot pass for today, and past two days no number is shown at all.
  const fxAgeMs = rates?.fetchedAt && Number.isFinite(Date.parse(rates.fetchedAt)) ? Date.now() - Date.parse(rates.fetchedAt) : null
  const fxDayOld = fxAgeMs !== null && fxAgeMs > 24 * 3600000
  const fxExpired = fxAgeMs !== null && fxAgeMs > 48 * 3600000
  const [egpInput, setEgpInput] = useState(100)
  const [convCur, setConvCur] = useState('USD')
  const [egpToForeign, setEgpToForeign] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [prayerState, setPrayerState] = useState('idle')
  const [prayerMeta, setPrayerMeta] = useState(null)
  const [prayerTry, setPrayerTry] = useState(0)
  const [goldData, setGoldData] = useState(null)
  // Report goes to the same tickets collection the suggest form uses; buildReport() keeps the payload inside the create rule.
  const submitReport = async (payload) => {
    const u = await ensureAuth()
    // RateReport shows «تم» on the promise this returns, so it only resolves once the server has the
    // ticket: a queued local write proves nothing (ticketWrite.js).
    await writeTicket({ db, payload: { ...payload, uid: u.uid, status: 'open', lastBy: 'user', updatedAt: serverTimestamp(), ts: serverTimestamp() } })
  }
  const cur = EMBASSIES[sel]
  const detailsOverride = embassyDetailsFor(appContent?.items, cur.cityEn)
  const detail = detailsOverride?.patch || {}

  useEffect(() => {
    setPrayer(null); setPrayerMeta(null)
    if (section !== 'embassies') { setPrayerState('idle'); return }
    const controller = new AbortController()
    setPrayerState('loading')
    fetch(`${ABROAD_META.prayerApi}?city=${encodeURIComponent(cur.cityEn)}&country=${encodeURIComponent(cur.countryEn)}${cur.method ? '&method=' + cur.method : ''}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw Error('unavailable'); return r.json() })
      .then(j => {
        if (!j?.data?.timings) throw Error('unavailable')
        setPrayer(j.data.timings)
        setPrayerMeta({ date: apiDateToDmy(j.data.date?.gregorian?.date), methodId: j.data.meta?.method?.id ?? cur.method, methodName: j.data.meta?.method?.name || '' })
        setPrayerState('ready')
      })
      .catch(e => { if (e?.name !== 'AbortError') setPrayerState('failed') })
    return () => controller.abort()
  }, [sel, section, prayerTry])


  return (
    <div className="space-y-4">
      <header className="space-y-3 rounded-3xl bg-white p-4 dark:bg-night-2">
        <div role="tablist" aria-label={trEn('أقسام سفر وفلوس', lang)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const buttons=[...event.currentTarget.querySelectorAll('button')],index=buttons.indexOf(document.activeElement);const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowLeft'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();buttons[next].click()}} className="grid grid-cols-3 gap-2">
          {[['currency',trEn('العملات والدهب', lang),Coins],['visas',trEn('التأشيرات', lang),BookOpen],['embassies',trEn('السفارات', lang),Globe]].map(([id,label,Icon])=><button id={`travel-tab-${id}`} key={id} type="button" role="tab" aria-selected={section===id} tabIndex={section===id?0:-1} aria-controls={`travel-panel-${id}`} onClick={()=>setSection(id)} className={'flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 text-xs font-bold '+(section===id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}><Icon size={18}/>{label}</button>)}
        </div>
      </header>
      <div id="travel-panel-visas" role="tabpanel" aria-labelledby="travel-tab-visas" hidden={section!=='visas'}><VisaGuide initialCountry={initialCountry} lang={lang} /></div>
      <div id="travel-panel-currency" role="tabpanel" aria-labelledby="travel-tab-currency" hidden={section!=='currency'} className="space-y-4">
      {!rates && <div role="status" className="rounded-3xl bg-white p-4 text-xs leading-6 dark:bg-night-2"><p>{ratesLoading ? trEn('جارٍ التحقق من مصدر أسعار العملات…', lang) : trEn('سعر الصرف مش متاح دلوقتي. آخر سعر محفوظ أقدم من 48 ساعة، ومش هنعرض رقم قديم على إنه حالي.', lang)}</p><button type="button" onClick={refreshRates} disabled={ratesLoading} className="mt-2 rounded-xl border border-softgray px-3 py-1 font-bold text-brand disabled:opacity-50">{trEn('إعادة المحاولة', lang)}</button></div>}
      {rates && !fxExpired && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-nile dark:text-white"><Coins size={16} className="text-brass" />{trEn('أسعار الصرف مقابل الجنيه المصري', lang)}</h3>
            <button type="button" onClick={refreshRates} disabled={ratesLoading} className="inline-flex min-h-11 items-center rounded-lg border border-softgray px-3 text-xs font-bold text-brand disabled:opacity-50">{ratesLoading ? trEn('جارٍ التحقق…', lang) : trEn('تحديث', lang)}</button>
          </div>
                    {rateNote&&<p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn(rateNote.template, lang).replace('{delay}', String(rateNote.delayMinutes)).replace('{time}', exchangeUpdatedLabel(rates.updatedAt || rates.fetchedAt))}</p>}
          <p className="text-xs leading-5 text-slate-500">{trEn('آخر تغيير في السعر:', lang)} {exchangeUpdatedLabel(rates.effectiveAt?.[convCur] || rates.updatedAt)}<br />{trEn('آخر فحص:', lang)} {exchangeUpdatedLabel(rates.fetchedAt)} · المصدر: <a href={rates.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-brand underline">{trEn('جنيه', lang)}{sourceHost(rates.sourceUrl)?<> · <bdi dir="ltr">{sourceHost(rates.sourceUrl)}</bdi></>:null}</a> {trEn('· مراجعة كل ساعة', lang)}</p>
          {fxDayOld && !fxExpired && <p role="status" className="rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{trEn('آخر تحديث لهذه الأسعار يوم ', lang)}{arDate(rates.fetchedAt)}{trEn(' — مش النهاردة. اتأكد من البنك قبل ما تعتمد على الرقم.', lang)}</p>}
          {!fxDayOld && rates.fetchedAt && fxAgeMs > 2 * 3600000 && <p role="status" className="rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{trEn('الأسعار ممكن تكون قديمة، بنحاول نحدّث. المعروض آخر سعر محفوظ.', lang)}</p>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
            {orderedRates(rates.rates).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-paper px-3 py-2 dark:bg-night">
                <span className="block text-xs text-slate-600 dark:text-slate-400">{trEn(CURRENCY_NAMES_AR[k] || k, lang)}</span>
                <span className="font-extrabold text-brand" dir="ltr">1 {k} ≈ {exchangeRateLabel(v)} EGP</span>
              </div>
            ))}
          </div>
          <details className="text-xs text-slate-600 dark:text-slate-300">
            <summary className="cursor-pointer">{trEn('مقارنة أسعار البنوك', lang)} · {trEn(CURRENCY_NAMES_AR[convCur] || convCur, lang)}</summary>
            <p className="py-1">{trEn('شراء: البنك يشتري منك. بيع: تشتري من البنك. اتأكد منه قبل الصرف.', lang)}</p>
            {(rates.bankRates?.[convCur] || []).map(bank => <p key={bank.bank} className="py-1">{{misr:trEn('بنك مصر', lang),nbe:trEn('البنك الأهلي المصري', lang),cib:'CIB'}[bank.bank] || bank.bank} · شراء {exchangeRateLabel(bank.buy)} · بيع {exchangeRateLabel(bank.sell)}<span className="block text-xs text-slate-500">{exchangeUpdatedLabel(bank.updatedAt)}</span></p>)}
            {!(rates.bankRates?.[convCur] || []).length && <p className="py-1">{trEn('مفيش أسعار بنوك للعملة دي عندنا.', lang)}</p>}
            <a href="https://geneh.app/en/rates" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">{trEn('كل البنوك على جنيه', lang)} · <bdi dir="ltr">geneh.app</bdi></a>
          </details>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="font-bold">{trEn('حاسبة سريعة:', lang)}</span>
            <input type="number" min="0" value={egpInput} onChange={e => setEgpInput(Math.max(0, Number(e.target.value) || 0))} className="w-20 rounded-xl border border-softgray bg-paper px-2.5 py-1 text-center font-bold dark:border-night-line dark:bg-night" />
            {!egpToForeign ? (
              <select value={convCur} onChange={e => setConvCur(e.target.value)} className="max-w-full rounded-xl border border-softgray bg-paper px-2 py-1 font-bold dark:border-night-line dark:bg-night">
                {Object.keys(rates.rates).map(k => <option key={k} value={k}>{trEn(CURRENCY_NAMES_AR[k] || k, lang)}</option>)}
              </select>
            ) : <span className="font-bold">{trEn('جنيه مصري', lang)}</span>}
            <button type="button" onClick={() => setEgpToForeign(v => !v)} title={trEn('عكس التحويل', lang)} className="rounded-xl bg-nile px-2.5 py-1 font-bold text-brass">⇄</button>
            {egpToForeign ? (
              <select value={convCur} onChange={e => setConvCur(e.target.value)} className="max-w-full rounded-xl border border-softgray bg-paper px-2 py-1 font-bold dark:border-night-line dark:bg-night">
                {Object.keys(rates.rates).map(k => <option key={k} value={k}>{trEn(CURRENCY_NAMES_AR[k] || k, lang)}</option>)}
              </select>
            ) : null}
            <span className="text-slate-500">≈ <strong className="text-brand">{rates.rates?.[convCur] ? (convertExchangeAmount(egpInput, exchangeRateValue(rates.rates[convCur]), egpToForeign)?.toLocaleString('ar-EG-u-nu-latn',{minimumFractionDigits:2,maximumFractionDigits:2}) + (egpToForeign ? ' ' + convCur : (en?' EGP':' ج.م'))) : '—'}</strong></span>
          </div>
        </div>
      )}

      {(rates || goldData?.snapshot) && <ShareCardButton label={trEn('شارك الأسعار', lang)} filename="rafeeq-prices.png" title={trEn('أسعار الدولار واليورو والدهب من رفيق', lang)} spec={() => appPricesCardSpec({ rates, gold: goldData?.snapshot, goldStale: !!goldData?.stale, fxStale: !!rates?.stale })} />}
      <LocalGold active={section==='currency'} onData={setGoldData} lang={lang}/>
      <RateReport rateUrl='' lang={lang} onRateFallback={onOpenSupport} onSubmitReport={submitReport} appVersion={`v${APP_VERSION} (Build ${APP_BUILD})`}/>
      </div>
      <div id="travel-panel-embassies" role="tabpanel" aria-labelledby="travel-tab-embassies" hidden={section!=='embassies'} className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex min-w-0 items-center gap-2 font-bold"><Globe size={18} className="shrink-0 text-emerald" />{trEn('السفارات والقنصليات المصرية', lang)} ({EMBASSIES.length})</h3>
          <button type="button" aria-expanded={showGuide} aria-controls="consular-guide" onClick={() => setShowGuide(v => !v)} className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-1.5 text-xs font-bold text-brand-ink dark:text-mint">
            <BookOpen size={14} />{showGuide ? trEn('إخفاء الدليل', lang) : trEn('دليل الخدمات القنصلية', lang)}
          </button>
        </div>

        {showGuide && (
          <div id="consular-guide" className="mb-4 space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
            <p className="text-xs font-bold text-nile dark:text-white">{trEn('أهم الخدمات التي تقدمها السفارات والقنصليات بالخارج:', lang)}</p>
            <p className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('ده دليل عام. الملخصات مربوطة ببعثات محددة، ومش قائمة أوراق نهائية لكل البلاد أو وعد بمدة إنجاز. راجع موقع البعثة المختصة قبل التجهيز أو الزيارة. أي مصدر تعديل يخص الحقول المعدّلة بس.', lang)}</p>
            {CONSULAR_SERVICES_GUIDE.map(g => { const override=consularGuideFor(appContent?.items,g.id),value={...g,...override?.patch};return <div key={g.id} data-testid={'consular-guide-'+g.id} className="space-y-2 rounded-xl bg-white p-3 text-xs dark:bg-night-2">
              <p className="font-bold text-brand">{g.title}</p><p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{override?trEn('مصدر تعديل الإدارة يخص الحقول المعدّلة بس. مصادر الملخص الأصلي تحت تخص النص قبل التعديل.', lang):trEn('ملخص مصادر لبعثات محددة، مش قواعد موحّدة لكل البلاد. راجع نطاق كل مصدر وتاريخه.', lang)}</p>
              {value.docs&&<p className="leading-6 text-slate-600 dark:text-slate-300"><strong>{trEn('الأوراق:', lang)}</strong> {value.docs}</p>}
              {!!value.steps?.length&&<div><b>{trEn('الخطوات:', lang)}</b><ol className="list-decimal space-y-1 ps-5 leading-6">{value.steps.map((text,i)=><li key={i}>{text}</li>)}</ol></div>}
              {value.note&&<p className="text-xs leading-6 text-amber-700 dark:text-amber-300">{value.note}</p>}
              {!!g.sources?.length&&<details data-testid="consular-guide-original-sources" className="rounded-lg border border-line p-2 text-xs leading-6"><summary className="cursor-pointer font-bold">{override?trEn('مصادر الملخص قبل تعديل الإدارة', lang):trEn('مصادر الملخص ونطاقه', lang)}</summary><ul className="space-y-2 pt-2">{g.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{source.label}</a> · {source.scope} · {trEn('اتقرا', lang)} <bdi dir="auto">{arDate(source.readAt)}</bdi></li>)}</ul><p>{trEn('تاريخ القراءة مش تاريخ نشر أو تحديث الصفحة. الروابط مش تأكيد إن تعليمات بعثة تنطبق على بعثة تانية.', lang)}</p></details>}
              {override&&<p data-testid="consular-guide-source" className="border-t border-line pt-2 leading-6">{trEn('الحقول المعدّلة فقط:', lang)} {Object.keys(override.patch).map(k=>({docs:trEn('الأوراق', lang),steps:trEn('الخطوات', lang),note:trEn('الملاحظة', lang)}[k])).join('، ')}. <a href={override.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('مصدر التعديل', lang)}</a> {trEn('· اتقرا', lang)} <bdi dir="auto">{arDate(override.sourceDate)}</bdi>{trEn('. باقي النص من ملخص المصادر الأصلية بنطاقها، مش مراجعة جديدة.', lang)}</p>}
            </div>})}
          </div>
        )}

        <EmbassySelector embassies={EMBASSIES} selected={sel} onSelect={setSel} lang={lang}/>

        <div id="selected-embassy" role="region" aria-labelledby="embassy-selection" className="rounded-2xl bg-paper p-4 dark:bg-night space-y-2 text-sm">
          <h4 className="font-bold">{cur.country} · {cur.name}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400"><bdi dir="auto">{detail.address || cur.address}</bdi>{(()=>{const ck=EMBASSY_CHECKS[cur.cityEn];return !detail.address&&ck&&!/العنوان|الحي/.test(ck.supported||'')?' (العنوان لم يتأكد)':''})()}</p>
          <p data-testid="embassy-check-date" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('آخر مراجعة للبيانات', lang)} <bdi dir="auto" className="whitespace-nowrap">{arDate(EMBASSY_CHECKS[cur.cityEn]?.checkedAt || EMBASSY_CHECKED_AT)}</bdi></p>
          {detailsOverride&&<p data-testid="embassy-details-source" className="rounded-xl border border-brand/20 p-2 text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn('الحقول المعدّلة فقط:', lang)} {Object.keys(detail).map(key=>({address:trEn('العنوان', lang),phone:trEn('الهاتف', lang),hours:trEn('المواعيد', lang),url:trEn('الموقع', lang)}[key])).join('، ')}. <a href={detailsOverride.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline">{trEn('المصدر', lang)}</a> {trEn('· اتقرا', lang)} <bdi dir="auto" className="whitespace-nowrap">{arDate(detailsOverride.sourceDate)}</bdi>{trEn('. مش تأكيد لكل بيانات البعثة أو الإحداثيات، واتأكد قبل الزيارة.', lang)}</p>}
          {(()=>{const n=embassyNoteFor(appContent?.items,cur.cityEn);return n?<p data-testid="embassy-note" className="rounded-xl bg-white p-2 text-xs leading-5 text-slate-700 dark:bg-night-2 dark:text-slate-300">{n.patch.note} <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline">{trEn('المصدر', lang)}</a> ({trEn('اتقرا', lang)} {arDate(n.sourceDate)}).</p>:null})()}
          {detail.address&&<p data-testid="embassy-override-map-note" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('زر الخريطة مخفي لأن العنوان اتعدّل، والإحداثيات الأصلية مش دليل على مكان العنوان الجديد.', lang)}</p>}
          {!!cur.services?.length && (
            <div className="flex flex-wrap gap-1 pt-1">
              {cur.services.map(sv => <span key={sv} className="rounded-full bg-emerald/15 px-2.5 py-0.5 text-xs font-bold text-brand-ink dark:text-mint">{sv}</span>)}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            {embassyMapAllowed(EMBASSY_CHECKS[cur.cityEn],detailsOverride)&&<a href={`https://www.google.com/maps/dir/?api=1&destination=${cur.lat},${cur.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white"><MapPin size={14} />{trEn('الموقع', lang)}</a>}
            {(!EMBASSY_CHECKS[cur.cityEn]?.hideTel||detail.phone)&&telHref(detail.phone || cur.phone)&&<a href={telHref(detail.phone || cur.phone)} className="inline-flex items-center gap-1 max-w-full rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-sm dark:bg-night-2" dir="ltr"><Phone size={14} className="shrink-0" /><span className="min-w-0 break-words">{detail.phone || cur.phone}</span></a>}
            <a href={detail.url || cur.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-sm dark:bg-night-2"><ExternalLink size={14} />{trEn('الموقع الرسمي', lang)}</a>
          </div>
        </div>
      </div>

      {prayer && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
          <h3 className="mb-2 text-sm font-bold">{trEn('مواقيت الصلاة في', lang)} {cur.country}</h3>
          {prayerMeta?.date&&<p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{trEn('مواقيت يوم', lang)} <bdi dir="ltr">{prayerMeta.date}</bdi></p>}
          <div className="grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-6">
            {[['Fajr', trEn('الفجر', lang)], ['Sunrise', trEn('الشروق', lang)], ['Dhuhr', trEn('الظهر', lang)], ['Asr', trEn('العصر', lang)], ['Maghrib', trEn('المغرب', lang)], ['Isha', trEn('العشاء', lang)]].map(([k, l]) => (
              <div key={k} className="rounded-xl bg-paper p-2 dark:bg-night">
                <div className="text-slate-500">{l}</div>
                <div className="font-bold" dir="ltr">{formatPrayerTime(prayer[k], lang)}</div>
              </div>
            ))}
          </div>
          {(prayerMeta?.methodName||prayerMeta?.methodId)&&<p data-testid="prayer-method" className="mt-2 text-xs text-slate-500 dark:text-slate-400">{trEn('طريقة الحساب:', lang)} <bdi dir="ltr">{prayerMeta.methodId}{prayerMeta.methodName ? ' — ' + prayerMeta.methodName : ''}</bdi></p>}
          <p data-testid="prayer-source" className="mt-2 text-xs text-slate-500 dark:text-slate-400">{trEn('مصدر المواقيت:', lang)} <a href={ABROAD_META.prayerApi} target="_blank" rel="noreferrer" className="font-bold text-brand underline">AlAdhan API · <bdi dir="ltr">api.aladhan.com</bdi></a></p>
        </div>
      )}

      {!prayer && prayerState === 'loading' && <div role="status" className="rounded-3xl bg-white p-4 text-xs leading-6 dark:bg-night-2">{trEn('جارٍ جلب مواقيت الصلاة…', lang)}</div>}
      {!prayer && prayerState === 'failed' && <div role="status" className="rounded-3xl bg-white p-4 text-xs leading-6 dark:bg-night-2"><p>{trEn('مش قادرين نجيب مواقيت الصلاة دلوقتي، ومزوّد المواقيت مش بيرد. جرّب تاني أو راجع موقع البعثة.', lang)}</p><button type="button" onClick={() => setPrayerTry(n => n + 1)} className="mt-2 rounded-xl border border-softgray px-3 py-1 font-bold text-brand">{trEn('إعادة المحاولة', lang)}</button></div>}

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <h3 className="mb-2 text-sm font-bold">{trEn('روابط رسمية للمصريين بالخارج', lang)}</h3>
        <div className="space-y-2">
          {mergeAbroadServiceOverrides(ABROAD_SERVICES, appContent?.items).map((s, i) => (
            <a key={i} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-paper px-3.5 py-2.5 text-xs font-bold dark:bg-night">
              <span>{s.name}</span>
              <ExternalLink size={14} className="text-emerald" />
            </a>
          ))}
        </div>
      </div>
      </div>
      <p hidden={section==='currency'||section==='visas'} className="text-center text-xs text-slate-500 dark:text-slate-400">
        {ABROAD_META.note}<br />{trEn('المصدر:', lang)} {footerSource}
      </p>
      {section==='embassies'&&<div className="space-y-1 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
          <p data-testid="embassy-record-source" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('مصدر بيانات البعثة:', lang)} <a href={/^https:\/\//.test(cur.url||'')?cur.url:undefined} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline">{(()=>{try{return new URL(cur.url).hostname.replace(/^www\./,'')}catch{return trEn('صفحة البعثة', lang)}})()}</a>{(()=>{const ck=EMBASSY_CHECKS[cur.cityEn];const h=ck?.source?(()=>{try{return new URL(ck.source).hostname.replace(/^www\./,'')}catch{return ''}})():'';return h&&h!==(()=>{try{return new URL(cur.url).hostname.replace(/^www\./,'')}catch{return ''}})()?` · ${en?'and compare with':'ومقارنة مع'} ${h}`:''})()}</p>
          {(()=>{const ck=EMBASSY_CHECKS[cur.cityEn];if(!ck)return null;const t={matched:trEn('اتطابق مع المصدر', lang),partial:trEn('اتطابق جزئيًا', lang),conflict:trEn('مش محسوم', lang),unconfirmed:trEn('لم يتأكد من مصدر رسمي', lang)}[ck.status];return <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">{detailsOverride?trEn('مراجعة بيانات الدليل الأصلي: ', lang):''}{t} · <a href={ck.source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline">{trEn('المصدر', lang)}</a> <span className="block pt-0.5">{trEn('دي مقارنة مصادر مش توثيق رسمي.', lang)}</span></p>})()}
      </div>}
    </div>
  )
}


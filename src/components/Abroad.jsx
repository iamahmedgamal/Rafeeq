import LocalGold from './LocalGold'
import ShareCardButton from './ShareCardButton'
import { appPricesCardSpec } from '../utils/shareCardSpecs'
import RateReport from './RateReport'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, ensureAuth } from '../firebase'
import { APP_VERSION, APP_BUILD } from '../utils/updater'
import { orderedRates } from '../utils/fxLabels'
import { embassyDetailsFor, embassyMapAllowed } from '../utils/embassyDetails'
import EmbassySelector from './EmbassySelector'
import { telHref } from '../utils/telHref'
import { useEffect, useState } from 'react'
import { ExternalLink, MapPin, Phone, Globe, Coins, BookOpen } from 'lucide-react'
import { ABROAD_META, ABROAD_SERVICES, CONSULAR_SERVICES_GUIDE, CURRENCY_NAMES_AR, EMBASSIES } from '../data/abroad'
import VisaGuide from './VisaGuide'
import { EMBASSY_CHECKS, EMBASSY_CHECKED_AT } from '../data/embassyChecks'
import { useExchangeRates } from '../utils/useExchangeRates'
import { convertExchangeAmount } from '../utils/exchangeRates'
import { exchangeUpdatedLabel, exchangeRateLabel } from '../utils/exchangeDisplay'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent, embassyNoteFor, consularGuideFor, mergeAbroadServiceOverrides } from '../utils/appContent'
import { dmy } from '../utils/dateFormat.js'

export default function Abroad({ initialSection = 'currency', initialCountry = '', onOpenSupport }) {
  const appContent = usePublishedConfig('appContent', normalizeAppContent)
  const [sel, setSel] = useState(0)
  const [section, setSection] = useState(['visas','embassies','currency'].includes(initialSection)?initialSection:'currency')
  useEffect(() => { setSection(['visas','embassies','currency'].includes(initialSection) ? initialSection : 'currency') }, [initialSection])
  const [prayer, setPrayer] = useState(null)
  const { snapshot: rates, loading: ratesLoading, refresh: refreshRates } = useExchangeRates()
  const [egpInput, setEgpInput] = useState(100)
  const [convCur, setConvCur] = useState('USD')
  const [egpToForeign, setEgpToForeign] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [goldData, setGoldData] = useState(null)
  // Report goes to the same tickets collection the suggest form uses; buildReport() keeps the payload inside the create rule.
  const submitReport = async (payload) => {
    const u = await ensureAuth()
    await addDoc(collection(db, 'tickets'), { ...payload, uid: u.uid, status: 'open', lastBy: 'user', updatedAt: serverTimestamp(), ts: serverTimestamp() })
  }
  const cur = EMBASSIES[sel]
  const detailsOverride = embassyDetailsFor(appContent?.items, cur.cityEn)
  const detail = detailsOverride?.patch || {}

  useEffect(() => {
    setPrayer(null)
    if (section !== 'embassies') return
    const controller = new AbortController()
    fetch(`${ABROAD_META.prayerApi}?city=${encodeURIComponent(cur.cityEn)}&country=${encodeURIComponent(cur.countryEn)}&method=${cur.method}`, { signal: controller.signal })
      .then(r => r.json())
      .then(j => { if (j?.data?.timings) setPrayer(j.data.timings) })
      .catch(() => {})
    return () => controller.abort()
  }, [sel, section])


  return (
    <div className="space-y-4">
      <header className="space-y-3 rounded-3xl bg-white p-4 dark:bg-night-2">
        <h2 className="text-lg font-extrabold text-nile dark:text-white">سفر وفلوس</h2>
        <div role="tablist" aria-label="أقسام سفر وفلوس" onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const buttons=[...event.currentTarget.querySelectorAll('button')],index=buttons.indexOf(document.activeElement);const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowLeft'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();buttons[next].click()}} className="grid grid-cols-3 gap-2">
          {[['currency','العملات والدهب',Coins],['visas','التأشيرات',BookOpen],['embassies','السفارات',Globe]].map(([id,label,Icon])=><button id={`travel-tab-${id}`} key={id} type="button" role="tab" aria-selected={section===id} tabIndex={section===id?0:-1} aria-controls={`travel-panel-${id}`} onClick={()=>setSection(id)} className={'flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 text-xs font-bold '+(section===id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}><Icon size={18}/>{label}</button>)}
        </div>
      </header>
      <div id="travel-panel-visas" role="tabpanel" aria-labelledby="travel-tab-visas" hidden={section!=='visas'}><VisaGuide initialCountry={initialCountry} /></div>
      <div id="travel-panel-currency" role="tabpanel" aria-labelledby="travel-tab-currency" hidden={section!=='currency'} className="space-y-4">
      {!rates && <div role="status" className="rounded-3xl bg-white p-4 text-xs leading-6 dark:bg-night-2"><p>{ratesLoading ? 'جارٍ التحقق من مصدر أسعار العملات…' : 'أسعار العملات غير متاحة أو آخر سعر محفوظ أقدم من المسموح. مش هنعرض رقم قديم على إنه حالي.'}</p><button type="button" onClick={refreshRates} disabled={ratesLoading} className="mt-2 rounded-xl border border-softgray px-3 py-1 font-bold text-brand disabled:opacity-50">إعادة المحاولة</button></div>}
      {rates && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-nile dark:text-white"><Coins size={16} className="text-brass" />أسعار الصرف مقابل الجنيه المصري</h3>
            <button type="button" onClick={refreshRates} disabled={ratesLoading} className="rounded-lg border border-softgray px-2 py-1 text-xs font-bold text-brand disabled:opacity-50">{ratesLoading ? 'جارٍ التحقق…' : 'تحديث'}</button>
          </div>
          <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">سعر بيع البنك المركزي للاستعلام، مش سعر تنفيذ في البنك.</p>
          <p className="text-xs leading-5 text-slate-500">آخر تغيير في السعر: {exchangeUpdatedLabel(rates.effectiveAt?.[convCur] || rates.updatedAt)}<br />آخر فحص: {exchangeUpdatedLabel(rates.fetchedAt)} · المصدر: <a href={rates.sourceUrl} target="_blank" rel="noreferrer" className="text-brand underline">جنيه</a> · مراجعة كل ساعة</p>
          {rates.fetchedAt && Date.now() - Date.parse(rates.fetchedAt) > 2 * 3600000 && <p role="status" className="rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">الأسعار ممكن تكون قديمة، بنحاول نحدّث. المعروض آخر سعر محفوظ.</p>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
            {orderedRates(rates.rates).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-paper px-3 py-2 dark:bg-night">
                <span className="block text-xs text-slate-600 dark:text-slate-400">{CURRENCY_NAMES_AR[k] || k}</span>
                <span className="font-extrabold text-brand" dir="ltr">1 {k} ≈ {exchangeRateLabel(v)} EGP</span>
              </div>
            ))}
          </div>
          <details className="text-xs text-slate-600 dark:text-slate-300">
            <summary className="cursor-pointer">مقارنة أسعار البنوك</summary>
            <p className="py-1">شراء: البنك يشتري منك. بيع: تشتري من البنك. اتأكد منه قبل الصرف.</p>
            {(rates.bankRates?.[convCur] || []).map(bank => <p key={bank.bank} className="py-1">{{misr:'بنك مصر',nbe:'البنك الأهلي المصري',cib:'CIB'}[bank.bank]} · شراء {exchangeRateLabel(bank.buy)} · بيع {exchangeRateLabel(bank.sell)}<span className="block text-xs text-slate-500">{exchangeUpdatedLabel(bank.updatedAt)}</span></p>)}
            <a href="https://geneh.app/en/rates" target="_blank" rel="noreferrer" className="underline">كل البنوك على جنيه</a>
          </details>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="font-bold">حاسبة سريعة:</span>
            <input type="number" min="0" value={egpInput} onChange={e => setEgpInput(Math.max(0, Number(e.target.value) || 0))} className="w-20 rounded-xl border border-softgray bg-paper px-2.5 py-1 text-center font-bold dark:border-night-line dark:bg-night" />
            {!egpToForeign ? (
              <select value={convCur} onChange={e => setConvCur(e.target.value)} className="max-w-full rounded-xl border border-softgray bg-paper px-2 py-1 font-bold dark:border-night-line dark:bg-night">
                {Object.keys(rates.rates).map(k => <option key={k} value={k}>{CURRENCY_NAMES_AR[k] || k}</option>)}
              </select>
            ) : <span className="font-bold">جنيه مصري</span>}
            <button type="button" onClick={() => setEgpToForeign(v => !v)} title="عكس التحويل" className="rounded-xl bg-nile px-2.5 py-1 font-bold text-brass">⇄</button>
            {egpToForeign ? (
              <select value={convCur} onChange={e => setConvCur(e.target.value)} className="max-w-full rounded-xl border border-softgray bg-paper px-2 py-1 font-bold dark:border-night-line dark:bg-night">
                {Object.keys(rates.rates).map(k => <option key={k} value={k}>{CURRENCY_NAMES_AR[k] || k}</option>)}
              </select>
            ) : null}
            <span className="text-slate-500">≈ <strong className="text-brand">{rates.rates?.[convCur] ? (convertExchangeAmount(egpInput, rates.rates[convCur], egpToForeign)?.toLocaleString('ar-EG-u-nu-latn',{minimumFractionDigits:2,maximumFractionDigits:2}) + (egpToForeign ? ' ' + convCur : ' ج.م')) : '—'}</strong></span>
          </div>
        </div>
      )}

      {(rates || goldData?.snapshot) && <ShareCardButton label="شارك الأسعار" filename="rafeeq-prices.png" title="أسعار الدولار واليورو والدهب من رفيق" spec={() => appPricesCardSpec({ rates, gold: goldData?.snapshot, goldStale: !!goldData?.stale, fxStale: !!rates?.stale })} />}
      <LocalGold active={section==='currency'} onData={setGoldData}/>
      <RateReport rateUrl='' onRateFallback={onOpenSupport} onSubmitReport={submitReport} appVersion={`v${APP_VERSION} (Build ${APP_BUILD})`}/>
      </div>
      <div id="travel-panel-embassies" role="tabpanel" aria-labelledby="travel-tab-embassies" hidden={section!=='embassies'} className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex min-w-0 items-center gap-2 font-bold"><Globe size={18} className="shrink-0 text-emerald" />السفارات والقنصليات المصرية ({EMBASSIES.length})</h3>
          <button type="button" aria-expanded={showGuide} aria-controls="consular-guide" onClick={() => setShowGuide(v => !v)} className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-1.5 text-xs font-bold text-brand dark:text-mint">
            <BookOpen size={14} />{showGuide ? 'إخفاء الدليل' : 'دليل الخدمات القنصلية'}
          </button>
        </div>

        {showGuide && (
          <div id="consular-guide" className="mb-4 space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
            <p className="text-xs font-bold text-nile dark:text-white">أهم الخدمات التي تقدمها السفارات والقنصليات بالخارج:</p>
            <p className="text-xs leading-6 text-amber-800 dark:text-amber-200">ده دليل عام. الملخصات مربوطة ببعثات محددة، ومش قائمة أوراق نهائية لكل البلاد أو وعد بمدة إنجاز. راجع موقع البعثة المختصة قبل التجهيز أو الزيارة. أي مصدر تعديل يخص الحقول المعدّلة بس.</p>
            {CONSULAR_SERVICES_GUIDE.map(g => { const override=consularGuideFor(appContent?.items,g.id),value={...g,...override?.patch};return <div key={g.id} data-testid={'consular-guide-'+g.id} className="space-y-2 rounded-xl bg-white p-3 text-xs dark:bg-night-2">
              <p className="font-bold text-brand">{g.title}</p><p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{override?'مصدر تعديل الإدارة يخص الحقول المعدّلة بس. مصادر الملخص الأصلي تحت تخص النص قبل التعديل.':'ملخص مصادر لبعثات محددة، مش قواعد موحّدة لكل البلاد. راجع نطاق كل مصدر وتاريخه.'}</p>
              {value.docs&&<p className="leading-6 text-slate-600 dark:text-slate-300"><strong>الأوراق:</strong> {value.docs}</p>}
              {!!value.steps?.length&&<div><b>الخطوات:</b><ol className="list-decimal space-y-1 ps-5 leading-6">{value.steps.map((text,i)=><li key={i}>{text}</li>)}</ol></div>}
              {value.note&&<p className="text-xs leading-6 text-amber-700 dark:text-amber-300">{value.note}</p>}
              {!!g.sources?.length&&<details data-testid="consular-guide-original-sources" className="rounded-lg border border-line p-2 text-xs leading-6"><summary className="cursor-pointer font-bold">{override?'مصادر الملخص قبل تعديل الإدارة':'مصادر الملخص ونطاقه'}</summary><ul className="space-y-2 pt-2">{g.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{source.label}</a> · {source.scope} · اتقرا <bdi dir="ltr">{source.readAt}</bdi></li>)}</ul><p>تاريخ القراءة مش تاريخ نشر أو تحديث الصفحة. الروابط مش تأكيد إن تعليمات بعثة تنطبق على بعثة تانية.</p></details>}
              {override&&<p data-testid="consular-guide-source" className="border-t border-line pt-2 leading-6">الحقول المعدّلة فقط: {Object.keys(override.patch).map(k=>({docs:'الأوراق',steps:'الخطوات',note:'الملاحظة'}[k])).join('، ')}. <a href={override.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر التعديل</a> · اتقرا <bdi dir="ltr">{dmy(override.sourceDate)}</bdi>. باقي النص من ملخص المصادر الأصلية بنطاقها، مش مراجعة جديدة.</p>}
            </div>})}
          </div>
        )}

        <EmbassySelector embassies={EMBASSIES} selected={sel} onSelect={setSel}/>

        <div id="selected-embassy" role="region" aria-labelledby="embassy-selection" className="rounded-2xl bg-paper p-4 dark:bg-night space-y-2 text-sm">
          <h4 className="font-bold">{cur.name}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400"><bdi dir="auto">{detail.address || cur.address}</bdi>{(()=>{const ck=EMBASSY_CHECKS[cur.cityEn];return !detail.address&&ck&&!/العنوان|الحي/.test(ck.supported||'')?' (العنوان لم يتأكد)':''})()}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">مواعيد العمل: {detail.hours || (()=>{const ck=EMBASSY_CHECKS[cur.cityEn];if(ck?.hoursUnverified)return 'غير مؤكدة';return cur.hours+(ck&&/مواعيد|ساعات/.test(ck.supported||'')?'':' (لم تُراجع)')})()}</p>
          <p data-testid="embassy-record-source" className="text-xs leading-5 text-slate-500 dark:text-slate-400">مصدر بيانات البعثة: <a href={/^https:\/\//.test(cur.url||'')?cur.url:undefined} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{(()=>{try{return new URL(cur.url).hostname.replace(/^www\./,'')}catch{return 'صفحة البعثة'}})()}</a> · اتراجع <bdi dir="ltr" className="whitespace-nowrap">{dmy(EMBASSY_CHECKS[cur.cityEn]?.checkedAt || EMBASSY_CHECKED_AT)}</bdi>{(()=>{const ck=EMBASSY_CHECKS[cur.cityEn];const h=ck?.source?(()=>{try{return new URL(ck.source).hostname.replace(/^www\./,'')}catch{return ''}})():'';return h&&h!==(()=>{try{return new URL(cur.url).hostname.replace(/^www\./,'')}catch{return ''}})()?` · ومقارنة مع ${h}`:''})()}</p>
          {detailsOverride&&<p data-testid="embassy-details-source" className="rounded-xl border border-brand/20 p-2 text-xs leading-5 text-slate-600 dark:text-slate-300">الحقول المعدّلة فقط: {Object.keys(detail).map(key=>({address:'العنوان',phone:'الهاتف',hours:'المواعيد',url:'الموقع'}[key])).join('، ')}. <a href={detailsOverride.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a> · اتقرا <bdi dir="ltr" className="whitespace-nowrap">{dmy(detailsOverride.sourceDate)}</bdi>. مش تأكيد لكل بيانات البعثة أو الإحداثيات، واتأكد قبل الزيارة.</p>}
          {(()=>{const ck=EMBASSY_CHECKS[cur.cityEn];if(!ck)return null;const t={matched:'اتطابق مع المصدر',partial:'اتطابق جزئيًا',conflict:'مش محسوم',unconfirmed:'لم يتأكد من مصدر رسمي'}[ck.status];return <details className="text-xs leading-5 text-slate-600 dark:text-slate-400"><summary className="cursor-pointer font-bold">{detailsOverride?'مراجعة بيانات الدليل الأصلي (قبل التعديل): ':'مراجعة المصدر: '}{t}{ck.supported?' ('+ck.supported+')':''}</summary><p className="pt-1">اطّلعنا على المصدر يوم <bdi dir="ltr" className="whitespace-nowrap">{dmy(ck.checkedAt || EMBASSY_CHECKED_AT)}</bdi> (مش تاريخ نشره). {ck.note||''} <a href={ck.source} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a>. {ck.corroboratingSources?.map((url,i)=><a key={url} href={url} target="_blank" rel="noreferrer" className="me-2 font-bold text-brand underline">مرجع مطابق {i+1}</a>)} الإحداثيات لم تُراجع. دي مقارنة مصادر مش توثيق رسمي، اتأكد قبل التوجه.</p></details>})()}
          {(()=>{const n=embassyNoteFor(appContent?.items,cur.cityEn);return n?<p data-testid="embassy-note" className="rounded-xl bg-white p-2 text-xs leading-5 text-slate-700 dark:bg-night-2 dark:text-slate-300">{n.patch.note} <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a> (اتقرا {n.sourceDate}).</p>:null})()}
          {detail.address&&<p data-testid="embassy-override-map-note" className="text-xs leading-5 text-slate-500 dark:text-slate-400">زر الخريطة مخفي لأن العنوان اتعدّل، والإحداثيات الأصلية مش دليل على مكان العنوان الجديد.</p>}
          {!!cur.services?.length && (
            <div className="flex flex-wrap gap-1 pt-1">
              {cur.services.map(sv => <span key={sv} className="rounded-full bg-emerald/15 px-2.5 py-0.5 text-xs font-bold text-brand dark:text-mint">{sv}</span>)}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            {embassyMapAllowed(EMBASSY_CHECKS[cur.cityEn],detailsOverride)&&<a href={`https://www.google.com/maps/dir/?api=1&destination=${cur.lat},${cur.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white"><MapPin size={14} />الموقع</a>}
            {(!EMBASSY_CHECKS[cur.cityEn]?.hideTel||detail.phone)&&telHref(detail.phone || cur.phone)&&<a href={telHref(detail.phone || cur.phone)} className="inline-flex items-center gap-1 max-w-full rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-sm dark:bg-night-2" dir="ltr"><Phone size={14} className="shrink-0" /><span className="min-w-0 break-words">{detail.phone || cur.phone}</span></a>}
            <a href={detail.url || cur.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold shadow-sm dark:bg-night-2"><ExternalLink size={14} />الموقع الرسمي</a>
          </div>
        </div>
      </div>

      {prayer && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
          <h3 className="mb-2 text-sm font-bold">مواقيت الصلاة في {cur.country}</h3>
          <div className="grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-6">
            {[['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']].map(([k, l]) => (
              <div key={k} className="rounded-xl bg-paper p-2 dark:bg-night">
                <div className="text-slate-500">{l}</div>
                <div className="font-bold" dir="ltr">{prayer[k]}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <h3 className="mb-2 text-sm font-bold">روابط رسمية للمصريين بالخارج</h3>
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
      <p hidden={section==='currency'} className="text-center text-xs text-slate-500 dark:text-slate-400">
        {ABROAD_META.note}<br />المصدر: {ABROAD_META.source} · آخر مراجعة: {dmy(ABROAD_META.verifiedAt)}
      </p>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Clock, ExternalLink, Globe, MapPin, Phone, CheckSquare, Square, FileCheck2 } from 'lucide-react'
import { ABROAD_META, ABROAD_SERVICES, EMBASSIES } from '../data/abroad'
import { fetchExchangeRates } from '../utils/freeApis'

const CONSULAR_TASKS = [
  {
    id: 'passport_abroad',
    title: 'تجديد أو استخراج جواز سفر مصري بالخارج',
    steps: [
      'حجز موعد إلكتروني عبر موقع القنصلية/السفارة في بلد الإقامة (إن وجد تطبيق حجز).',
      'ملء استمارة جواز السفر (نموذج 29 جوازات) مجاناً داخل القنصلية.',
      'تقديم أصل المستندات وأخذ البصمة/الصورة، وتُرسل الجوازات للقاهرة للطباعة وتستغرق غالباً 4 إلى 8 أسابيع.'
    ],
    docs: [
      'أصل جواز السفر الحالي + صورة منه',
      'أصل بطاقة الرقم القومي السارية (أو شهادة ميلاد كمبيوتر لمن هم دون 15 عاماً)',
      '4 صور شخصية حديثة بخلفية بيضاء (4×6)',
      'مستند إثبات الإقامة السارية في الدولة المضيفة',
      'مستند الموقف من التجنيد للذكور (في سن التجنيد إن لم يكن مدوناً بالجواز)'
    ],
    note: 'تختلف الرسوم حسب الدولة والعملة المحلية، راجع موقع البعثة قبل التوجه.'
  },
  {
    id: 'poa_abroad',
    title: 'تحرير توكيل رسمي (عام / خاص) للاستخدام في مصر',
    steps: [
      'تحديد صيغة التوكيل المطلوبة بدقة (بيع سيارة، إدارة حساب بنكي، قضايا، أو توكيل عام).',
      'الحضور شخصياً للقنصلية بأصل إثبات الشخصية وبيانات الوكيل كاملة (الاسم رباعي والرقم القومي).',
      'التوقيع أمام الموظف المختص وسداد الرسوم واستلام أصل التوكيل المصدق، ثم إرساله لمصر.'
    ],
    docs: [
      'أصل جواز السفر الساري أو بطاقة الرقم القومي للموكل',
      'صورة بطاقة الوكيل في مصر (أو بياناته الكاملة: الاسم رباعي والرقم القومي والعنوان)',
      'صورة الإقامة السارية في الدولة المضيفة'
    ],
    note: 'التوكيل المصدق من القنصلية المصرية يُعمل به في مصر بعد تصديقه من مكاتب تصديقات الخارجية المصرية.'
  },
  {
    id: 'legalization',
    title: 'تصديق الشهادات والعقود والمستندات',
    steps: [
      'تصديق المستند الأجنبي أولاً من وزارة خارجية الدولة المضيفة.',
      'التوجه للقنصلية المصرية لتصديق المستند وسداد الرسم المقرر لكل ختم.',
      'إذا كان المستند مصرياً للاستخدام بالخارج، يجب تصديقه من الخارجية المصرية أولاً قبل السفر.'
    ],
    docs: [
      'أصل المستند المراد تصديقه + صورة واضحة منه',
      'أصل جواز السفر أو إثبات الشخصية لمقدم الطلب',
      'ختم خارجية الدولة المضيفة على المستندات الصادرة منها'
    ],
    note: 'ترجمة المستندات الأجنبية للعربية تُعتمد غالباً بعد التصديق.'
  },
  {
    id: 'birth_abroad',
    title: 'تسجيل مولود مصري بالخارج واستخراج شهادة ميلاد',
    steps: [
      'استخراج شهادة ميلاد محلية من البلد المضيف وتصديقها من خارجية تلك الدولة.',
      'ترجمة الشهادة للغة العربية (إذا كانت بلغة أجنبية) وتصديقها.',
      'التقدم للقنصلية لتسجيل المولود وطلب استخراج شهادة ميلاد مصرية مميكنة وإضافته أو استخراج جواز له.'
    ],
    docs: [
      'أصل شهادة الميلاد المحلية مصدقة ومترجمة',
      'أصل جوازات سفر الأب والأم + صورة الإقامة',
      'أصل وثيقة الزواج المصرية المميكنة (أو المصدقة من الخارجية)',
      'طلب قيد ميلاد ساقط قيد / مولود بالخارج من القنصلية'
    ],
    note: 'يفضل بدء إجراءات التسجيل فور الولادة لتفادي تأخير استخراج جواز السفر للطفل.'
  }
]

export default function Abroad() {
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [prayers, setPrayers] = useState(null)
  const [fx, setFx] = useState(null)
  useEffect(() => { fetchExchangeRates().then(r => r && setFx(r)) }, [])
  const [loadingP, setLoadingP] = useState(false)
  const [taskId, setTaskId] = useState(CONSULAR_TASKS[0].id)
  const [checked, setChecked] = useState({})

  const current = EMBASSIES[selectedIdx] || EMBASSIES[0]
  const curTask = CONSULAR_TASKS.find(t => t.id === taskId) || CONSULAR_TASKS[0]

  useEffect(() => {
    let cancelled = false
    setLoadingP(true)
    setPrayers(null)
    fetch(`${ABROAD_META.prayerApi}?city=${encodeURIComponent(current.cityEn)}&country=${encodeURIComponent(current.countryEn)}&method=${current.method}`)
      .then(r => r.json())
      .then(j => {
        if (!cancelled && j?.code === 200 && j?.data?.timings) {
          const t = j.data.timings
          setPrayers({ Fajr: t.Fajr, Dhuhr: t.Dhuhr, Asr: t.Asr, Maghrib: t.Maghrib, Isha: t.Isha })
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingP(false) })
    return () => { cancelled = true }
  }, [current])

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
        <h3 className="mb-3 flex items-center gap-2 font-bold"><Globe size={18} className="text-emerald" />اختر الدولة / البعثة الدبلوماسية</h3>
        <div className="flex flex-wrap gap-2">
          {EMBASSIES.map((e, i) => (
            <button key={e.country} onClick={() => setSelectedIdx(i)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (selectedIdx === i ? 'bg-[#0F7A68] text-white' : 'bg-slate-100 dark:bg-slate-700')}>
              {e.country}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238]">
        <h4 className="mb-1 font-bold">{current.name}</h4>
        <p className="mb-1 text-xs text-slate-600 dark:text-slate-300">{current.address}</p>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">ساعات العمل: {current.hours}</p>
        <div className="flex flex-wrap gap-2">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${current.lat},${current.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#0F7A68] px-3 py-2 text-xs font-bold text-white"><MapPin size={14} />الموقع</a>
          {current.phone && <a href={`tel:${current.phone}`} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700" dir="ltr"><Phone size={14} />{current.phone}</a>}
          {current.url && <a href={current.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700"><ExternalLink size={14} />الموقع الرسمي</a>}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238] space-y-3">
        <h4 className="flex items-center gap-2 font-bold"><FileCheck2 size={18} className="text-emerald" />عايز تخلص إيه في السفارة / القنصلية؟</h4>
        <div className="flex flex-wrap gap-1.5">
          {CONSULAR_TASKS.map(t => (
            <button key={t.id} onClick={() => setTaskId(t.id)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (taskId === t.id ? 'bg-[#0F7A68] text-white' : 'bg-slate-100 dark:bg-slate-700')}>
              {t.title}
            </button>
          ))}
        </div>
        <div className="space-y-3 pt-1 text-xs leading-6">
          <div>
            <p className="mb-1.5 font-bold">الأوراق المطلوبة (علّم على اللي معاك):</p>
            <div className="space-y-1.5">
              {curTask.docs.map((d, idx) => {
                const k = `${curTask.id}_${idx}`, done = !!checked[k]
                return (
                  <button key={k} onClick={() => setChecked(p => ({ ...p, [k]: !p[k] }))} className="flex w-full items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-right dark:bg-slate-700/50">
                    {done ? <CheckSquare size={15} className="shrink-0 text-[#168B78]" /> : <Square size={15} className="shrink-0 text-slate-400" />}
                    <span className={done ? 'line-through text-slate-400' : 'font-semibold'}>{d}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <p className="mb-1 font-bold">الخطوات:</p>
            <ol className="list-decimal space-y-1 pr-4 text-slate-600 dark:text-slate-300">
              {curTask.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          </div>
          <p className="rounded-xl bg-emerald/10 p-2.5 text-[11px]">{curTask.note}</p>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238]">
        <h4 className="mb-3 flex items-center gap-2 font-bold"><Clock size={18} className="text-emerald" />مواقيت الصلاة في {current.country}</h4>
        {loadingP && <p className="text-xs text-slate-500">جاري جلب المواقيت...</p>}
        {!loadingP && !prayers && <p className="text-xs text-slate-500">تعذر تحميل المواقيت، تأكد من الاتصال بالإنترنت.</p>}
        {prayers && (
          <div className="grid grid-cols-5 gap-2 text-center">
            {[['Fajr', 'الفجر'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']].map(([k, l]) => (
              <div key={k} className="rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-700/60">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">{l}</p>
                <p className="mt-1 text-xs font-bold text-[#168B78] dark:text-emerald" dir="ltr">{prayers[k]}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
        <h4 className="mb-3 font-bold">روابط وخدمات المصريين بالخارج</h4>
        <div className="space-y-2">
          {ABROAD_SERVICES.map((s, i) => (
            <a key={i} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-700/60">
              <span>{s.name}</span>
              <ExternalLink size={15} className="shrink-0 text-emerald" />
            </a>
          ))}
        </div>
      </div>

      {fx && (
        <div className="rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-ink dark:text-softgray">أسعار الصرف الاسترشادية مقابل الجنيه</h3>
            <span className="text-[10px] text-slate-500" dir="ltr">{fx.source}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {Object.entries(fx.rates).map(([code, val]) => val ? (
              <div key={code} className="rounded-xl border border-softgray bg-cream p-2 dark:border-[#1E4D54] dark:bg-[#0B2529]">
                <p className="font-bold text-sage" dir="ltr">{code}</p>
                <p className="font-bold" dir="ltr">{val} EGP</p>
              </div>
            ) : null)}
          </div>
        </div>
      )}
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {ABROAD_META.note}<br />المصدر: {ABROAD_META.source} · آخر مراجعة: {ABROAD_META.verifiedAt}
      </p>
    </div>
  )
}

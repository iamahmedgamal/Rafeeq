import { useState } from 'react'
import { ExternalLink, MapPin, Phone, GraduationCap, CheckSquare, Square, HelpCircle } from 'lucide-react'
import { SCHOOLS, SCHOOLS_META, SCHOOL_PORTALS } from '../data/schools'
import { getGovernorate } from '../utils/placeStatus'

const SCHOOL_FLOWS = [
  {
    id: 'gov_first',
    label: 'أول مرة — مدرسة حكومي / تجريبي لغات',
    age: 'السن المعتمد: من 4 سنوات لـ KG1، ومن 6 سنوات للصف الأول الابتدائي (يُحسب في 1 أكتوبر).',
    steps: [
      'التقديم الإلكتروني عبر منصة وزارة التربية والتعليم (emis.gov.eg) خلال شهر يونيو.',
      'اختيار الرغبات حسب المربع السكني وإيصال المرافق.',
      'متابعة نتيجة التنسيق وتسليم الملف الورقي بالمدرسة خلال 15 يوماً من القبول.'
    ],
    docs: [
      { label: 'شهادة ميلاد كمبيوتر حديثة للطفل + 5 صور منها', serviceId: 'birth-cert' },
      { label: 'صورة بطاقة الرقم القومي لولي الأمر (سارية)', serviceId: 'id-card' },
      { label: 'استمارة التقديم الإلكتروني مطبوعة من الموقع', serviceId: null },
      { label: 'إيصال مرافق حديث أو عقد إيجار موثق لإثبات السكن', serviceId: null },
      { label: 'صور شخصية حديثة للطفل + البطاقة الصحية وطوابع التأمين الصحي', serviceId: null }
    ]
  },
  {
    id: 'priv_first',
    label: 'أول مرة — مدرسة خاصة / دولية',
    age: 'القبول يخضع لسن المدرسة المعلن (عادة من 3.5 إلى 4 سنوات لـ KG1) مع مقابلة شخصية للطفل وولي الأمر.',
    steps: [
      'التواصل مع المدرسة وسحب ملف التقديم وتحديد ميعاد المقابلة الشخصية (Interview).',
      'اجتياز الطفل للمقابلة وسداد المصروفات المقررة لحجز المكان.',
      'تسليم أصل المستندات والبطاقة الصحية قبل بدء العام الدراسي.'
    ],
    docs: [
      { label: 'أصل شهادة ميلاد كمبيوتر للطفل', serviceId: 'birth-cert' },
      { label: 'صورة بطاقة الرقم القومي للأب والأم', serviceId: 'id-card' },
      { label: 'صور شخصية للطفل + البطاقة الصحية', serviceId: null }
    ]
  },
  {
    id: 'nile_ejs_stem',
    label: 'مدارس النيل / اليابانية / STEM',
    age: 'تقديم إلكتروني مركزي على المنصات الرسمية مع مقابلة شخصية أو اختبارات قبول.',
    steps: [
      'مدارس النيل (nes.moe.gov.eg): مؤهل جامعي عالٍ لأحد الوالدين على الأقل + مقابلة شخصية.',
      'المدارس اليابانية (ejs4students.moe.gov.eg): تقديم إلكتروني + مقابلة + التزام ولي الأمر بساعات تطوع.',
      'مدارس STEM (بعد الإعدادية): مجموع مرتفع واجتياز اختبارات القبول الرسمية.'
    ],
    docs: [
      { label: 'شهادة ميلاد مميكنة حديثة', serviceId: 'birth-cert' },
      { label: 'بطاقة الرقم القومي لولي الأمر', serviceId: 'id-card' },
      { label: 'أصل شهادة المؤهل العالي لولي الأمر (لمدارس النيل)', serviceId: null }
    ]
  },
  {
    id: 'transfer_gov_priv',
    label: 'تحويل من حكومي إلى خاص (أو العكس)',
    age: 'مواعيد التحويل السنوية غالباً من 1 يوليو حتى منتصف أغسطس عبر الإدارات التعليمية أو منصة المحافظة.',
    steps: [
      'سحب طلب التحويل (4 نسخ) من المدرسة الحالية أو التقديم الإلكتروني بالمحافظة.',
      'الحصول على موافقة المدرسة المحوَّل إليها (حسب الكثافة) ثم موافقة المدرسة الحالية.',
      'اعتماد الطلب من الإدارة التعليمية التابع لها، ونقل ملف الطالب وبيان النجاح.'
    ],
    docs: [
      { label: 'طلب تحويل معتمد من المدرستين والإدارة التعليمية', serviceId: null },
      { label: 'بيان نجاح / قيد معتمد من المدرسة المحوّل منها', serviceId: null },
      { label: 'صورة بطاقة ولي الأمر', serviceId: 'id-card' },
      { label: 'شهادة ميلاد الطالب المميكنة', serviceId: 'birth-cert' }
    ]
  }
]

export default function Schools({ onOpenService }) {
  const [sub, setSub] = useState('wizard')
  const [flowId, setFlowId] = useState(SCHOOL_FLOWS[0].id)
  const [filter, setFilter] = useState('الكل')
  const [region, setRegion] = useState('الكل')
  const [q, setQ] = useState('')
  const [checkedDocs, setCheckedDocs] = useState({})
  const types = ['الكل', 'مدارس النيل', 'المدارس اليابانية', 'مدارس المتفوقين STEM', 'مدارس التكنولوجيا التطبيقية']
  const regions = ['الكل', 'القاهرة', 'الجيزة و6 أكتوبر', 'الإسكندرية', 'الدلتا والقناة', 'الصعيد']

  const curFlow = SCHOOL_FLOWS.find(f => f.id === flowId) || SCHOOL_FLOWS[0]
  const toggleDoc = key => setCheckedDocs(p => ({ ...p, [key]: !p[key] }))

  const list = SCHOOLS.filter(s =>
    (filter === 'الكل' || s.type === filter) && (region === 'الكل' || getGovernorate(s.area + ' ' + s.name) === region) &&
    (!q.trim() || s.name.includes(q.trim()) || s.area.includes(q.trim()) || s.address.includes(q.trim()))
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[['wizard', 'عايز تعمل إيه؟'], ['portals', 'بوابات التقديم'], ['dir', 'دليل المدارس']].map(([k, l]) => (
          <button key={k} onClick={() => setSub(k)} className={'rounded-2xl py-2.5 text-xs font-bold ' + (sub === k ? 'bg-[#168B78] text-white' : 'bg-white shadow-sm dark:bg-[#103238]')}>
            {l}
          </button>
        ))}
      </div>

      {sub === 'wizard' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold"><HelpCircle size={16} className="text-emerald" />اختار حالتك عشان تشوف الشروط والورق المطلوب:</h3>
            <div className="flex flex-wrap gap-1.5">
              {SCHOOL_FLOWS.map(f => (
                <button key={f.id} onClick={() => setFlowId(f.id)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (flowId === f.id ? 'bg-[#168B78] text-white' : 'bg-slate-100 dark:bg-slate-700')}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238] space-y-3">
            <h4 className="font-bold text-sm">{curFlow.label}</h4>
            <p className="rounded-xl bg-emerald/10 p-2.5 text-xs leading-6">{curFlow.age}</p>
            <div>
              <h5 className="mb-1 text-xs font-bold">الخطوات:</h5>
              <ol className="list-decimal space-y-1 pr-4 text-xs leading-6 text-slate-600 dark:text-slate-300">
                {curFlow.steps.map((st, i) => <li key={i}>{st}</li>)}
              </ol>
            </div>
            <div>
              <h5 className="mb-1.5 text-xs font-bold">الأوراق المطلوبة (علّم على اللي معاك):</h5>
              <div className="space-y-1.5">
                {curFlow.docs.map((d, idx) => {
                  const key = `${curFlow.id}_${idx}`, done = !!checkedDocs[key]
                  return (
                    <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-700/50">
                      <button onClick={() => toggleDoc(key)} className="flex items-center gap-2 text-right">
                        {done ? <CheckSquare size={15} className="shrink-0 text-[#168B78]" /> : <Square size={15} className="shrink-0 text-slate-400" />}
                        <span className={done ? 'line-through text-slate-400' : 'font-semibold'}>{d.label}</span>
                      </button>
                      {!done && d.serviceId && onOpenService && (
                        <button onClick={() => onOpenService(d.serviceId)} className="rounded-lg bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-[#168B78] underline dark:text-emerald">
                          أستخرجها منين؟
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {sub === 'portals' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
          <h3 className="mb-3 flex items-center gap-2 font-bold"><GraduationCap size={18} className="text-emerald" />بوابات التقديم الرسمية</h3>
          <div className="space-y-2">
            {SCHOOL_PORTALS.map((p, i) => (
              <a key={i} href={p.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold dark:bg-slate-700/60">
                <span>{p.name}</span>
                <ExternalLink size={15} className="shrink-0 text-emerald" />
              </a>
            ))}
          </div>
        </div>
      )}

      {sub === 'dir' && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
            <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث بالمنطقة أو اسم المدرسة..." className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" />
            <div className="flex flex-wrap gap-2">
              {regions.map(r => (<button key={r} onClick={() => setRegion(r)} className={'rounded-full px-2.5 py-1 text-[11px] font-bold ' + (region === r ? 'bg-[#123F46] text-white dark:bg-[#168B78]' : 'bg-slate-100 text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')}>{r}</button>))}
          </div>
          <div className="flex flex-wrap gap-1.5">{types.map(t => (
                <button key={t} onClick={() => setFilter(t)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (filter === t ? 'bg-[#168B78] text-white' : 'bg-slate-100 dark:bg-slate-700')}>{t}</button>
              ))}
            </div>
          </div>

          {list.map((s, i) => (
            <div key={i} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
              <div className="mb-1 flex items-start justify-between gap-2">
                <h4 className="font-bold">{s.name}</h4>
                <span className="shrink-0 rounded-xl bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-[#168B78] dark:text-emerald">{s.area}</span>
              </div>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{s.address}</p>
              <div className="flex flex-wrap gap-2">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-2 text-xs font-bold text-white"><MapPin size={14} />الموقع</a>
                {s.phone && <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700" dir="ltr"><Phone size={14} />{s.phone}</a>}
                {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold dark:bg-slate-700"><ExternalLink size={14} />الموقع الرسمي</a>}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {SCHOOLS_META.note}<br />المصدر: {SCHOOLS_META.source} · آخر مراجعة: {SCHOOLS_META.verifiedAt}
      </p>
    </div>
  )
}

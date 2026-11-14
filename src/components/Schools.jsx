import { useState } from 'react'
import { ExternalLink, MapPin, Phone, GraduationCap, CheckSquare, Square, ArrowLeftRight } from 'lucide-react'
import { SCHOOLS, SCHOOLS_META, SCHOOL_PORTALS } from '../data/schools'

const ADMISSION_GUIDES = [
  {
    id: 'kg_prim',
    title: 'التقديم لأول مرة (رياض الأطفال والصف الأول الابتدائي)',
    age: 'السن المعتمد: من 4 سنوات لرياض الأطفال (KG1)، ومن 6 سنوات للصف الأول الابتدائي (يُحسب في 1 أكتوبر).',
    steps: [
      'التسجيل الإلكتروني عبر بوابة وزارة التربية والتعليم (emis.gov.eg) خلال فترة التقديم السنوية (غالباً يونيو).',
      'اختيار الرغبات حسب المربع السكني وإيصال المرافق.',
      'متابعة نتيجة التنسيق الإلكتروني والتوجه للمدرسة لتسليم الملف الورقي خلال 15 يوماً من القبول.'
    ],
    docs: [
      { label: 'شهادة ميلاد كمبيوتر حديثة للطفل + صور منها', serviceId: 'birth-cert' },
      { label: 'صورة بطاقة الرقم القومي لولي الأمر (سارية)', serviceId: 'id-card' },
      { label: 'استمارة التقديم الإلكتروني مطبوعة من الموقع', serviceId: null },
      { label: 'إيصال مرافق حديث (كهرباء / مياه / غاز) أو عقد إيجار موثق لإثبات السكن', serviceId: null },
      { label: 'صور شخصية حديثة للطفل + البطاقة الصحية وطوابع التأمين الصحي', serviceId: null }
    ]
  },
  {
    id: 'transfer',
    title: 'إجراءات النقل والتحويل بين المدارس (حكومي / خاص / لغات)',
    age: 'مواعيد التحويل السنوية: غالباً من 1 يوليو حتى منتصف أغسطس عبر الإدارات التعليمية أو المنصة الإلكترونية.',
    steps: [
      'سحب طلب التحويل (4 نسخ) من المدرسة الحالية أو التقديم على منصة التحويل بالمحافظة (مثل القاهرة).',
      'الحصول على موافقة المدرسة المحوَّل إليها (توافر مكان وكثافة الفصل) وموافقة المدرسة الحالية.',
      'اعتماد طلب التحويل من الإدارة التعليمية التابع لها المدرسة الجديدة.',
      'نقل ملف الطالب وبيان النجاح (أو بيان القيد) للمدرسة الجديدة وسداد المصروفات.'
    ],
    docs: [
      { label: 'طلب تحويل معتمد ومختوم من المدرستين والإدارة التعليمية', serviceId: null },
      { label: 'بيان نجاح / قيد من المدرسة المحول منها', serviceId: null },
      { label: 'صورة بطاقة ولي الأمر', serviceId: 'id-card' },
      { label: 'شهادة ميلاد الطالب المميكنة', serviceId: 'birth-cert' }
    ]
  },
  {
    id: 'special',
    title: 'شروط المدارس المتميزة (النيل / اليابانية / STEM)',
    age: 'تشترط اجتياز مقابلة شخصية للطفل/الطالب أو اختبارات قبول إلكترونية.',
    steps: [
      'مدارس النيل: مؤهل جامعي عالٍ لأحد الوالدين على الأقل + مقابلة شخصية + التقديم عبر nes.moe.gov.eg.',
      'المدارس اليابانية: التقديم إلكترونياً عبر ejs4students.moe.gov.eg + مقابلة شخصية + التزام ولي الأمر بساعات تطوع.',
      'مدارس STEM (بعد الإعدادية): مجموع مرتفع في الشهادة الإعدادية واجتياز اختبارات القبول الرسمية.'
    ],
    docs: [
      { label: 'شهادة ميلاد مميكنة حديثة', serviceId: 'birth-cert' },
      { label: 'بطاقة الرقم القومي لولي الأمر', serviceId: 'id-card' },
      { label: 'مؤهل عالٍ موثق لولي الأمر (لمدارس النيل)', serviceId: null }
    ]
  }
]

export default function Schools({ onOpenService }) {
  const [sub, setSub] = useState('guides')
  const [filter, setFilter] = useState('الكل')
  const [q, setQ] = useState('')
  const [checkedDocs, setCheckedDocs] = useState({})
  const types = ['الكل', 'مدارس النيل', 'المصرية اليابانية', 'STEM للمتفوقين']

  const toggleDoc = key => setCheckedDocs(p => ({ ...p, [key]: !p[key] }))

  const list = SCHOOLS.filter(s =>
    (filter === 'الكل' || s.type === filter) &&
    (!q.trim() || s.name.includes(q.trim()) || s.area.includes(q.trim()) || s.address.includes(q.trim()))
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[['guides', 'شروط وإجراءات'], ['portals', 'بوابات التقديم'], ['dir', 'دليل المدارس']].map(([k, l]) => (
          <button key={k} onClick={() => setSub(k)} className={'rounded-2xl py-2.5 text-xs font-bold ' + (sub === k ? 'bg-[#047857] text-white' : 'bg-white shadow-sm dark:bg-slate-800')}>
            {l}
          </button>
        ))}
      </div>

      {sub === 'guides' && (
        <div className="space-y-3">
          {ADMISSION_GUIDES.map(g => (
            <div key={g.id} className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800 space-y-3">
              <h3 className="flex items-center gap-2 font-bold text-sm"><ArrowLeftRight size={16} className="text-emerald" />{g.title}</h3>
              <p className="rounded-xl bg-emerald/10 p-2.5 text-xs leading-6">{g.age}</p>
              <div>
                <h4 className="mb-1 text-xs font-bold">الخطوات:</h4>
                <ol className="list-decimal space-y-1 pr-4 text-xs leading-6 text-slate-600 dark:text-slate-300">
                  {g.steps.map((st, i) => <li key={i}>{st}</li>)}
                </ol>
              </div>
              <div>
                <h4 className="mb-1.5 text-xs font-bold">الأوراق المطلوبة (علّم على اللي معاك):</h4>
                <div className="space-y-1.5">
                  {g.docs.map((d, idx) => {
                    const key = `${g.id}_${idx}`, done = !!checkedDocs[key]
                    return (
                      <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-700/50">
                        <button onClick={() => toggleDoc(key)} className="flex items-center gap-2 text-right">
                          {done ? <CheckSquare size={15} className="shrink-0 text-[#047857]" /> : <Square size={15} className="shrink-0 text-slate-400" />}
                          <span className={done ? 'line-through text-slate-400' : 'font-semibold'}>{d.label}</span>
                        </button>
                        {!done && d.serviceId && onOpenService && (
                          <button onClick={() => onOpenService(d.serviceId)} className="rounded-lg bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-[#047857] underline dark:text-emerald">
                            أستخرجها منين؟
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {sub === 'portals' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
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
          <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
            <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث بالمنطقة أو اسم المدرسة..." className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" />
            <div className="flex flex-wrap gap-2">
              {types.map(t => (
                <button key={t} onClick={() => setFilter(t)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold ' + (filter === t ? 'bg-[#047857] text-white' : 'bg-slate-100 dark:bg-slate-700')}>{t}</button>
              ))}
            </div>
          </div>

          {list.map((s, i) => (
            <div key={i} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
              <div className="mb-1 flex items-start justify-between gap-2">
                <h4 className="font-bold">{s.name}</h4>
                <span className="shrink-0 rounded-xl bg-emerald/15 px-2.5 py-1 text-[11px] font-bold text-[#047857] dark:text-emerald">{s.area}</span>
              </div>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{s.address}</p>
              <div className="flex flex-wrap gap-2">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white"><MapPin size={14} />الموقع</a>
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

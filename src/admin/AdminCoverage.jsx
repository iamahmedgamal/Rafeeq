import { useState } from 'react'

// Read-only, static map of what staff can change from the dashboard vs what needs an app release.
// Hand-maintained from the source tree: it is not a live check and not a guarantee for every field.
export const EDITABLE_COVERAGE = [
  { area: 'الخدمات والأسعار والأوراق', where: 'الأسعار / الرادار / الاستيراد', live: true, note: 'التعديل بيتدمج فوق بيانات التطبيق. حالات الخدمة المتفرعة ليها نص خاص ممكن مايتأثرش.' },
  { area: 'دليل المدارس (القائمة)', where: 'المدارس / الاستيراد', live: true, note: 'القراءة على دفعات 100 سجل. البحث في الدفعات المحمّلة. إزالة السجل السحابي بمراجعة تعارض، مش إخفاء المدرسة من كل المصادر.' },
  { area: 'المواصلات والقطارات والخطوط', where: 'المواصلات', live: true, note: '' },
  { area: 'أدلة العائلة', where: 'العائلة / الرادار', live: true, note: '' },
  { area: 'المنتجات', where: 'المنتجات', live: true, note: '' },
  { area: 'الصلاة والإعدادات', where: 'الإعدادات', live: true, note: '' },
  { area: 'كروت الموقع ورسائل القطارات', where: 'محتوى الموقع', live: true, note: 'سبع كروت وملاحظات القطارات فقط.' },
  { area: 'خطوات الخدمات المتفرعة (variants)', where: '-', live: false, note: 'محتاجة إصدار جديد.' },
  { area: 'أدلة التأشيرات وفحوص السفارات والسفر', where: '-', live: false, note: 'محتاجة إصدار جديد.' },
  { area: 'خطوات دليل المدارس والتقديم', where: 'محتوى الخدمات والأسرة والسفر / المدارس', live: true, note: 'نص السن والخطوات للمسارات الأربعة، وعناوين ونقاط دليل التعليم فقط. الهويات والأوراق وروابط الخدمات وتفاصيل STEM المؤرخة منفصلة، مش قابلة للتعديل هنا.' },
  { area: 'الأماكن والمكاتب (places)', where: '-', live: false, note: 'محتاجة إصدار جديد.' },
  { area: 'عينات القطارات والسوبر جيت', where: '-', live: false, note: 'محتاجة إصدار جديد.' },
  { area: 'مرجع علامات المقاطعة', where: '-', live: false, note: 'محتاجة إصدار جديد.' },
  { area: 'الصفحة الرئيسية للموقع: العنوان والأسئلة والأسعار والتحميل والتذييل', where: '-', live: false, note: 'محتاجة إصدار جديد.' },
]

export default function AdminCoverage() {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-2xl border border-brass/40 bg-brass/10 p-3 text-xs" data-testid="admin-coverage">
      <button type="button" onClick={() => setOpen(o => !o)} className="w-full text-start font-bold text-nile dark:text-brass">
        إيه اللي يتعدل من اللوحة وإيه اللي محتاج إصدار؟ {open ? '▲' : '▼'}
      </button>
      {open && (
        <div className="mt-2 space-y-1.5">
          <p className="opacity-80">قائمة يدوية للقراءة بس، مش فحص حي. مش معناها إن كل حقل في القسم قابل للتعديل.</p>
          {EDITABLE_COVERAGE.map(r => (
            <div key={r.area} className="space-y-1 rounded-xl bg-white/60 p-2 dark:bg-white/5">
              <div className="font-bold">{r.area}</div>
              <span className={'inline-block max-w-full rounded-full px-2 py-0.5 font-bold ' + (r.live ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800')}>{r.live ? 'من اللوحة: ' + r.where : 'إصدار فقط'}</span>
              {r.note && <div className="opacity-75">{r.note}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

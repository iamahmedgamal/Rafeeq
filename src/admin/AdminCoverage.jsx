import { useState } from 'react'
import { adminDir, adminText } from './adminI18n.js'

// Read-only, static map of what staff can change from the dashboard vs what needs an app release.
// Hand-maintained from the source tree: it is not a live check and not a guarantee for every field.
export const EDITABLE_COVERAGE = [
  { area: 'الخدمات والأسعار والأوراق', where: 'الأسعار / الرادار / الاستيراد', live: true, note: 'التعديل بيتدمج فوق بيانات التطبيق. حالات الخدمة المتفرعة ليها نص خاص ممكن مايتأثرش.' },
  { area: 'دليل المدارس (القائمة)', where: 'المدارس / الاستيراد', live: true, note: 'القراءة على دفعات 100 سجل. البحث في الدفعات المحمّلة. إزالة السجل السحابي بمراجعة تعارض، مش إخفاء المدرسة من كل المصادر.' },
  { area: 'المواصلات والقطارات والخطوط', where: 'المواصلات', live: true, note: '' },
  { area: 'المنتجات', where: 'المنتجات', live: true, note: '' },
  { area: 'الصلاة والإعدادات', where: 'الإعدادات', live: true, note: '' },
  { area: 'كروت الموقع ورسائل القطارات', where: 'محتوى الموقع', live: true, note: 'سبع كروت وملاحظات القطارات فقط.' },
  { area: 'خطوات الخدمات المتفرعة (variants)', where: 'محتوى التطبيق', live: true, note: 'نصوص وأوراق وخطوات ولوجستيات للموجود، وإنشاء حالات إضافية بمصدر وتاريخ تحت خدمة موجودة. الإضافات تحتاج نسخة تطبيق تدعمها، مش معنى وجود النموذج إنها منشورة.' },
  { area: 'أدلة التأشيرات وفحوص السفارات والسفر', where: 'محتوى التطبيق', live: true, note: 'حقول الجهات والتواصل والأوراق والخطوات والأهلية والتكلفة النصية للموجود، وإنشاء دولة أو نوع بمصدر وتاريخ. رسوم وفحص الحالة الجديدة غير مؤكدة. الإضافات تحتاج نسخة تدعمها، مش توثيق تلقائي أو اعتماد مركز.' },
  { area: 'خطوات دليل المدارس والتقديم', where: 'محتوى التطبيق / المدارس', live: true, note: 'نص السن والخطوات للمسارات الأربعة، وعناوين ونقاط دليل التعليم فقط. إضافة وتعديل بنود أوراق المسارات الموجودة وتصنيفها وروابط خدماتها بمصدر وتاريخ. تفاصيل STEM المؤرخة منفصلة. الإضافات تحتاج نسخة تدعمها.' },
  { area: 'الأماكن والمكاتب (places)', where: 'محتوى التطبيق', live: true, note: 'عنوان ومواعيد وهاتف ورابط للهويات الموجودة. مش نقل دبوس أو إضافة مكتب تلقائيًا.' },
  { area: 'عينات القطارات والسوبر جيت', where: 'المواصلات والاستيراد', live: true, note: 'النصوص والسجلات السحابية المدعومة. عينات الأسعار الرسمية المؤرخة وهوية المحطات منفصلة، مش تحديث ضمني لكل المواعيد.' },
  { area: 'أرقام الطوارئ، بوابات المدارس، روابط المصريين بالخارج، أسعار اشتراكات المترو', where: 'محتوى التطبيق', live: true, note: 'الاسم والوصف فقط للطوارئ (الرقم ثابت). الروابط HTTPS ومن مواقع رسمية. سعر الاشتراك نص رقمي بالجنيه بمصدر وتاريخ. الإضافات تحتاج نسخة تدعمها. باقي بيانات المترو والخطوط والمحطات إصدار فقط.' },
  { area: 'مرجع علامات المقاطعة', where: 'قائمة المقاطعة', live: true, note: 'شاشة مرجع العلامات مفتوحة في تبويب «قائمة المقاطعة» (Admin.jsx:1451، بصلاحية الإعدادات). تعديل صف بيمر على مراجعة قبل الحفظ، والشاشة بتبدأ من الملفات المنشورة.' },
  { area: 'الصفحة الرئيسية للموقع: العنوان والأسئلة والتحميل والتذييل', where: 'الموقع / الإعدادات / الإصدارات', live: true, note: 'الحقول المعروضة فقط. صفحات الخصوصية والحذف والقوالب المولدة تحتاج نشر ويب، مش APK.' },
]

export default function AdminCoverage({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [open, setOpen] = useState(false)
  return (
    <div dir={adminDir(lang)} className="rounded-2xl border border-brass/40 bg-brass/10 p-3 text-xs" data-testid="admin-coverage">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="min-h-11 w-full text-start font-bold text-nile dark:text-brass">
        {at('إيه اللي يتعدل من اللوحة وإيه اللي محتاج إصدار؟')} {open ? '▲' : '▼'}
      </button>
      {open && (
        <div className="mt-2 space-y-1.5">
          <p className="text-slate-700 dark:text-slate-300">{at('قائمة يدوية للقراءة بس، مش فحص حي. مش معناها إن كل حقل في القسم قابل للتعديل.')}</p>
          {EDITABLE_COVERAGE.map(r => (
            <div key={r.area} className="space-y-1 rounded-xl bg-white/60 p-2 dark:bg-white/5">
              <div className="font-bold">{at(r.area)}</div>
              <span className={'inline-block max-w-full rounded-full px-2 py-0.5 font-bold ' + (r.live ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200')}>{r.live ? at('من اللوحة: {where}',{where:at(r.where)}) : at('إصدار فقط')}</span>
              {r.note && <div className="text-slate-700 dark:text-slate-300">{at(r.note)}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

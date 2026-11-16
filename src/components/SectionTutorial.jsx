import { useEffect, useState } from 'react'
import { HelpCircle, X } from 'lucide-react'

export const SECTION_TUTORIALS = {
  services: {
    title: 'دليل المصالح الحكومية',
    subtitle: 'جهّز ورقك ومشوارك قبل ما تنزل',
    steps: [
      'ابحث باسم المصلحة أو اختار الفئة، وعلّم على الأوراق اللي معاك.',
      'اضغط «ضيف لمشاويري» لتجميع أكتر من مصلحة وحساب إجمالي الرسوم والأوراق الناقصة.',
      'استخدم زر «غرفة المصالح» فوق لو عايز تسأل الناس عن تجربة مكتب معين.'
    ]
  },
  transit: {
    title: 'دليل المواصلات والخطوط',
    subtitle: 'المترو، الترددي BRT، القطار الخفيف، والقطارات',
    steps: [
      'اضغط «أقرب محطة ليا» لتحديد أقرب محطة مترو لموقعك تلقائياً.',
      'اختار محطة البداية والوصول لمعرفة عدد المحطات وسعر ولون التذكرة.',
      'تقدر تضيف خط مواصلات جديد من تبويب «المجتمع» أو تدخل «غرفة المواصلات».'
    ]
  },
  family: {
    title: 'قسم الأسرة والأطفال',
    subtitle: 'تطعيمات، أدوية أوفلاين، ومتابعة النمو',
    steps: [
      'اختار ملف الشخص أو الطفل من فوق (أو أضف طفل جديد — متاح أكثر من طفل مع رفيق برو).',
      'فعّل التذكيرات لتنبيهات مواعيد التطعيمات وجرعات الأدوية حتى بدون إنترنت.',
      'اضغط «غرفة الأسرة بالمجتمع» لتبادل الخبرات مع أولياء الأمور.'
    ]
  },
  worship: {
    title: 'العبادات والمصحف أوفلاين',
    subtitle: 'المصحف، مواقيت الصلاة، المسبحة، والإذاعة',
    steps: [
      'حمّل صفحات المصحف (604 صفحة) للقراءة أوفلاين بوضع ملء الشاشة، واضغط على الصفحة لإظهار التحكم.',
      'اختار محافظتك من 27 محافظة مصرية وظبّط صوت الأذان والتنبيهات من تبويب «حسابي».',
      'استخدم تبويب «المسبحة» المستقل، وتابع أذكارك وصلواتك اليومية وإذاعة القرآن.'
    ]
  },
  community: {
    title: 'مجتمع رفيق والنقاط',
    subtitle: 'اسأل، ساعد غيرك، واكسب رتب وبادجات',
    steps: [
      'عدّل اسمك الظاهر والأفاتار والنوع من تبويب «حسابي» في أي وقت.',
      'اختار الغرفة المناسبة واكتب سؤالك أو تجربتك مباشرة (العنوان اختياري تماماً).',
      'تقدر تحفظ أي بوست بالضغط على علامة الحفظ، وتكسب نقاط من الإعجابات وأفضل إجابة (+20).'
    ]
  },
  abroad: {
    title: 'المصريين بالخارج والسفارات',
    subtitle: 'أسعار الصرف + 20 بعثة دبلوماسية',
    steps: [
      'تابع أسعار الصرف الرسمية وحوّل من الدولار أو الريال للجنيه من الحاسبة في أعلى الصفحة.',
      'ابحث باسم الدولة أو المدينة للوصول لعنوان وأرقام وخدمات السفارة أو القنصلية.',
      'راجع دليل المعاملات القنصلية لمعرفة أوراق تجديد الباسبور والتوكيلات.'
    ]
  },
  schools: {
    title: 'دليل المدارس والمصروفات',
    subtitle: 'تصفية حسب المحافظة والمنطقة والنوع',
    steps: [
      'فلتر المدارس بالمحافظة والمنطقة ونوع التعليم (حكومي، لغات، دولي، أزهري...).',
      'اضغط «أوراق التقديم» داخل أي مدرسة للانتقال مباشرة لمتطلبات التقديم.',
      'المصروفات استرشادية — تواصل مع المدرسة للتأكيد النهائي.'
    ]
  },
  vault: {
    title: 'الخزنة المحلية المشفّرة',
    subtitle: 'مستنداتك على جهازك فقط',
    steps: [
      'احفظ صور البطاقة، الباسبور، أو عقودك محلياً برقم سري أو بصمة الموبايل.',
      'المجاني يدعم مستندين، و«رفيق برو» يفتح الخزنة بلا حدود.',
      'كل الملفات تبقى على جهازك ولا تُرفع لأي سيرفر.'
    ]
  },
  bills: {
    title: 'حاسبة الكهرباء والمياه',
    subtitle: 'حساب الشرائح وفق أحدث تعريفة',
    steps: [
      'ادخل قراءة العداد أو الاستهلاك بالكيلوواط / المتر المكعب.',
      'اعرف الشريحة الحالية والتكلفة التقديرية فوراً قبل صدور الفاتورة.'
    ]
  },
  goals: {
    title: 'الأهداف والالتزامات',
    subtitle: 'خطط لمشاويرك ومدخراتك بوضوح',
    steps: [
      'أضف أهدافك المالية أو الشخصية وحدد التقدم أولاً بأول.',
      'كل بياناتك محفوظة محلياً على جهازك.'
    ]
  },
  emergency: {
    title: 'أرقام الطوارئ السريعة',
    subtitle: 'اتصال مباشر بضغطة واحدة',
    steps: [
      'اضغط على أي رقم (النجدة، الإسعاف، المطافئ، السموم، الكهرباء، الغاز) للاتصال فوراً.'
    ]
  }
}

export default function SectionTutorial({ tab }) {
  const data = SECTION_TUTORIALS[tab]
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!data) { setOpen(false); return }
    try {
      const seen = localStorage.getItem(`rfq_tut_${tab}`) === '1'
      setOpen(!seen)
    } catch {
      setOpen(false)
    }
  }, [tab])

  if (!data) return null

  const dismiss = () => {
    try { localStorage.setItem(`rfq_tut_${tab}`, '1') } catch {}
    setOpen(false)
  }

  if (!open) {
    return (
      <div className="mb-2 flex justify-end">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 rounded-full border border-softgray bg-white px-2.5 py-1 text-[11px] font-bold text-[#168B78] shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21] dark:text-[#BDE5D9]"
        >
          <HelpCircle size={12} />شرح القسم
        </button>
      </div>
    )
  }

  return (
    <div className="mb-3 rounded-3xl border border-[#168B78]/40 bg-[#E5F2EE]/70 p-4 text-right shadow-sm dark:border-[#168B78]/40 dark:bg-[#111C21]">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold text-[#168B78] dark:text-[#BDE5D9]">دليل سريع — {data.title}</p>
          <h3 className="text-sm font-bold text-[#123F46] dark:text-white">{data.subtitle}</h3>
        </div>
        <button onClick={dismiss} aria-label="إغلاق الشرح" className="rounded-lg p-1 text-slate-500 hover:bg-white/60 dark:text-slate-300">
          <X size={15} />
        </button>
      </div>
      <ul className="space-y-1 text-xs leading-6 text-slate-700 dark:text-slate-200">
        {data.steps.map((st, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <span className="mt-1 inline-block h-4 w-4 shrink-0 rounded-full bg-[#168B78] text-center text-[10px] font-bold leading-4 text-white">{i + 1}</span>
            <span>{st}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex justify-end">
        <button onClick={dismiss} className="rounded-xl bg-[#123F46] px-4 py-1.5 text-xs font-bold text-white dark:bg-[#168B78]">
          فهمت، يلا نكمل
        </button>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HelpCircle, X } from 'lucide-react'
import { useModal } from '../utils/useModal'
import { HEALTH_FEATURES } from '../utils/features'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent } from '../utils/appContent'
import { UI_TEXT, uiTextMap } from '../utils/uiText'

// The heading, the summary line and the card label of each guide are dashboard strings (see uiText.js). The
// numbered steps below stay in code: a step that carries a figure, a plan name or a promise must not be rewritable.
const T = key => UI_TEXT[key] || ''
export const SECTION_TUTORIALS = {
  expenses: {
    about: T('tour-expenses-about'),
    title: T('tour-expenses-title'),
    subtitle: T('tour-expenses-subtitle'),
    steps: ['اضغط إضافة، اكتب المبلغ واختار التصنيف.', 'الميزانية والمعاملات والتسجيل بالصوت كلهم في نفس الصفحة.']
  },
  cards: {
    about: T('tour-cards-about'),
    title: T('tour-cards-title'),
    subtitle: T('tour-cards-subtitle'),
    steps: ['اختار بطاقة اليوم أو اتصفح اللي فاتت.', 'احفظها أو ابعتها لحد من زر المشاركة.']
  },
  products: {
    about: T('tour-products-about'),
    title: T('tour-products-title'),
    subtitle: T('tour-products-subtitle'),
    steps: ['اكتب اسم المنتج أو امسح الباركود.', 'هتشوف حالة المقاطعة والبدائل المصرية لو موجودة.']
  },
  services: {
    about: T('tour-services-about'),
    title: T('tour-services-title'),
    subtitle: T('tour-services-subtitle'),
    steps: [
      'ابحث باسم المصلحة أو اختار الفئة، وعلّم على الأوراق اللي معاك.',
      'اضغط «ضيف لمشاويري» لتجميع أكتر من مصلحة وحساب إجمالي الرسوم والأوراق الناقصة.',
      'استخدم زر «اسأل مجرب» فوق لو عايز تسأل الناس عن تجربة مكتب معين.'
    ]
  },
  transit: {
    about: T('tour-transit-about'),
    title: T('tour-transit-title'),
    subtitle: 'المترو والترددي BRT والقطار الخفيف والقطارات',
    steps: [
      'اضغط «أقرب محطة» لتحديد أقرب محطة مترو لموقعك تلقائياً.',
      'اختار محطة البداية والوصول لمعرفة عدد المحطات وسعر ولون التذكرة.',
      'تقدر تضيف خط مواصلات جديد من تبويب «اسأل مجرب» أو تدخل «غرفة المواصلات».'
    ]
  },
  ...(HEALTH_FEATURES ? {
  family: {
    about: T('tour-family-about'),
    title: T('tour-family-title'),
    subtitle: T('tour-family-subtitle'),
    steps: [
      'اختار ملف الشخص أو الطفل من فوق (أو أضف طفل جديد — متاح أكثر من طفل مع رفيق برو).',
      'فعّل التذكيرات لتنبيهات مواعيد التطعيمات وجرعات الأدوية حتى بدون إنترنت.',
      'اضغط غرفة «بيتك وأسرتك» في «اسأل مجرب» لتبادل الخبرات مع أولياء الأمور.'
    ]
  }
  } : {}),
  worship: {
    about: T('tour-worship-about'),
    title: T('tour-worship-title'),
    subtitle: T('tour-worship-subtitle'),
    steps: [
      'حمّل صفحات المصحف (604 صفحة) للقراءة أوفلاين بوضع ملء الشاشة، واضغط على الصفحة لإظهار التحكم.',
      'اختار محافظتك من 27 محافظة مصرية وظبّط صوت الأذان والتنبيهات من تبويب «حسابي».',
      'استخدم تبويب «المسبحة» المستقل، وتابع أذكارك وصلواتك اليومية وإذاعة القرآن.'
    ]
  },
  community: {
    about: T('tour-community-about'),
    title: T('tour-community-title'),
    subtitle: T('tour-community-subtitle'),
    steps: [
      'عدّل اسمك الظاهر والأفاتار والنوع من تبويب «حسابي» في أي وقت.',
      'اختار الغرفة المناسبة واكتب سؤالك أو تجربتك مباشرة (العنوان اختياري تماماً).',
      'تقدر تحفظ أي بوست بالضغط على علامة الحفظ، وتكسب نقاط من الإعجابات وأفضل إجابة (+20).'
    ]
  },
  abroad: {
    about: T('tour-abroad-about'),
    title: T('tour-abroad-title'),
    subtitle: T('tour-abroad-subtitle'),
    steps: [
      'تابع أسعار الصرف الرسمية وحوّل من الدولار أو الريال للجنيه من الحاسبة في أعلى الصفحة.',
      'ابحث باسم الدولة أو المدينة للوصول لعنوان وأرقام وخدمات السفارة أو القنصلية.',
      'راجع دليل المعاملات القنصلية لمعرفة أوراق تجديد الباسبور والتوكيلات.'
    ]
  },
  schools: {
    about: T('tour-schools-about'),
    title: T('tour-schools-title'),
    subtitle: T('tour-schools-subtitle'),
    steps: [
      'فلتر المدارس بالمحافظة والمنطقة ونوع التعليم (حكومي، لغات، دولي، أزهري...).',
      'اضغط «شروط التقديم والأوراق» داخل أي مدرسة للانتقال مباشرة لمتطلبات التقديم.',
      'المصروفات استرشادية — تواصل مع المدرسة للتأكيد النهائي.'
    ]
  },
  vault: {
    about: T('tour-vault-about'),
    title: T('tour-vault-title'),
    subtitle: 'مستنداتك على جهازك فقط',
    steps: [
      'احفظ صور البطاقة، الباسبور، أو عقودك محلياً برقم سري أو بصمة الموبايل.',
      (HEALTH_FEATURES?'عدد المستندات ومساحة الخزنة حسب الباقة. بعد انتهاء Pro تقدر تنزّل أو تحذف أي مستند محفوظ.':'عدد المستندات ومساحة الخزنة حسب الباقة. بعد انتهاء الاشتراك تقدر تنزّل أو تحذف أي مستند محفوظ.'),
      'كل الملفات تبقى على جهازك. لو فعّلت النسخة السحابية المشفّرة بنفسك، بتترفع مشفّرة على حسابك.'
    ]
  },
  bills: {
    about: T('tour-bills-about'),
    title: T('tour-bills-title'),
    subtitle: 'حساب الشرائح وفق أحدث تعريفة',
    steps: [
      'ادخل قراءة العداد أو الاستهلاك بالكيلوواط / المتر المكعب.',
      'اعرف الشريحة الحالية والتكلفة التقديرية فوراً قبل صدور الفاتورة.'
    ]
  },
  goals: {
    title: T('tour-goals-title'),
    subtitle: T('tour-goals-subtitle'),
    steps: [
      'أضف أهدافك المالية أو الشخصية وحدد التقدم أولاً بأول.',
      'كل بياناتك محفوظة محلياً على جهازك.'
    ]
  },
  emergency: {
    about: T('tour-emergency-about'),
    title: T('tour-emergency-title'),
    subtitle: T('tour-emergency-subtitle'),
    steps: [
      'اضغط على أي رقم (النجدة، الإسعاف، المطافئ، السموم، الكهرباء، الغاز) للاتصال فوراً.'
    ]
  }
}

export const hasTutorial = tab => !!SECTION_TUTORIALS[tab]

// The guide opens automatically on the first visit to a section, and again whenever the
// help button in the app bar is pressed (openSignal changes). No in-page button any more.
let suppressNextOpen = false

export default function SectionTutorial({ tab, openSignal = 0 }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  const base = SECTION_TUTORIALS[tab]
  // Only the fields this section actually carries are resolved, so a section without an about line keeps not having one.
  const data = base && { ...base, ...Object.fromEntries(['about', 'title', 'subtitle'].filter(f => base[f] !== undefined).map(f => [f, tx(`tour-${tab}-${f}`)])) }
  const [open, setOpen] = useState(false)
  // One gesture, one outcome (main, 9 Dec): a tap on a tab that dismissed the guide must not also open the next
  // section's guide. The sheet unmounts when the tab changes, so the flag has to outlive the component: it is set
  // on unmount while the guide was still open, read once by the next section, and cleared there. It therefore
  // covers exactly that one navigation; a later visit still shows the guide, because the twice-only rule is
  // untouched.
  const openRef = useRef(false)
  openRef.current = open
  useEffect(() => () => { if (openRef.current) suppressNextOpen = true }, [])

  // Two shows at most (main, 9 Dec): the first visit shows the guide, and leaving the section by tapping a tab
  // is a trip somewhere else, not a refusal, so it shows once more the next time they come back. Leaving the
  // same way a second time is their answer and it never returns. «فهمت» or the X mean they read it: done at once.
  // 0 = never shown, 1 = shown once and left by leaving, 2 = done.
  const seenKey = `rfq_tut_${tab}`
  useEffect(() => {
    if (!data) { suppressNextOpen = false; setOpen(false); return }
    let st = 2
    try { st = Number(localStorage.getItem(seenKey) || '0') } catch {}
    // A guide that was suppressed by the tab tap was not shown, so it must not be counted as shown: the writes
    // happen only when the guide actually opens.
    const suppressed = suppressNextOpen
    suppressNextOpen = false
    const show = st < 2 && !suppressed
    setOpen(show)
    try { if (show && st === 0) localStorage.setItem(seenKey, '1'); else if (show && st === 1) localStorage.setItem(seenKey, '2') } catch {}
  }, [tab])

  useEffect(() => { if (openSignal && data) setOpen(true) }, [openSignal])

  const dismiss = () => {
    try { localStorage.setItem(seenKey, '2') } catch {}
    setOpen(false)
  }

  // The tab bar stays live under the sheet: a person reaching for another section must not have their tap land on
  // «فهمت». So the sheet stops above the bar, and it gives up the Tab trap with it.
  const panelRef = useModal(!!data && open, dismiss, { liveBottom: true })
  const [barH, setBarH] = useState(0)
  useEffect(() => {
    if (!open) return
    const bar = typeof document !== 'undefined' ? document.querySelector('.rf-tabbar') : null
    setBarH(bar ? Math.round(bar.getBoundingClientRect().height) : 0)
  }, [open])

  if (!data || !open) return null

  const modal = (
    <div className="fixed inset-x-0 top-0 z-[90] flex items-end justify-center bg-black/55 sm:items-center sm:p-4" style={{ bottom: barH }} onClick={dismiss} role="dialog" aria-label={data.title}>
      <div ref={panelRef} tabIndex={-1} onClick={e=>e.stopPropagation()} className="rf-sheet-surface rf-dialog-panel rf-sheet-up max-h-[55vh] overflow-y-auto w-full max-w-md rounded-t-[26px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-3 sm:rounded-[26px] dark:bg-night-line dark:shadow-2xl dark:ring-1 dark:ring-white/10">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line dark:bg-night-line" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-nile dark:text-white">{data.title}</h2>
            <p className="mt-1 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{data.subtitle}</p>
          </div>
          <button type="button" onClick={dismiss} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper text-slate-600 dark:bg-night dark:text-slate-200" aria-label="إغلاق"><X size={18} /></button>
        </div>
        <ol className="space-y-3 text-[13px] leading-6 text-ink dark:text-slate-200">
          {data.steps.map((s, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mint-wash text-xs font-bold text-brand dark:bg-brand/20">{idx + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={dismiss} className="mt-5 w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white">فهمت</button>
      </div>
    </div>
  )
  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal
}
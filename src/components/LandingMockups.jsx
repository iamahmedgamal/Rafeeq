import { useState } from 'react'
import { Award, Bell, Globe, Landmark, MessageSquare, ThumbsUp, Train } from 'lucide-react'
import AvatarSvg from './AvatarSvg'

const SCREENS = [
  { id: 'home', label: 'الرئيسية والصلاة', enLabel: 'Home & Prayer' },
  { id: 'community', label: 'مجتمع رفيق', enLabel: 'Community' },
  { id: 'transit', label: 'المترو والمواصلات', enLabel: 'Metro & Transit' },
  { id: 'abroad', label: 'السفارات والصرف', enLabel: 'Abroad & Rates' }
]

export default function LandingMockups({ isEn = false }) {
  const [active, setActive] = useState('home')

  return (
    <div className="mt-8 rounded-[28px] border border-softgray bg-white p-5 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
      <div className="mb-4 text-center">
        <h2 className="text-base font-extrabold text-[#123F46] dark:text-white">
          {isEn ? 'Interactive App Screens' : 'معاينة حية لشاشات التطبيق'}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {isEn ? 'Switch between screens to preview the real v1.1.0 experience' : 'بدّل بين الشاشات لتجربة تصميم رفيق v1.1.0 من الداخل'}
        </p>
      </div>

      <div className="mb-5 flex flex-wrap justify-center gap-1.5">
        {SCREENS.map(s => (
          <button
            key={s.id}
            onClick={() => setActive(s.id)}
            className={
              'rounded-2xl px-3.5 py-2 text-xs font-bold transition ' +
              (active === s.id
                ? 'bg-[#123F46] text-white dark:bg-[#168B78]'
                : 'bg-[#F7F8F4] text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')
            }
          >
            {isEn ? s.enLabel : s.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[300px] rounded-[36px] border-[6px] border-[#123F46] bg-[#F7F8F4] p-3 shadow-xl dark:border-[#1E4D54] dark:bg-[#0B2529]">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-[#123F46]/30 dark:bg-white/20" />

        {active === 'home' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="grid h-7 w-7 place-items-center rounded-xl bg-[#123F46] text-xs font-extrabold text-white">R</div>
                <span className="text-xs font-extrabold text-[#123F46] dark:text-white">رفيق</span>
                <span className="rounded-full bg-[#123F46] px-1.5 py-0.5 text-[8px] font-bold text-[#F4B942]">رفيق برو</span>
              </div>
              <Bell size={14} className="text-[#168B78]" />
            </div>
            <div className="rounded-2xl bg-white p-2.5 shadow-sm dark:bg-[#103238] space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span>الصلاة القادمة: <span className="text-[#168B78]">العصر (02:48)</span></span>
                <span className="text-slate-400">باقي 1 س و 12 د</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0B2529]">
                <div className="h-full w-3/4 rounded-full bg-[#168B78]" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[['المصالح الحكومية', '21 خدمة'], ['المواصلات', 'مترو و BRT'], ['الأسرة والأطفال', 'تطعيمات وأدوية'], ['العبادات', 'المصحف أوفلاين']].map(([t, d]) => (
                <div key={t} className="rounded-2xl bg-white p-2.5 shadow-sm dark:bg-[#103238]">
                  <Landmark size={14} className="mb-1 text-[#168B78]" />
                  <p className="text-[11px] font-bold text-[#123F46] dark:text-white">{t}</p>
                  <p className="text-[9px] text-slate-400">{d}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {active === 'community' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between rounded-2xl bg-white p-2.5 shadow-sm dark:bg-[#103238]">
              <div className="flex items-center gap-2">
                <AvatarSvg avatarId="av_3" isPro={true} size="sm" />
                <div>
                  <p className="text-[11px] font-bold">أحمد جمال <span className="rounded bg-[#123F46] px-1 text-[8px] text-[#F4B942]">PRO</span></p>
                  <p className="text-[9px] text-[#168B78] font-bold">خبير رفيق · 245 نقطة</p>
                </div>
              </div>
              <Award size={15} className="text-[#F4B942]" />
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-sm dark:bg-[#103238] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[9px] font-bold text-[#168B78]">تجربة ناجحة</span>
                <span className="text-[9px] text-slate-400">المصالح الحكومية</span>
              </div>
              <p className="text-[11px] font-bold">تجديد البطاقة في العباسية خلص في 20 دقيقة</p>
              <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#168B78] px-2 py-0.5 text-white"><ThumbsUp size={10} />18</span>
                <span className="inline-flex items-center gap-1"><MessageSquare size={10} />6 تعليقات</span>
              </div>
            </div>
          </div>
        )}

        {active === 'transit' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between text-xs font-bold text-[#123F46] dark:text-white">
              <span className="flex items-center gap-1"><Train size={14} className="text-[#168B78]" />مسار المترو البصري</span>
              <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] text-[#168B78]">تذكرة خضراء · 10 ج</span>
            </div>
            <div className="space-y-2 rounded-2xl bg-white p-3 text-[11px] shadow-sm dark:bg-[#103238]">
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#168B78]" /><span className="font-bold">عدلي منصور (الخط الثالث)</span></div>
              <div className="mr-1 h-3 w-0.5 bg-[#168B78]" />
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /><span className="font-bold">العتبة (محطة تبديل)</span></div>
              <div className="mr-1 h-3 w-0.5 bg-red-600" />
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-600" /><span className="font-bold">السادات (الخط الأول/الثاني)</span></div>
            </div>
          </div>
        )}

        {active === 'abroad' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between text-xs font-bold text-[#123F46] dark:text-white">
              <span className="flex items-center gap-1"><Globe size={14} className="text-[#168B78]" />المصريين بالخارج</span>
              <span className="text-[10px] text-[#168B78]">20 بعثة دبلوماسية</span>
            </div>
            <div className="rounded-2xl bg-white p-2.5 text-[10px] shadow-sm dark:bg-[#103238] space-y-1.5">
              <div className="flex justify-between font-bold"><span>الدولار الأمريكي (USD)</span><span className="text-[#168B78]" dir="ltr">~49.5 EGP</span></div>
              <div className="flex justify-between"><span>الريال السعودي (SAR)</span><span className="text-[#168B78]" dir="ltr">~13.2 EGP</span></div>
              <div className="border-t border-softgray pt-1.5 dark:border-[#1E4D54]">
                <p className="font-bold">قنصلية مصر في الرياض</p>
                <p className="text-[9px] text-slate-400">تجديد باسبور · توكيلات · شهادات ميلاد</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

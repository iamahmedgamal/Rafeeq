import { APP_VERSION } from '../utils/updater'
import { useState } from 'react'
import { Award, Bell, BookOpen, Globe, Landmark, MessageSquare, ShieldCheck, Sparkles, Thermometer, ThumbsUp, Train, Volume2 } from 'lucide-react'
import AvatarSvg from './AvatarSvg'

const SCREENS = [
  { id: 'home', label: 'الرئيسية الذكية (Bento)', enLabel: 'Smart Bento Home' },
  { id: 'transit', label: 'المترو والترددي والقطارات', enLabel: 'Metro, BRT & Rail' },
  { id: 'mushaf', label: 'مصحف المدينة والتفسير', enLabel: 'Mushaf & Tafsir' },
  { id: 'family', label: 'سجل حرارة وأدوية الطفل', enLabel: 'Child Health & Fever' },
  { id: 'community', label: 'مجتمع اسأل مجرّب', enLabel: 'Community Hub' },
  { id: 'abroad', label: 'السفارات والعملات', enLabel: 'Abroad & FX' }
]

export default function LandingMockups({ isEn = false }) {
  const [active, setActive] = useState('home')

  return (
    <div className="mt-8 rounded-[28px] border border-line bg-white p-5 shadow-sm dark:border-night-line dark:bg-night-2">
      <div className="mb-4 text-center">
        <span className="inline-flex items-center gap-1 rounded-full bg-mint-wash px-3 py-0.5 text-[11px] font-extrabold text-brand dark:bg-brand/20 dark:text-mint">
          <Sparkles size={12} /> {isEn ? `Interactive v${APP_VERSION} Tour` : `معاينة تفاعلية حية لإصدار v${APP_VERSION}`}
        </span>
        <h2 className="mt-1.5 text-base font-extrabold text-nile dark:text-white">
          {isEn ? 'Interactive App Screens — 6 Core Super-App Experiences' : 'تصفّح شاشات رفيق الـ 6 الحقيقية من الداخل'}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {isEn ? `Switch between screens to preview the real v${APP_VERSION} experience` : `بدّل بين الشاشات لتجربة تصميم رفيق v${APP_VERSION} المحدث بنظام Bento Grid`}
        </p>
      </div>

      <div className="mb-5 flex flex-wrap justify-center gap-1.5">
        {SCREENS.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActive(s.id)}
            className={
              'rounded-2xl px-3.5 py-2 text-xs font-bold transition ' +
              (active === s.id
                ? 'bg-nile text-white shadow-sm dark:bg-brand'
                : 'bg-paper text-slate-600 hover:bg-mint-wash/50 dark:bg-night dark:text-slate-300')
            }
          >
            {isEn ? s.enLabel : s.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[330px] rounded-[38px] border-[7px] border-nile bg-paper p-3.5 shadow-xl dark:border-night-line dark:bg-night">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-nile/30 dark:bg-white/20" />

        {active === 'home' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="grid h-7 w-7 place-items-center rounded-xl bg-nile text-xs font-extrabold text-white">R</div>
                <span className="text-xs font-extrabold text-nile dark:text-white">رفيق</span>
                <span className="rounded-full bg-nile px-1.5 py-0.5 text-[8px] font-bold text-brass">رفيق برو</span>
              </div>
              <Bell size={14} className="text-brand" />
            </div>
            <div className="rounded-2xl bg-nile p-3 text-white space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/80">الصلاة القادمة: <strong className="text-brass">العصر (02:48)</strong></span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px]">القاهرة 22°C</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-3/4 rounded-full bg-brass" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['ورد المصحف', 'صفحة 293 · الكهف', 'bg-mint-wash/60 dark:bg-night-2'],
                ['المسار المحفوظ', 'عدلي منصور ← السادات', 'bg-mint-wash/60 dark:bg-night-2'],
                ['خلص ورقك', '29+ خدمة حكومية', 'bg-white dark:bg-night-2'],
                ['بيتك وأسرتك', 'حرارة · أدوية · تطعيمات', 'bg-white dark:bg-night-2']
              ].map(([t, d, cls]) => (
                <div key={t} className={`rounded-2xl border border-line p-2.5 shadow-sm dark:border-night-line ${cls}`}>
                  <p className="text-[11px] font-extrabold text-nile dark:text-white">{t}</p>
                  <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">{d}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {active === 'transit' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between text-xs font-bold text-nile dark:text-white">
              <span className="flex items-center gap-1"><Train size={14} className="text-brand" />مقارنة المسارات الذكية</span>
              <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] text-brand">تذكرة · 10 ج</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-center text-[9px]">
              <div className="rounded-xl bg-mint-wash p-1.5 font-bold text-brand dark:bg-night-2">⚡ الأسرع: 32 د</div>
              <div className="rounded-xl bg-white p-1.5 font-bold text-nile dark:bg-night-2 dark:text-white">💰 الأوفر: 10 ج</div>
              <div className="rounded-xl bg-white p-1.5 font-bold text-amber-700 dark:bg-night-2 dark:text-brass">🚶 1 تبديل</div>
            </div>
            <div className="space-y-2 rounded-2xl bg-white p-3 text-[11px] shadow-sm dark:bg-night-2">
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-brand" /><span className="font-bold">عدلي منصور (الخط الثالث + LRT)</span></div>
              <div className="mr-1 h-3 w-0.5 bg-brand" />
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /><span className="font-bold">العتبة (محطة تبديل)</span></div>
              <div className="mr-1 h-3 w-0.5 bg-rose-600" />
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-rose-600" /><span className="font-bold">السادات (الخط الأول والثاني)</span></div>
            </div>
          </div>
        )}

        {active === 'mushaf' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between text-xs font-bold text-nile dark:text-white">
              <span className="flex items-center gap-1"><BookOpen size={14} className="text-brand" />مصحف المدينة (أوفلاين)</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] text-amber-900">وضع ورقي Sepia</span>
            </div>
            <div className="rounded-2xl border border-amber-300/60 bg-[#F5E9D3] p-3 text-center text-[#1B1712] space-y-1.5">
              <p className="text-[10px] font-bold text-[#78350F]">سورة الكهف · الجزء الخامس عشر · ص 293</p>
              <p className="text-xs font-extrabold leading-6">﴿ الْحَمْدُ لِلَّهِ الَّذِي أَنزَلَ عَلَىٰ عَبْدِهِ الْكِتَابَ وَلَمْ يَجْعَل لَّهُ عِوَجًا ﴾</p>
              <p className="text-[9px] text-[#5C4028]">التفسير الميسر: الثناء على الله الذي أنزل القرآن على رسوله محمد ﷺ مستقيماً لا التواء فيه.</p>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[10px] font-bold dark:bg-night-2">
              <span className="flex items-center gap-1 text-brand"><Volume2 size={12} />الحصري (تلاوة الآية)</span>
              <span className="text-slate-400">ختمة 30 يوماً: 20 ص/يوم</span>
            </div>
          </div>
        )}

        {active === 'family' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between text-xs font-bold text-nile dark:text-white">
              <span className="flex items-center gap-1"><Thermometer size={14} className="text-rose-500" />سجل الحرارة والأدوية الموحد</span>
              <span className="rounded-full bg-mint-wash px-2 py-0.5 text-[9px] text-brand">محلي وآمن</span>
            </div>
            <div className="rounded-2xl bg-white p-2.5 text-[10px] shadow-sm dark:bg-night-2 space-y-1.5">
              <div className="flex items-center justify-between border-b border-line pb-1.5 dark:border-night-line">
                <span className="font-bold text-rose-600">🌡️ قياس حرارة: 38.1°C</span>
                <span className="text-slate-400">تذكير فحص بعد 4 س</span>
              </div>
              <div className="flex items-center justify-between border-b border-line pb-1.5 dark:border-night-line">
                <span className="font-bold text-brand">💊 سيتال شراب (5 مل)</span>
                <span className="text-slate-400">د. أحمد · نزلة برد</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald">☀️ فيتامين د (فيدروب 4 نقط)</span>
                <span className="rounded bg-mint-wash px-1.5 py-0.5 text-[8px] font-bold text-brand">مستمر يومياً</span>
              </div>
            </div>
          </div>
        )}

        {active === 'community' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between rounded-2xl bg-white p-2.5 shadow-sm dark:bg-night-2">
              <div className="flex items-center gap-2">
                <AvatarSvg avatarId="av_3" isPro={true} size="sm" />
                <div>
                  <p className="text-[11px] font-bold">أحمد جمال <span className="rounded bg-nile px-1 text-[8px] text-brass">PRO</span></p>
                  <p className="text-[9px] text-brand font-bold">خبير رفيق · 245 نقطة</p>
                </div>
              </div>
              <Award size={15} className="text-brass" />
            </div>
            <div className="rounded-2xl bg-white p-3 shadow-sm dark:bg-night-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[9px] font-bold text-brand">تجربة ناجحة ✓</span>
                <span className="text-[9px] text-slate-400">غرفة المصالح الحكومية</span>
              </div>
              <p className="text-[11px] font-bold">تجديد البطاقة في سجل مدني سيتي ستارز المميز خلص في 20 دقيقة</p>
              <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1 rounded-lg bg-brand px-2 py-0.5 text-white"><ThumbsUp size={10} />18</span>
                <span className="inline-flex items-center gap-1"><MessageSquare size={10} />6 تعليقات</span>
              </div>
            </div>
          </div>
        )}

        {active === 'abroad' && (
          <div className="space-y-2.5 text-right">
            <div className="flex items-center justify-between text-xs font-bold text-nile dark:text-white">
              <span className="flex items-center gap-1"><Globe size={14} className="text-brand" />المصريين بالخارج والعملات</span>
              <span className="text-[10px] text-brand">20 سفارة وقنصلية</span>
            </div>
            <div className="rounded-2xl bg-white p-2.5 text-[10px] shadow-sm dark:bg-night-2 space-y-1.5">
              <div className="flex justify-between font-bold"><span>الدولار الأمريكي (USD)</span><span className="text-brand" dir="ltr">~49.5 EGP</span></div>
              <div className="flex justify-between"><span>الريال السعودي (SAR)</span><span className="text-brand" dir="ltr">~13.2 EGP</span></div>
              <div className="border-t border-softgray pt-1.5 dark:border-night-line">
                <p className="font-bold">قنصلية مصر العامة في الرياض وجدة</p>
                <p className="text-[9px] text-slate-400">تجديد جواز السفر · التوكيلات · شهادة التحركات</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

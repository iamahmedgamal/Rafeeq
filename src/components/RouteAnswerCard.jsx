import { englishUiText } from '../utils/englishUiText.js'
import { getSavedLang } from '../utils/i18nData'
// كارت جواب «منين لفين» في البحث. بيعرض نفس اللي answerRouteQuery رجّعه:
// جملة واحدة بالعامية، وتحتها الأضلاع، والمجموع، والبديل، والافتراض، واللي مش عارفينه.
import { Bus, Footprints, MapPin, Train } from 'lucide-react'
import { METRO_LINE_STYLE } from '../utils/metroPresentation'
import { arabicCount, MINUTE_COUNT } from '../utils/arabicCount'

const MODE_ICON = { metro: Train, brt: Bus, lrt: Train, monorail: Train, train: Train, bus: Bus, microbus: Bus, walk: Footprints }

const MODE_NAME = {
  metro: 'مترو', brt: 'أتوبيس ترددي', lrt: 'قطار LRT', monorail: 'مونوريل',
  train: 'قطار', bus: 'أتوبيس', microbus: 'ميكروباص', walk: 'مشي'
}

// لون الخط من METRO_LINE_STYLE اللي التطبيق بيستخدمه أصلًا، مش لوحة ألوان جديدة.
// لو الخط مش في الجدول، ما بنحطش نقطة ملونة خالص.
const lineColor = leg => (leg.mode === 'metro' ? METRO_LINE_STYLE[leg.line]?.color : null)

// الأرقام لاتينية دايمًا، والزمن اللي مش في البيانات بيتكتب «مش معروف» مش رقم.
const minutesText = minutes => {
  if (!Number.isFinite(minutes)) return 'مش معروف'
  const n = Math.max(1, Math.round(minutes))
  return arabicCount(n, MINUTE_COUNT)
}

// نفس صيغة العملة اللي التطبيق بيستخدمها في باقي الشاشات: «ج.م».
const moneyText = fare => (Number.isFinite(fare) ? `${fare} ج.م` : 'الأجرة مش منشورة')

export default function RouteAnswerCard({ answer, onPickCandidate }) {
  if (!answer) return null
  const legs = Array.isArray(answer.legs) ? answer.legs : []
  const candidates = Array.isArray(answer.candidates) ? answer.candidates : []
  const unknowns = Array.isArray(answer.unknowns) ? answer.unknowns : []
  const alternatives = Array.isArray(answer.alternatives) ? answer.alternatives : []
  // سطر المجموع بيظهر مع أي مسار: لو الزمن أو الأجرة مش في البيانات، بيتقال مش معروف
  // بدل ما السطر يختفي وتبقى الأرقام في الجملة بس.
  const hasTotal = legs.length > 0
  return <section dir={getSavedLang() === 'en' ? 'ltr' : 'rtl'} aria-label={englishUiText("مسار من مكان لمكان")}
    className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2">
    <p className="text-sm font-semibold leading-7">{answer.sentence}</p>

    {!!legs.length && <ol className="mt-2 space-y-1">
      {legs.map((leg, i) => {
        const Icon = MODE_ICON[leg.mode] || MapPin
        const color = lineColor(leg)
        const name = leg.mode === 'metro' ? (METRO_LINE_STYLE[leg.line]?.label || MODE_NAME.metro) : (MODE_NAME[leg.mode] || leg.mode)
        return <li key={i} className="flex items-start gap-2 text-[13px] leading-6 text-slate-700 dark:text-slate-200">
          {color
            ? <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            : <Icon size={15} aria-hidden="true" className="mt-1 shrink-0 text-brand dark:text-mint" />}
          <span className="min-w-0 break-words">
            <span className="font-bold">{name}</span>
            {' · '}{leg.from} ← {leg.to}
            {' · '}{minutesText(leg.minutes)}
            {leg.certainty === 'suggestion' && <span className="text-slate-500 dark:text-slate-400">{" "}{englishUiText("· اقتراح مش ميعاد")}</span>}
          </span>
        </li>
      })}
    </ol>}

    {hasTotal && <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-[13px] font-extrabold dark:border-night-line">
      <span>{englishUiText("المجموع")}</span>
      <span>{Number.isFinite(answer.totalMinutes) ? minutesText(answer.totalMinutes) : 'الزمن مش معروف'} · {Number.isFinite(answer.totalFare) ? moneyText(answer.totalFare) : 'الأجرة مش معروفة'}</span>
    </div>}

    {!!alternatives.length && <ul className="mt-2 space-y-1">
      {alternatives.map((alt, i) => <li key={i} className="flex items-start gap-2 text-[12px] leading-6 text-slate-600 dark:text-slate-300">
        <Bus size={14} aria-hidden="true" className="mt-1 shrink-0 text-slate-400" />
        <span className="min-w-0 break-words">{" "}{englishUiText("بديل ·")}{" "}<span className="font-bold">{alt.line}</span>{alt.from ? ` · ${alt.from} ← ${alt.to}` : ''}
          {Number.isFinite(alt.fare)
            ? <>{' · '}{moneyText(alt.fare)}{alt.scheduleKnown === false && ' · مفيش مواعيد منشورة'}</>
            : <>{' · '}{alt.scheduleKnown === false ? 'مفيش أجرة ولا مواعيد منشورة' : 'الأجرة مش منشورة'}</>}
        </span>
      </li>)}
    </ul>}

    {answer.assumption && <p className="mt-2 text-[12px] leading-6 text-slate-600 dark:text-slate-300">
      <span className="font-extrabold">{englishUiText("افترضنا")}</span> · {answer.assumption}
    </p>}

    {!!candidates.length && <div className="mt-2 flex flex-wrap gap-1.5">
      {candidates.map(c => <button key={c.name} type="button" onClick={() => onPickCandidate?.(c.name)}
        className="min-h-9 rounded-xl border border-line px-2.5 text-xs font-bold hover:bg-paper dark:border-night-line dark:hover:bg-night">
        {c.name}
      </button>)}
    </div>}

    {/* اسم ينفع أكتر من حاجة مش «مش عارف»: إحنا عارفين المكانين، بس محتاجين اختيار.
        فالسطر بيتقال تحت الأزرار كنبرة عادية، مش في الصندوق الكهرماني. */}
    {!!unknowns.length && answer.status === 'ambiguous' && <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
      {unknowns.join(' ')}
    </p>}

    {!!unknowns.length && answer.status !== 'ambiguous' && <div className="mt-2 rounded-xl bg-amber-50 p-2 dark:bg-amber-950/40">
      <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">{englishUiText("مش عارف")}</p>
      <ul className="mt-0.5 list-inside list-disc text-xs leading-5 text-amber-900 dark:text-amber-200">
        {unknowns.map(text => <li key={text}>{text}</li>)}
      </ul>
    </div>}
  </section>
}

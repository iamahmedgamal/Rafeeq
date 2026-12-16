import {resolveLocationDisplay,locationFootnote} from '../utils/coordQuality'
import {trEn} from '../utils/i18nContent'

const TONES={
 ok:'bg-emerald/10 text-emerald-800 border-emerald/30 dark:text-emerald-200',
 // Unofficial is a repeated status, not an alarm: mint wash, teal edge, nile text.
 // Gold stays reserved for the next prayer and its progress bar (2026-12-17).
 warn:'bg-mint-wash text-nile border-brand dark:text-white dark:border-brand-light',
 info:'bg-sky-50 text-sky-900 border-sky-300 dark:bg-sky-950/40 dark:text-sky-200',
 muted:'bg-slate-100 text-slate-600 border-slate-300 dark:bg-night-2 dark:text-slate-300'
}

// شارة صغيرة + سطر شرح. المستخدم لازم يفهم الفرق من غير ما يقرا كود.
export default function PlaceLocationQuality({place,areaLabel,lang='ar',showHint=true,testId}){
 const display=resolveLocationDisplay(place)
 const badge=display.badge
 return <div data-testid={testId||'place-location-quality'} data-quality={badge.key} className="flex flex-wrap items-center gap-1.5">
   <span aria-label={trEn(badge.label,lang)} title={trEn(badge.hint,lang)}
     className={'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold '+(TONES[badge.tone]||TONES.muted)}>
     <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current"/>
     {trEn(badge.label,lang)}
   </span>
   {showHint&&<span className="text-xs text-slate-500 dark:text-slate-400">{trEn(badge.hint,lang)}</span>}
   {!display.hasCoordinate&&areaLabel?<span className="text-xs text-slate-600 dark:text-slate-300">{trEn('المحافظة/المنطقة:',lang)} {areaLabel}</span>:null}
 </div>
}

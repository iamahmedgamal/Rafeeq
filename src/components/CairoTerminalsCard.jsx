import { useEffect, useMemo, useState } from 'react'
import { MapPin } from 'lucide-react'
import {
  CTA_TERMINALS_PRINTED,
  CTA_TERMINALS_SOURCE,
  TFC_ATTRIBUTION,
  TFC_FEED_PERIOD,
  TFC_FIELDWORK,
  TFC_LICENCE,
  TFC_TERMINALS_SOURCE,
  cairoPrintedCoverage,
  cairoSurveyJoin,
  cairoTerminalsWithLines,
} from '../data/cairoTerminals.js'
import { trEn } from '../utils/i18nContent'
import { arDate } from '../utils/dateFormat.js'
import { fixHamza } from '../utils/arabicHamza'
import { loadRefCollection } from '../utils/refCache'
import { mergeCairoTerminalCorrections } from '../utils/bundledTransitCorrections'

// The data carries machine dates; a reader gets words. A range keeps its «إلى» and each end is a day of its own.
const wordsRange = text => String(text).split(' إلى ').map(arDate).join(' إلى ')

// The printed terminals of Cairo and the lines the survey saw ending at them. The station list is the
// governorate document; the line counts are a Transport for Cairo survey. Neither is availability: nothing
// here is a seat, a departure time or a live state, and a station without a count simply has no count.
export default function CairoTerminalsCard({ lang = 'ar' }) {
  const [expanded, setExpanded] = useState(false)
  // A terminal corrected in the dashboard is a transitData row of type cairoTerminal, layered over the printed list here
  // at read time. The printed document is never edited: the card keeps saying where the list came from.
  const [remoteTransit, setRemoteTransit] = useState([])
  useEffect(() => { loadRefCollection('transitData').then(rows => { if (rows && rows.length) setRemoteTransit(rows) }) }, [])
  const rows = useMemo(() => mergeCairoTerminalCorrections(cairoTerminalsWithLines(), remoteTransit), [remoteTransit])
  const join = cairoSurveyJoin()
  const coverage = cairoPrintedCoverage()
  const shown = expanded ? rows : rows.slice(0, 8)
  return (
    <div data-testid="cairo-terminals" className="space-y-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
      <p className="flex items-center gap-1 font-bold"><MapPin size={14} aria-hidden="true"/> {trEn('المواقف النهائية والخطوط اللي بتخدمها', lang)}</p>
      <p data-testid="cairo-terminals-provenance" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('المحطات من مستند المحافظة «المحطات النهائية بنطاق محافظة القاهرة» المطبوع في', lang)} <bdi dir="auto">{arDate(CTA_TERMINALS_PRINTED)}</bdi>. {trEn('وعدد الخطوط اللي بتبدأ أو تنتهي عند الموقف من مسح', lang)} <bdi dir="ltr">{TFC_ATTRIBUTION}</bdi> {trEn('الميداني', lang)} <bdi dir="ltr">{TFC_FIELDWORK}</bdi>، {trEn('منشور برخصة', lang)} <bdi dir="ltr">{TFC_LICENCE}</bdi>، {trEn('نطاق البيانات', lang)} <bdi dir="ltr">{wordsRange(TFC_FEED_PERIOD)}</bdi>.
      </p>
      <p className="leading-5 text-amber-800 dark:text-amber-200">
        {trEn('دي بيانات مسح، مش مباشرة: بتقول الخطوط اللي بتخدم كل موقف، ومش بتقول إن فيه مكان فاضي ولا ميعاد الرحلة الجاية.', lang)}
      </p>
      <p data-testid="cairo-terminals-scope" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('الكارت بيسرد', lang)} <bdi dir="ltr">{join.stations}</bdi> {trEn('محطة نهائية زي ما المستند بيطبعها. المسح غطى', lang)} <bdi dir="ltr">{join.surveyed}</bdi> {trEn('موقف، و', lang)} <bdi dir="ltr">{join.counted}</bdi> {trEn('منهم بس اتطابقوا بالاسم مع محطة مطبوعة، فـ', lang)} <bdi dir="ltr">{join.uncounted}</bdi> {trEn('محطة من غير عدد، وده مش معناه إن مفيش خطوط.', lang)}
      </p>
      <p data-testid="cairo-terminals-coverage" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('التغطية: من', lang)} <bdi dir="ltr">{coverage.terminals}</bdi> {trEn('موقف مطبوع في مستند المحافظة،', lang)} <bdi dir="ltr">{coverage.matched}</bdi> {trEn('لهم شكل مطبوع،', lang)} <bdi dir="ltr">{coverage.candidate}</bdi> {trEn('محتاجين تأكيد، و', lang)} <bdi dir="ltr">{coverage.unmatched}</bdi> {trEn('من غير شكل مطبوع. مبني في', lang)} <bdi dir="auto">{arDate(coverage.builtAt)}</bdi>، {trEn('ومسح، مش لايف.', lang)} {trEn('وفي', lang)} <bdi dir="ltr">{coverage.printedEndsWithNoTerminal}</bdi> {trEn('نهاية خط مطبوع من غير سجل موقف، فالمطابق مش معناها إن الباقي مش موجود.', lang)}
      </p>
      <div className="space-y-1">
        {shown.map(row => (
          <div key={row.id} data-testid="cairo-terminal-row" className="rounded-lg border border-line px-2 py-1.5 text-xs dark:border-night-line">
            <p className="font-bold">{fixHamza(row.name)}</p>
            <p className="leading-5 text-slate-600 dark:text-slate-300">
              {!row.survey
                ? trEn('مفيش عدد خطوط من المسح', lang)
                : row.survey.lines === 1
                  ? trEn('خط واحد من المسح', lang)
                  : <><bdi dir="ltr">{row.survey.lines}</bdi> {trEn('خط من المسح', lang)}</>}
            </p>
          </div>
        ))}
      </div>
      {rows.length > 8 && (
        <button type="button" onClick={() => setExpanded(!expanded)} className="min-h-11 rounded-lg bg-nile px-3 py-1.5 text-xs font-bold text-white dark:bg-brand">
          {expanded ? trEn('أقل', lang) : trEn('كل المواقف', lang)}
        </button>
      )}
      <p className="leading-5 text-slate-600 dark:text-slate-300">{trEn('الأرقام دي من المسح، وممكن تكون اتغيرت. اسأل في الموقف نفسه.', lang)}</p>
      <div className="flex gap-3">
        <a href={CTA_TERMINALS_SOURCE} target="_blank" rel="noreferrer" className="text-xs font-bold text-brand underline dark:text-mint">{trEn('مستند المحافظة', lang)}</a>
        <a href={TFC_TERMINALS_SOURCE} target="_blank" rel="noreferrer" className="text-xs font-bold text-brand underline dark:text-mint">{trEn('بيانات المسح', lang)}</a>
      </div>
    </div>
  )
}

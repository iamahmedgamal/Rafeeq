import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { CAIRO_TERMINALS, TFC_FEED_UPDATED, TFC_FIELDWORK, TFC_LICENCE, TFC_TERMINALS_SOURCE, cairoPrintedCoverage } from '../data/cairoTerminals.js'
import { trEn } from '../utils/i18nContent'

// The terminals as Transport for Cairo surveyed them. This card lists lines, never availability: the survey
// counted which lines end at a terminal, not how many seats are free on the next one, so there is nothing here
// that can be read as real time. The attribution, the licence and the survey years sit on the card itself.
export default function CairoTerminalsCard({ lang = 'ar' }) {
  const [expanded, setExpanded] = useState(false)
  const coverage = cairoPrintedCoverage()
  const shown = expanded ? CAIRO_TERMINALS : CAIRO_TERMINALS.slice(0, 8)
  return (
    <div data-testid="cairo-terminals" className="space-y-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
      <p className="flex items-center gap-1 font-bold"><MapPin size={14} aria-hidden="true"/> {trEn('المواقف والخطوط اللي بتخدمها', lang)}</p>
      <p data-testid="cairo-terminals-provenance" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('المصدر Transport for Cairo، مسح ميداني من', lang)} <bdi dir="ltr">{TFC_FIELDWORK}</bdi>، {trEn('منشور برخصة', lang)} <bdi dir="ltr">{TFC_LICENCE}</bdi>، {trEn('آخر تحديث للبيانات', lang)} <bdi dir="ltr">{TFC_FEED_UPDATED}</bdi>.
      </p>
      <p className="leading-5 text-amber-800 dark:text-amber-200">
        {trEn('دي بيانات مسح، مش مباشرة: بتقول الخطوط اللي بتخدم كل موقف وعددها، ومش بتقول إن فيه مكان فاضي. مفيش هنا ميعاد للرحلة الجاية.', lang)}
      </p>
      <p data-testid="cairo-terminals-coverage" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('التغطية: من', lang)} <bdi dir="ltr">{coverage.terminals}</bdi> {trEn('موقف مطبوع في مستند المحافظة،', lang)} <bdi dir="ltr">{coverage.matched}</bdi> {trEn('لهم شكل مطبوع،', lang)} <bdi dir="ltr">{coverage.candidate}</bdi> {trEn('محتاجين تأكيد، و', lang)} <bdi dir="ltr">{coverage.unmatched}</bdi> {trEn('من غير شكل مطبوع. مبني في', lang)} <bdi dir="ltr">{coverage.builtAt}</bdi>، {trEn('ومسح، مش لايف.', lang)} {trEn('وفي', lang)} <bdi dir="ltr">{coverage.printedEndsWithNoTerminal}</bdi> {trEn('نهاية خط مطبوع من غير سجل موقف، فالمطابق مش معناها إن الباقي مش موجود.', lang)}
      </p>
      <p data-testid="cairo-terminals-scope" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('الصفوف اللي تحت هي المواقف اللي المسح غطاها وخطوطها، وعددها', lang)} <bdi dir="ltr">{CAIRO_TERMINALS.length}</bdi>، {trEn('ومستند المحافظة بيطبع', lang)} <bdi dir="ltr">{coverage.terminals}</bdi> {trEn('محطة نهائية. الاتنين مش نفس القائمة، فمفيش هنا ادعاء إن دي كل المواقف.', lang)}
      </p>
      <div className="space-y-1">
        {shown.map(terminal => (
          <div key={terminal.name} data-testid="cairo-terminal-row" className="rounded-lg border border-line px-2 py-1.5 text-xs dark:border-night-line">
            <p className="font-bold"><bdi dir="ltr">{terminal.name}</bdi></p>
            <p className="leading-5 text-slate-600 dark:text-slate-300"><bdi dir="ltr">{terminal.lines}</bdi> {trEn('خط', lang)} · {terminal.modes.join(' · ')}</p>
          </div>
        ))}
      </div>
      {CAIRO_TERMINALS.length > 8 && (
        <button type="button" onClick={() => setExpanded(!expanded)} className="rounded-lg bg-nile px-3 py-1.5 text-xs font-bold text-white dark:bg-brand">
          {expanded ? trEn('أقل', lang) : trEn('كل المواقف اللي في المسح', lang)}
        </button>
      )}
      <p className="leading-5 text-slate-600 dark:text-slate-300">{trEn('الأرقام دي من المسح، وممكن تكون اتغيرت. اسأل في الموقف نفسه.', lang)}</p>
      <a href={TFC_TERMINALS_SOURCE} target="_blank" rel="noreferrer" className="text-xs font-bold text-brand underline dark:text-mint">{trEn('مصدر البيانات', lang)}</a>
    </div>
  )
}

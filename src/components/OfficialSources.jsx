import { ExternalLink, Landmark } from 'lucide-react'
import { HEALTH_FEATURES } from '../utils/features'
import { INDEPENDENCE_TEXT_AR, INDEPENDENCE_TEXT_EN } from '../utils/independenceText'

const SOURCES = [
  ['digital.gov.eg','بوابة مصر الرقمية','Digital Egypt'],['psm.gov.eg','دليل الخدمات العامة','Public services directory'],['khadamatmisr.gov.eg','بوابة خدمات مصر','Egypt services'],['moi.gov.eg','وزارة الداخلية','Ministry of Interior'],['traffic.moi.gov.eg','المرور','Traffic department'],['cso.moi.gov.eg','الأحوال المدنية','Civil status'],['mfa.gov.eg','وزارة الخارجية','Ministry of Foreign Affairs'],['moj.gov.eg','وزارة العدل','Ministry of Justice'],['nosi.gov.eg','التأمينات الاجتماعية','Social insurance'],['moe.gov.eg','وزارة التربية والتعليم','Ministry of Education'],['cairo.gov.eg','محافظة القاهرة','Cairo governorate'],['eta.gov.eg','مصلحة الضرائب','Tax authority'],['moss.gov.eg','وزارة التضامن الاجتماعي','Social solidarity'],['egyptpost.gov.eg','البريد المصري','Egypt Post'],['mod.gov.eg','وزارة الدفاع','Ministry of Defense'],['gafi.gov.eg','الهيئة العامة للاستثمار','Investment authority'],['hcww.com.eg','الشركة القابضة لمياه الشرب','Water and wastewater holding company']
]
export default function OfficialSources({onClose,hideNotice=false,lang='ar'}){
  const en=lang==='en'
  return <div className="space-y-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
    {!hideNotice&&<p className="rounded-2xl bg-mint-wash/60 p-3 font-bold text-nile dark:bg-brand/15 dark:text-mint">{en?INDEPENDENCE_TEXT_EN:INDEPENDENCE_TEXT_AR}</p>}
    <a href={HEALTH_FEATURES?'/official-sources.html':'/official-sources-play.html'} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-2 rounded-2xl bg-nile p-3 font-bold text-white dark:bg-brand"><Landmark size={18}/><span className="flex-1">{en?'All bundled government references':'جميع مراجع الخدمات الحكومية المدمجة'}</span><ExternalLink size={14}/></a>
    <p>{en?'Portal links are reference points, not a confirmation that fees or procedures are current.':'البوابات التالية مراجع عامة؛ وجود الرابط لا يؤكد حداثة الرسوم أو الإجراءات.'}</p>
    <ul className="grid gap-2 sm:grid-cols-2">{SOURCES.map(([d,ar,english])=><li key={d}><a href={'https://'+d+'/'} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-between gap-2 rounded-xl border border-line p-3 font-bold text-brand dark:border-night-line dark:text-mint"><span className="min-w-0"><span className="block">{en?english:ar}</span><bdi dir="ltr" className="block break-all text-[10px] font-normal">{d}</bdi></span><ExternalLink size={14} className="shrink-0"/></a></li>)}</ul>
    {onClose&&<button type="button" onClick={onClose} className="mt-2 w-full rounded-xl bg-brand py-2.5 text-center text-xs font-extrabold text-white">{en?'Back':'رجوع لحسابي'}</button>}
  </div>
}

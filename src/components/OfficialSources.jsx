import { ExternalLink, Landmark } from 'lucide-react'
import { arDate } from '../utils/dateFormat.js'
import {usePublishedSources, usePublishedIndependence} from '../utils/publishedAreas'
const hostOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}
export default function OfficialSources({onClose,hideNotice=false,lang='ar'}){
  const sources=usePublishedSources()
  const copy=usePublishedIndependence()
  const en=lang==='en'
  return <div className="space-y-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
    {!hideNotice&&<p className="rounded-2xl bg-mint-wash/60 p-3 font-bold text-nile dark:bg-brand/15 dark:text-mint">{en?copy.textEn:copy.textAr}</p>}
    <a href="/official-sources" target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-2 rounded-2xl bg-nile p-3 font-bold text-white dark:bg-brand"><Landmark size={18}/><span className="flex-1">{en?'All bundled sources and references':'جميع المصادر والمراجع المدمجة'}</span><ExternalLink size={14}/></a>
    <p>{en?'Portal links are reference points, not a confirmation that fees or procedures are current.':'البوابات التالية مراجع عامة؛ وجود الرابط لا يؤكد حداثة الرسوم أو الإجراءات.'}</p>
    <ul className="grid gap-2 sm:grid-cols-2">{sources.map(([d,ar,english,source])=>{const h=source?hostOf(source.url):'';return <li key={d} className="rounded-xl border border-line dark:border-night-line"><a href={'https://'+d+'/'} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-between gap-2 p-3 font-bold text-brand-ink dark:text-mint"><span className="min-w-0"><span className="block">{en?english:ar}</span><bdi dir="ltr" className="block break-all text-xs font-normal">{d}</bdi></span><ExternalLink size={14} className="shrink-0"/></a>{/* 21 Dec 2026 (Ahmed): this screen is a list of sources and the sources page is the list of sources, so its rows are
      drawn there too and the row no longer carries its own link. What stays here is what the row is for - the portal. */}
    {source&&<p className="px-3 pb-3 text-xs text-slate-500">{h?<bdi dir="ltr">{h}</bdi>:null}{h?' · ':''}<bdi dir="auto">{arDate(source.date)}</bdi></p>}</li>})}</ul>
    {onClose&&<button type="button" onClick={onClose} className="mt-2 w-full rounded-xl bg-brand py-2.5 text-center text-xs font-extrabold text-white">{en?'Back':'رجوع لحسابي'}</button>}
  </div>
}

import {Facebook,Instagram,AtSign,Link2} from 'lucide-react'
import {usePublishedProfiles} from '../utils/publishedAreas'
import {collapseProfiles} from '../utils/socialProfiles'
// The least important action on the profile screen, «تابعنا», still has to be readable: every platform name stays
// on screen at 44px, and no label is shrunk to buy a row.
// Chips keep every platform name visible at 44px. Two by two at both widths (main, 9 Dec): four in one row at 390
// squeezed the pills to 78px and the words came out of them, and the type floor forbids a smaller label. The name
// beats the single row.
const ICONS={Facebook,Instagram,Threads:AtSign}
// Display names keyed by the stored platform name, so a stored lowercase «x» never reaches the screen as «x».
// Anything not in the map falls back to its raw name: a new platform is not mangled by a transform.
const LABELS={instagram:'Instagram',facebook:'Facebook',threads:'Threads',x:'X',twitter:'X'}
const labelOf=name=>LABELS[String(name).trim().toLowerCase()]||name
// For X the mark is the name, so the chip carries the mark alone: word plus mark would be the same letter twice
// (main, 9 Dec). The other three keep word plus mark, because for them the word is not the mark.
const markIsName=name=>/^x$|^twitter$/i.test(String(name).trim())
export default function SocialLinks({lang='ar'}){
 const rows=usePublishedProfiles()
 const profiles=collapseProfiles(rows).map(row=>({...row,Icon:ICONS[row.name]}))
 return <section aria-label={lang==='en'?'Follow Rafeeq':'تابع رفيق'} className="space-y-2">
  <h3 className="text-xs font-bold text-nile dark:text-white">{lang==='en'?'Follow us':'تابعنا'}</h3>
  <div className="grid grid-cols-2 gap-2">{profiles.map(({name,url,Icon})=><a key={name} href={url} aria-label={labelOf(name)} title={labelOf(name)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-softgray bg-white px-2 text-nile dark:border-night-line dark:bg-night dark:text-mint min-[380px]:gap-1 min-[380px]:px-1">{Icon?<Icon aria-hidden="true" size={20}/>:/^x$|^twitter$/i.test(name)?<span aria-hidden="true" className="text-xl font-bold leading-5">𝕏</span>:<Link2 aria-hidden="true" size={20}/>}{!markIsName(name)&&<span className="text-xs font-semibold">{labelOf(name)}</span>}</a>)}</div>
 </section>
}

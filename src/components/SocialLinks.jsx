import {Facebook,Instagram,Link2} from 'lucide-react'
// The Threads mark. lucide has no Threads glyph and an at-sign stood in for it, which reads as a placeholder next to
// the other three and is the wrong brand mark on a public page. Path from Simple Icons (CC0).
const Threads=({size=20,...rest})=><svg role="img" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...rest}><path d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.401 0 2.31 1.7 3.88 4.02 3.88 2.53 0 4.13-1.53 4.53-4.19.9.6 1.55 1.5 1.55 2.7 0 2.1-2.2 3.9-5.3 3.9-3.5 0-6.1-2.5-6.1-6.4 0-4 2.6-6.5 6.2-6.5 3.7 0 6.1 2.6 6.2 6.4h2.1zm-6.1 4.1c-1.2 0-1.9-.6-1.9-1.6 0-1.1.9-1.7 2.5-1.7.6 0 1.2.05 1.8.15-.2 2.1-1.2 3.15-2.4 3.15z"/></svg>
import {usePublishedProfiles} from '../utils/publishedAreas'
import {collapseProfiles} from '../utils/socialProfiles'
// The least important action on the profile screen, «تابعنا», still has to be readable: every platform name stays
// on screen at 44px, and no label is shrunk to buy a row.
// Chips keep every platform name visible at 44px. Two by two at both widths (main, 9 Dec): four in one row at 390
// squeezed the pills to 78px and the words came out of them, and the type floor forbids a smaller label. The name
// beats the single row.
const ICONS={Facebook,Instagram,Threads}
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

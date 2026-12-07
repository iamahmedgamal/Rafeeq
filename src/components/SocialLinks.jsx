import {Facebook,Instagram,AtSign,Link2} from 'lucide-react'
import {usePublishedProfiles} from '../utils/publishedAreas'
const ICONS={Facebook,Instagram,Threads:AtSign}
export default function SocialLinks({lang='ar'}){
 const rows=usePublishedProfiles()
 const profiles=rows.filter((row,index,list)=>!/^twitter$/i.test(row.name)&&!(/^x$/i.test(row.name)&&list.some(other=>/^twitter$/i.test(other.name)))).map(row=>({...row,Icon:ICONS[row.name]}))
 return <section aria-label={lang==='en'?'Follow Rafeeq':'تابع رفيق'} className="space-y-2">
  <h3 className="text-xs font-bold text-nile dark:text-white">{lang==='en'?'Follow us':'تابعنا'}</h3>
  <div className="grid grid-cols-2 gap-2">{profiles.map(({name,url,Icon})=><a key={name} href={url} aria-label={name} title={name} target="_blank" rel="noopener noreferrer" className="flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-softgray bg-white px-1 py-2 text-nile dark:border-night-line dark:bg-night dark:text-mint">{Icon?<Icon aria-hidden="true" size={20}/>:/^x$|^twitter$/i.test(name)?<span aria-hidden="true" className="text-xl font-bold leading-5">𝕏</span>:<Link2 aria-hidden="true" size={20}/>}<span className="text-xs font-semibold">{name}</span></a>)}</div>
 </section>
}

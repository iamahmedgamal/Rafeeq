import {Facebook,Instagram,AtSign} from 'lucide-react'
export const SOCIAL_PROFILES=[
 {name:'Facebook',url:'https://www.facebook.com/app.rafeeq',Icon:Facebook},
 {name:'Instagram',url:'https://www.instagram.com/app.rafeeq/',Icon:Instagram},
 {name:'Threads',url:'https://www.threads.com/@app.rafeeq',Icon:AtSign},
 {name:'X',url:'https://x.com/app_rafeeq'}
]
export default function SocialLinks({lang='ar'}){
 return <section aria-label={lang==='en'?'Follow Rafeeq':'تابع رفيق'} className="space-y-2">
  <h3 className="text-xs font-bold text-nile dark:text-white">{lang==='en'?'Follow us':'تابعنا'}</h3>
  <div className="grid grid-cols-2 gap-2">{SOCIAL_PROFILES.map(({name,url,Icon})=><a key={name} href={url} aria-label={name} title={name} target="_blank" rel="noopener noreferrer" className="flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-softgray bg-white px-1 py-2 text-nile dark:border-night-line dark:bg-night dark:text-mint">{Icon?<Icon aria-hidden="true" size={20}/>:<span aria-hidden="true" className="text-xl font-bold leading-5">𝕏</span>}<span className="text-[11px] font-semibold">{name}</span></a>)}</div>
 </section>
}

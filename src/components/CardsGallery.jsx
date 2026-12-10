import { HEALTH_FEATURES } from '../utils/features.js'
import { useEffect, useState } from 'react'
import { CARD_FORMATS, CARD_FREE_SKINS, CARD_SKINS, publicCardsStudio } from '../utils/cardsStudio'
import DailyCardHome from './DailyCardHome'
import { dailyCardById, dailyCardLibrary } from '../utils/dailyCards'
import { dailyCardHistory } from '../utils/dailyCardLog'
import { arDate } from '../utils/dateFormat'
import { usePublishedConfig } from '../utils/publishedConfig'
import { useDailyCardToday } from '../utils/dailyCardToday'
import { normalizeAppContent } from '../utils/appContent'
import { uiTextMap } from '../utils/uiText'
import { useSubscription } from '../utils/pro'
import { requestOpenSubscription, openProLocked } from './ProUpsell'
import { generateStudioCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'

// الوضع الغامق بيفتح على الشكل الغامق، عشان أول حاجة المستخدم يشوفها ما تبقاش بطاقة فاتحة في نص شاشة سودة.
const darkSurface=()=>{try{return document.documentElement.classList.contains('dark')}catch{return false}}
const firstSkin=()=>darkSurface()?'dark':''

export function CardPreview({ template, format='square', lang='ar', skin='', isPro=false }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  const [image,setImage]=useState(null)
  const [fontFallback,setFontFallback]=useState(false)
  const en=lang==='en'
  const [width,height]=CARD_FORMATS[format]||CARD_FORMATS.square
  useEffect(()=>{
    let active=true
    let url
    setImage(null)
    generateStudioCardPng(template,format,{skin,isPro}).then(blob=>{
      if(!blob)throw new Error('empty image')
      if(active){url=URL.createObjectURL(blob);setImage(url);setFontFallback(!!blob.fontFallback)}
    }).catch(()=>{if(active)setImage(false)})
    return()=>{active=false;if(url)URL.revokeObjectURL(url)}
  },[template,format,skin,isPro])
  return <article className="mx-auto max-w-lg space-y-2">
    <h2 dir="auto" className="sr-only">{template.title}</h2>
    {image?<img src={image} alt={template.body} width={width} height={height} className="mx-auto h-auto max-h-[72vh] w-auto max-w-full rounded-2xl shadow-sm"/>:
      image===false?<p role="status">{en?'Preview could not be generated.':tx('cards-preview-failed')}</p>:
      <div className="rf-skeleton mx-auto w-full max-w-80 rounded-2xl" style={{aspectRatio:`${width}/${height}`}} role="status" aria-label={en?'Generating preview':tx('cards-preview-generating')}/>}
    {image&&fontFallback?<p role="status" className="text-center text-[11px] leading-4 text-amber-700 dark:text-amber-400">{en?'The brand font is unavailable right now, so this card uses the system font.':tx('cards-font-fallback')}</p>:null}
    {/* Ahmed, 9 Dec, item 12: «مفيش مصدر جوه الكارت». A «المصدر» link sat under the card image, so the card
        carried a source of its own. Every source in the app lives on «مصادر المعلومات», and the card shows
        only the card. The template's own source line stays inside the generated image, where it is part of
        the card's text and not a row of the app. */}
  </article>
}

export default function CardsGallery({ lang='ar', initialId='', title, personal=[] }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  const en=lang==='en'
  const {value:config,status}=usePublishedConfig('cardTemplates',publicCardsStudio,true)
  const [selected,setSelected]=useState(initialId)
  const [format,setFormat]=useState('portrait')
  const {isPro}=useSubscription()
  const [skin,setSkin]=useState(firstSkin)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [skinNote,setSkinNote]=useState('')
  const templates=dailyCardLibrary(config)
  // البطاقة والسجل من هوك واحد، فالرئيسية والمعرض بيشوفوا نفس البطاقة النهاردة.
  const { card: todayCard, day: today } = useDailyCardToday(config, personal, undefined, status)
  const archive=dailyCardHistory(today,{days:7})
  const current=dailyCardById(templates,archive,selected)||(!selected?(todayCard||templates[0]):null)
  const isToday=!!current&&!!todayCard&&current.id===todayCard.id
  const unavailable=status==='denied'||status==='offline'||status==='invalid'
  const share=async()=>{
    if(busy||!current)return
    setBusy(true);setMessage('')
    try {
      const image=await generateStudioCardPng(current,format,{skin,isPro})
      if(!image)throw new Error('empty image')
      await shareOrDownloadPngBlob(image,'rafeeq-'+current.id+'.png',current.title,{preview:true})
    } catch { setMessage(en?'Could not export the card.':tx('cards-export-failed')) }
    finally { setBusy(false) }
  }
  return <section className="space-y-3">
    <h1 className="sr-only">{title||(en?'Card of the day':tx('cards-title'))}</h1>
    <DailyCardHome config={config} lang={lang} openCard={setSelected} titleHidden/>
    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{en?'A new card every day: a reminder, a tip or a dua you can save as an image and share.':tx('cards-subtitle')}</p>
    {current?<>{isToday&&<h2 className="text-[13px] font-extrabold text-brand-ink dark:text-mint">{en?'Today':tx('cards-today')}</h2>}
    <div role="group" aria-label={en?'Image format':tx('cards-format-label')} className="flex flex-wrap gap-1.5">{Object.entries(CARD_FORMATS).map(([id,[,,ratio]])=><button key={id} type="button" aria-pressed={format===id} onClick={()=>setFormat(id)} className={'min-h-9 rounded-full px-3 text-xs font-bold '+(format===id?'bg-brand text-white':'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200')}>{ratio}</button>)}</div>
      <div key={current.id} className="rf-page-enter"><CardPreview template={current} format={format} lang={lang} skin={skin} isPro={isPro}/></div>
      <div role="group" aria-label={en?'Card style':tx('cards-style-label')} className="flex flex-wrap items-center gap-1.5">
        <button type="button" aria-pressed={!skin} onClick={()=>setSkin('')} className={'rounded-full border px-3 py-1 text-xs font-bold '+(!skin?'border-brand bg-brand text-white':'border-line')}>{en?'Classic':tx('cards-classic')}</button>
        {Object.entries(CARD_FREE_SKINS).map(([id,s])=><button key={id} type="button" aria-pressed={skin===id} onClick={()=>{setSkinNote('');setSkin(skin===id?'':id)}} className={'rounded-full border px-3 py-1 text-xs font-bold '+(skin===id?'border-brand bg-brand text-white':'border-line')}>{s.label}</button>)}
        {Object.entries(CARD_SKINS).map(([id,s])=><button key={id} type="button" aria-pressed={skin===id&&isPro} aria-disabled={!isPro} onClick={()=>{if(isPro){setSkinNote('');setSkin(id)}else{setSkinNote(en?(HEALTH_FEATURES?'This style is for Rafeeq Pro subscribers.':'This style is for subscribers.'):(HEALTH_FEATURES?'الشكل ده لمشتركي رفيق برو.':'الشكل ده للمشتركين.'));openProLocked(tx('cards-style-label'))}}} className={'rounded-full border px-3 py-1 text-xs font-bold '+(skin===id&&isPro?'border-brand bg-brand text-white':'border-line')+(!isPro?' opacity-60':'')}>{s.label}</button>)}
      </div>
      {skinNote&&!isPro&&<div className="flex flex-wrap items-center gap-2">
        <p role="status" className="text-xs text-slate-500 dark:text-slate-400">{skinNote}</p>
        <button type="button" onClick={()=>requestOpenSubscription()} className="rounded-full border border-brand px-3 py-1 text-xs font-bold text-brand">{en?'See plans':'شوف الباقات'}</button>
      </div>}
      <div className="flex flex-wrap gap-2"><button type="button" className="rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white" disabled={busy} onClick={share}>{en?'Share or save image':tx('cards-share')}</button>
</div>
    </>:status==='loading'?<div role="status" className="space-y-2">
      <p className="text-sm">{en?'Checking for published cards…':tx('cards-loading')}</p>
      <div className="rf-skeleton h-36 rounded-2xl" aria-hidden="true"/>
    </div>:!unavailable&&<p role="status" className="text-sm">{selected?(en?'This card is no longer available.':tx('cards-gone')):(en?'No cards have been published yet.':tx('cards-none'))}</p>}
    {unavailable&&<p role="status" className="text-sm">{status==='offline'
      ? (en?'Could not refresh cards. Check your connection.':tx('cards-offline'))
      : (en?'Published cards could not be loaded right now.':tx('cards-unavailable'))}</p>}
    {!!archive.length&&<details className="rounded-xl border border-line p-3">
      <summary className="cursor-pointer text-sm font-bold">{en?'Recent daily cards':tx('cards-archive')}</summary>
      <ul className="mt-2 space-y-2">{archive.map(({day,card})=><li key={day}><button className="w-full text-start text-sm underline" type="button" onClick={()=>setSelected(card.id)}><time dateTime={day} dir="ltr">{arDate(day)}</time> · <bdi>{card.title}</bdi></button></li>)}</ul>
    </details>}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </section>
}
import { useEffect, useState } from 'react'
import { CARD_FORMATS, publicCardsStudio } from '../utils/cardsStudio'
import DailyCardHome from './DailyCardHome'
import { cairoDay, dailyCardHistory } from '../utils/dailyCards'
import { usePublishedConfig } from '../utils/publishedConfig'
import { generateStudioCardPng, RAFEEQ_OFFICIAL_URL, shareOrDownloadPngBlob } from '../utils/familyCard'

export function CardPreview({ template, format='square', lang='ar' }) {
  const [image,setImage]=useState(null)
  const en=lang==='en'
  const [width,height]=CARD_FORMATS[format]||CARD_FORMATS.square
  useEffect(()=>{
    let active=true
    let url
    setImage(null)
    generateStudioCardPng(template,format).then(blob=>{
      if(!blob)throw new Error('empty image')
      if(active){url=URL.createObjectURL(blob);setImage(url)}
    }).catch(()=>{if(active)setImage(false)})
    return()=>{active=false;if(url)URL.revokeObjectURL(url)}
  },[template,format])
  return <article className="mx-auto max-w-lg space-y-2">
    <h2 dir="auto" className="sr-only">{template.title}</h2>
    {image?<img src={image} alt={template.body} width={width} height={height} className="mx-auto h-auto max-h-[72vh] w-auto max-w-full rounded-2xl shadow-sm"/>:
      image===false?<p role="status">{en?'Preview could not be generated.':'المعاينة ما اتجهّزتش.'}</p>:
      <div className="rf-skeleton mx-auto w-full max-w-80 rounded-2xl" style={{aspectRatio:`${width}/${height}`}} role="status" aria-label={en?'Generating preview':'جاري تجهيز المعاينة'}/>}
    <a href={template.source} target="_blank" rel="noreferrer" className="block text-center text-sm font-bold underline">{template.attribution||(en?'Source':'المصدر')}</a>
  </article>
}

export default function CardsGallery({ lang='ar', initialId='', title }) {
  const en=lang==='en'
  const {value:config,status}=usePublishedConfig('cardTemplates',publicCardsStudio,true)
  const [selected,setSelected]=useState(initialId)
  const [format,setFormat]=useState('square')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const templates=config?.templates?.filter(row=>row.published)||[]
  const current=templates.find(row=>row.id===selected)||(!selected?templates[0]:null)
  const archive=dailyCardHistory(config,cairoDay())
  const unavailable=status==='denied'||status==='offline'||status==='invalid'
  const share=async()=>{
    if(busy||!current)return
    setBusy(true);setMessage('')
    try {
      const image=await generateStudioCardPng(current,format)
      if(!image)throw new Error('empty image')
      await shareOrDownloadPngBlob(image,'rafeeq-'+current.id+'.png',current.title,{preview:true})
    } catch { setMessage(en?'Could not export the card.':'البطاقة ما اتصدّرتش.') }
    finally { setBusy(false) }
  }
  const copy=async()=>{
    try{
      await navigator.clipboard.writeText(new URL('?card='+encodeURIComponent(current.id),RAFEEQ_OFFICIAL_URL).href)
      setMessage(en?'Link copied.':'تم نسخ الرابط.')
    }catch{setMessage(en?'Could not copy the link.':'الرابط ما اتنسخش.')}
  }
  return <section className="space-y-3">
    <h1 className="text-2xl font-extrabold">{title||(en?'Rafeeq cards':'بطاقات رفيق')}</h1>
    <DailyCardHome config={config} lang={lang} openCard={setSelected}/>
    {!!templates.length&&<label className="grid gap-1 text-sm">{en?'Choose a card':'اختار بطاقة'}<select className="w-full rounded-xl border border-line bg-white px-3 py-2 dark:border-night-line dark:bg-night-2" value={current?.id||''} onChange={event=>setSelected(event.target.value)}>
      {!current&&<option value="">{en?'Select a published card':'اختار بطاقة منشورة'}</option>}
      {templates.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>}
    {current?<><label className="grid gap-1 text-sm">{en?'Image format':'مقاس الصورة'}<select value={format} onChange={event=>setFormat(event.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2 dark:border-night-line dark:bg-night-2">
      {Object.entries(CARD_FORMATS).map(([id,[,,ratio]])=><option key={id} value={id}>{ratio}</option>)}
    </select></label>
      <div key={current.id} className="rf-page-enter"><CardPreview template={current} format={format} lang={lang}/></div>
      <div className="flex flex-wrap gap-2"><button type="button" className="rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white" disabled={busy} onClick={share}>{en?'Share or save image':'مشاركة أو حفظ الصورة'}</button>
      <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm font-bold" onClick={copy}>{en?'Copy public link':'انسخ الرابط العام'}</button></div>
    </>:status==='loading'?<div role="status" className="space-y-2">
      <p className="text-sm">{en?'Checking for published cards…':'جاري تحميل البطاقات المنشورة…'}</p>
      <div className="rf-skeleton h-36 rounded-2xl" aria-hidden="true"/>
    </div>:!unavailable&&<p role="status" className="text-sm">{selected?(en?'This card is no longer available.':'البطاقة دي مش متاحة.'):(en?'No cards have been published yet.':'لسه مفيش بطاقات منشورة.')}</p>}
    {unavailable&&<p role="status" className="text-sm">{status==='offline'
      ? (en?'Could not refresh cards. Check your connection.':'ما قدرناش نحدّث البطاقات. راجع الاتصال.')
      : (en?'Published cards could not be loaded right now.':'البطاقات المنشورة مش متاحة حاليًا.')}</p>}
    {!!archive.length&&<details className="rounded-xl border border-line p-3">
      <summary className="cursor-pointer text-sm font-bold">{en?'Recent daily cards':'أرشيف بطاقات اليوم'}</summary>
      <ul className="mt-2 space-y-2">{archive.map(({day,card})=><li key={day}><button className="w-full text-start text-sm underline" type="button" onClick={()=>setSelected(card.id)}><time dateTime={day} dir="ltr">{day}</time> · <bdi>{card.title}</bdi></button></li>)}</ul>
    </details>}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </section>
}

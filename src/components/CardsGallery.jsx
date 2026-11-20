import { useState } from 'react'
import { CARD_PALETTES, cardsStudio } from '../utils/cardsStudio'
import { usePublishedConfig } from '../utils/publishedConfig'
import { generateStudioCardPng, RAFEEQ_OFFICIAL_URL, shareOrDownloadPngBlob } from '../utils/familyCard'

export function CardPreview({ template }) {
  const colors=CARD_PALETTES[template.palette]||CARD_PALETTES.nile
  return <article dir="rtl" className="space-y-3 rounded-2xl border border-line p-4 text-nile" style={{background:colors.background}}>
    <div className="flex items-center gap-2 font-extrabold"><img src="/icon.svg" alt="" width="36" height="36"/> رفيق | Rafeeq</div>
    <h2 className="break-words text-xl font-extrabold" style={{color:colors.accent}}>{template.title}</h2>
    <p className="whitespace-pre-wrap break-words leading-7">{template.body}</p>
    <a href={template.source} target="_blank" rel="noreferrer" className="block text-sm font-bold underline">المصدر</a>
    <a dir="ltr" href={RAFEEQ_OFFICIAL_URL} className="block break-all text-xs font-bold underline">{RAFEEQ_OFFICIAL_URL}</a>
  </article>
}

export default function CardsGallery({ lang='ar', initialId='', title }) {
  const en=lang==='en'
  const config=usePublishedConfig('cardTemplates',cardsStudio)
  const [selected,setSelected]=useState(initialId)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const templates=config?.templates?.filter(row=>row.published)||[]
  const current=templates.find(row=>row.id===selected)||(!selected?templates[0]:null)
  const share=async()=>{
    if(busy||!current)return
    setBusy(true);setMessage('')
    try {
      const image=await generateStudioCardPng(current)
      if(!image)throw new Error('empty image')
      await shareOrDownloadPngBlob(image,'rafeeq-'+current.id+'.png',current.title)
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
    {!!templates.length&&<label className="grid gap-1 text-sm">{en?'Choose a card':'اختار بطاقة'}<select className="w-full rounded-xl border border-line bg-white px-3 py-2 dark:border-night-line dark:bg-night-2" value={current?.id||''} onChange={event=>setSelected(event.target.value)}>
      {!current&&<option value="">{en?'Select a published card':'اختار بطاقة منشورة'}</option>}
      {templates.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>}
    {current?<><CardPreview template={current}/>
      <div className="flex flex-wrap gap-2"><button type="button" className="rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white" disabled={busy} onClick={share}>{en?'Share or save image':'مشاركة أو حفظ الصورة'}</button>
      <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm font-bold" onClick={copy}>{en?'Copy public link':'انسخ الرابط العام'}</button></div>
    </>:<p role="status" className="text-sm">{en?'This card is unavailable, or no cards are published yet.':'البطاقة مش متاحة أو لسه مفيش بطاقات منشورة.'}</p>}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </section>
}

import { useState } from 'react'
import { CARD_PALETTES, publicCardsStudio } from '../utils/cardsStudio'
import { usePublishedConfig } from '../utils/publishedConfig'
import { generateStudioCardPng, RAFEEQ_OFFICIAL_URL, shareOrDownloadPngBlob } from '../utils/familyCard'

export function CardPreview({ template }) {
  const colors=CARD_PALETTES[template.palette]||CARD_PALETTES.nile
  return <article dir="rtl" className="space-y-4 overflow-hidden rounded-3xl border border-line p-5 text-nile shadow-sm sm:p-7" style={{background:colors.background,color:colors.accent}}>
    <div className="flex items-center gap-3 border-b border-current/20 pb-4 text-sm font-extrabold"><img src="/icon.svg" alt="" width="40" height="40"/> رفيق | Rafeeq</div>
    <h2 dir="auto" className="break-words text-2xl font-extrabold">{template.title}</h2>
    <p dir="auto" className="whitespace-pre-wrap break-words leading-8">{template.body}</p>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-current/20 pt-3">
      <a href={template.source} target="_blank" rel="noreferrer" className="text-sm font-bold underline">المصدر</a>
      <a dir="ltr" href={RAFEEQ_OFFICIAL_URL} className="break-all text-xs font-bold underline">{RAFEEQ_OFFICIAL_URL}</a>
    </div>
  </article>
}

export default function CardsGallery({ lang='ar', initialId='', title }) {
  const en=lang==='en'
  const {value:config,status}=usePublishedConfig('cardTemplates',publicCardsStudio,true)
  const [selected,setSelected]=useState(initialId)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const templates=config?.templates?.filter(row=>row.published)||[]
  const current=templates.find(row=>row.id===selected)||(!selected?templates[0]:null)
  const unavailable=status==='denied'||status==='offline'||status==='invalid'
  const share=async()=>{
    if(busy||!current)return
    setBusy(true);setMessage('')
    try {
      const image=await generateStudioCardPng(current)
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
    {!!templates.length&&<label className="grid gap-1 text-sm">{en?'Choose a card':'اختار بطاقة'}<select className="w-full rounded-xl border border-line bg-white px-3 py-2 dark:border-night-line dark:bg-night-2" value={current?.id||''} onChange={event=>setSelected(event.target.value)}>
      {!current&&<option value="">{en?'Select a published card':'اختار بطاقة منشورة'}</option>}
      {templates.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>}
    {current?<><div key={current.id} className="rf-page-enter"><CardPreview template={current}/></div>
      <div className="flex flex-wrap gap-2"><button type="button" className="rounded-xl bg-brand px-3 py-2 text-sm font-bold text-white" disabled={busy} onClick={share}>{en?'Share or save image':'مشاركة أو حفظ الصورة'}</button>
      <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm font-bold" onClick={copy}>{en?'Copy public link':'انسخ الرابط العام'}</button></div>
    </>:status==='loading'?<div role="status" className="space-y-2">
      <p className="text-sm">{en?'Checking for published cards…':'جاري تحميل البطاقات المنشورة…'}</p>
      <div className="rf-skeleton h-36 rounded-2xl" aria-hidden="true"/>
    </div>:!unavailable&&<p role="status" className="text-sm">{selected?(en?'This card is no longer available.':'البطاقة دي مش متاحة.'):(en?'No cards have been published yet.':'لسه مفيش بطاقات منشورة.')}</p>}
    {unavailable&&<p role="status" className="text-sm">{status==='offline'
      ? (en?'Could not refresh cards. Check your connection.':'ما قدرناش نحدّث البطاقات. راجع الاتصال.')
      : (en?'Published cards could not be loaded right now.':'البطاقات المنشورة مش متاحة حاليًا.')}</p>}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </section>
}

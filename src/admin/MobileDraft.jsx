import { useState } from 'react'
import { Smartphone } from 'lucide-react'

// Visual inspection only. Render the supplied strings as text. An untranslated
// notification or card retains its actual wording in both layout directions.
export default function MobileDraft({ lang='ar', banner, cards=[], labelFor, message }) {
  const [locale,setLocale]=useState(lang)
  const [dark,setDark]=useState(false)
  const [narrow,setNarrow]=useState(false)
  const [large,setLarge]=useState(false)
  const t=(ar,en)=>lang==='en'?en:ar
  const en=locale==='en'
  const visible=cards.filter(row=>row.state ? row.state!=='hidden' : !row.hidden)
  const bannerText=en ? banner?.textEn||banner?.text : banner?.text||banner?.textEn
  const target=visible.find(row=>row.id===banner?.target)
  const title=row=>(en ? row.titleEn||row.title : row.title) || labelFor?.(row.id,locale) || row.id
  const fill=dark?'bg-[#103238] text-white border-[#31565b]':'bg-white text-[#123f46] border-[#d5e6df]'
  const option=(label,active,onClick)=><button type="button" aria-pressed={active} onClick={onClick}
    className={'min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition-colors motion-reduce:transition-none '+(active?'border-nile bg-nile text-white dark:border-mint dark:bg-mint dark:text-night':'border-line text-nile dark:border-night-line dark:text-white')}>{label}</button>
  return <details className="my-2 min-w-0">
    <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-nile dark:text-mint">
      <Smartphone className="mx-1 inline-block" size={16} aria-hidden="true"/>{t('جرّب شكل النص على الموبايل','Check the mobile layout')}
    </summary>
    <div className="mb-3 flex flex-wrap gap-2">
      {option(t('واجهة إنجليزي','English layout'),en,()=>setLocale(en?'ar':'en'))}
      {option(t('داكن','Dark'),dark,()=>setDark(!dark))}
      {option(t('عرض 320','320 wide'),narrow,()=>setNarrow(!narrow))}
      {option(t('خط 150%','150% text'),large,()=>setLarge(!large))}
    </div>
    <p className="mb-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
      {t('محاكاة للمقاس واتجاه الكتابة. أي نص من غير ترجمة بيفضل بلغته الأصلية.','Approximate size and direction. Copy without a translation retains its original language.')}
    </p>
    <div dir={en?'ltr':'rtl'} lang={locale} data-testid="mobile-draft"
      className={'mx-auto w-full rounded-[24px] border-4 border-nile px-3 pb-5 pt-2 text-start leading-relaxed [overflow-wrap:anywhere] '+(dark?'bg-[#0b2529] text-white':'bg-[#f4f7f6] text-[#123f46]')}
      style={{maxWidth:narrow?320:390,fontSize:large?21:14}}>
      <div aria-hidden="true" className="mx-auto mb-3 h-1 w-12 rounded-full bg-current opacity-40"/>
      <strong>{en?'Rafeeq':'رفيق'}</strong>
      {bannerText && <div className="mt-3 whitespace-pre-wrap rounded-xl bg-[#bde5d9] p-3 text-[#123f46]">
        <bdi>{bannerText}</bdi>
        {target&&<p className="mt-1 font-bold"><bdi>{title(target)}</bdi></p>}
      </div>}
      {message && <div className={'mt-3 whitespace-pre-wrap rounded-xl border p-3 '+fill}>
        <strong><bdi>{message.title}</bdi></strong>
        <p className="mt-1"><bdi>{message.body}</bdi></p>
        {message.attribution && <p className="mt-2"><bdi>{message.attribution}</bdi></p>}
      </div>}
      {visible.length>0 && <ol className={'mt-3 grid gap-2 '+(large?'grid-cols-1':'grid-cols-2')}>
        {visible.map(row=><li className={'min-w-0 rounded-xl border p-2 '+fill} key={row.id}>
          <bdi className="font-bold">{title(row)}</bdi>
          {row.state==='maintenance' && <p><bdi>{(en?row.maintenanceEn||row.maintenance:row.maintenance)||(en?'Under maintenance':'القسم تحت الصيانة')}</bdi></p>}
        </li>)}
      </ol>}
    </div>
    {bannerText && banner?.target && !target && <p role="status" className="mt-2 text-sm font-semibold text-amber-900 dark:text-amber-200">{t('القسم اللي البنر بيفتحه مش ظاهر في القائمة. راجع وجهته قبل النشر.','The banner target is hidden or unavailable. Check the destination before publishing.')}</p>}
  </details>
}

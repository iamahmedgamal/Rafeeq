import { useState } from 'react'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../data/boycottBrandReference'

const link = 'inline-flex items-center gap-1 break-words font-bold text-brand underline dark:text-mint'
const ORDER = ['bds-priority', 'bds-grassroots', 'bds-pressure', 'egypt-press-documented', 'egypt-press-reported-list']

// Brand-level reference only. It never labels a product and never says a brand is safe.
export default function BrandReference({ tr }) {
  const [term, setTerm] = useState('')
  const q = term.trim().toLowerCase()
  const rows = BOYCOTT_BRAND_REFERENCE.filter(r => !q || r.brand.toLowerCase().includes(q) || r.company.toLowerCase().includes(q))
  return <details className="rounded-3xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
    <summary className="cursor-pointer text-sm font-extrabold text-nile dark:text-white">{tr('مرجع العلامات: مين ذكرها وفين', 'Brand reference: who names which brand')}</summary>
    <div className="mt-3 space-y-3 text-xs leading-6">
      <p>{tr('ده مرجع على مستوى العلامة، مش حكم على منتج بعينه. كل سطر فيه المصدر وتاريخ مراجعتنا ليه. اللي مصدره صحفي قديم مكتوب إنه قديم.', 'This is a brand-level reference, not a verdict on a specific product. Each line shows its source and the date we checked it. Older press mentions are marked as older.')}</p>
      <p className="font-bold">{tr('لو علامة مش موجودة هنا، معندناش معلومات كفاية لتحديد موقفها. ده مش معناه إنها مش مقاطعة.', 'If a brand is not listed here, we do not have enough information to determine its status. That does not mean it is not boycotted.')}</p>
      <input className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm dark:border-night-line dark:bg-night" type="search" value={term} maxLength={40} onChange={e => setTerm(e.target.value)} aria-label={tr('ابحث عن علامة', 'Search a brand')} placeholder={tr('ابحث عن علامة', 'Search a brand')}/>
      {ORDER.map(tier => {
        const list = rows.filter(r => r.tier === tier)
        if (!list.length) return null
        const meta = BOYCOTT_TIERS[tier]
        return <section key={tier} className="space-y-1.5">
          <h3 className="font-extrabold">{tr(meta.ar, meta.en)}</h3>
          <p className="text-slate-600 dark:text-slate-400">{tr('المصدر', 'Source')}: <a className={link} href={list[0].source} target="_blank" rel="noreferrer">{new URL(list[0].source).hostname}</a> · {tr('راجعناه', 'checked')} <bdi>{list[0].checkedAt}</bdi></p>
          <ul className="flex flex-wrap gap-1.5">{list.map(r => <li key={r.brand + tier} className="rounded-full bg-paper px-2.5 py-1 font-bold dark:bg-night"><bdi>{r.brand}</bdi></li>)}</ul>
        </section>
      })}
      {!rows.length && <p role="status">{tr('معندناش معلومات كفاية عن العلامة دي.', 'We do not have enough information about this brand.')}</p>}
    </div>
  </details>
}

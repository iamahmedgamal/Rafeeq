import { BRAND_LOGOS } from '../data/brandLogos'
import { canonicalBrandKey } from '../data/brandAliases'

export default function BrandMark({ brand }) {
  const logo = BRAND_LOGOS[canonicalBrandKey(brand)]
  return <span style={{ backgroundColor: logo?.background || '#ffffff' }} className="flex h-16 w-20 min-[380px]:w-28 max-w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white p-2" aria-label={logo ? undefined : `اسم ${brand}، لا يتوفر شعار مراجع`}>
    {logo ? <img src={logo.src} alt={`شعار ${brand}`} className="max-h-full max-w-full object-contain" loading="lazy" decoding="async" /> : <span className="min-w-0 max-w-full break-words text-center [overflow-wrap:anywhere] text-xs font-extrabold text-slate-600" dir="auto">{brand}</span>}
  </span>
}

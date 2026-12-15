import { BRAND_LOGOS } from '../data/brandLogos'
import { canonicalBrandKey } from '../data/brandAliases'

export default function BrandMark({ brand, size = 'h-16 w-28' }) {
  const logo = BRAND_LOGOS[canonicalBrandKey(brand)]
  // The plate a brand logo sits on is a surface, not a fixed white: rf-logo-plate keeps it light enough for the
  // artwork while following the mode (white in light, dimmed in dark, dimmer still in AMOLED). The brand's own
  // background still wins where the data supplies one.
  return <span style={logo?.background ? { backgroundColor: logo.background } : undefined} className={`rf-logo-plate flex ${size} max-w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line p-2 dark:border-night-line`} aria-label={logo?.src ? undefined : `اسم ${brand}، لا يتوفر شعار مراجع`}>
    {logo?.src ? <img src={logo.src} alt={`شعار ${brand}`} className="max-h-full max-w-full object-contain" loading="lazy" decoding="async" /> : <span className="break-words text-center text-xs font-extrabold text-slate-600" dir="auto">{brand}</span>}
  </span>
}

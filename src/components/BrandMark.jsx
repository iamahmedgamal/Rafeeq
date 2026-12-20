import { BRAND_LOGOS } from '../data/brandLogos'
import { canonicalBrandKey } from '../data/brandAliases'
import { brandInitials } from '../utils/brandInitials.js'

export default function BrandMark({ brand, size = 'h-16 w-28' }) {
  const logo = BRAND_LOGOS[canonicalBrandKey(brand)]
  // 16 Dec, Muse on the owner's word: a brand whose artwork comes in two colours carries both, and the screen picks
  // one with the mode - an ink mark on the light card, the white mark on the dark one. Those brands sit straight on
  // the card surface, with no plate of their own. A brand with a single file keeps the plate, because its artwork may
  // be dark and a dark mark on a dark card would vanish.
  const paired = Boolean(logo?.srcLight && logo?.srcDark)
  const plate = paired ? '' : 'rf-logo-plate'
  return <span style={!paired && logo?.background ? { backgroundColor: logo.background } : undefined} className={`${plate} flex ${size} max-w-full shrink-0 items-center justify-center overflow-hidden rounded-xl p-2 ${paired ? '' : 'border border-line dark:border-night-line'}`} aria-label={(logo?.src || paired) ? undefined : `اسم ${brand}، لا يتوفر شعار مراجع`}>
    {(logo?.src || paired)
      ? paired
        ? <><img src={logo.srcLight} alt={`شعار ${brand}`} className="max-h-full max-w-full object-contain dark:hidden" loading="lazy" decoding="async"/><img src={logo.srcDark} alt={`شعار ${brand}`} className="hidden max-h-full max-w-full object-contain dark:block" loading="lazy" decoding="async"/></>
        : <img src={logo.src} alt={`شعار ${brand}`} className="max-h-full max-w-full object-contain" loading="lazy" decoding="async"/>
      : <span className="text-center text-base font-extrabold text-slate-600" dir="auto" data-testid="brand-letter-mark">{brandInitials(brand)}</span>}
  </span>
}

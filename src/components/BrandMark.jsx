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
  const hasArtwork = Boolean(logo?.src || paired)
  // Two states, two surfaces, and they are not the same surface. A logo needs a light plate in both modes, because its
  // artwork was drawn for one colour and a dark mark on a dark card disappears. A letter square is part of the card it
  // sits on: light card, light square with a dark letter; dark card, dark square with a white letter. The first version
  // gave the square the light plate too, and in dark mode it read as a washed-out chip (Ahmed, 20 Dec 2026).
  const plate = paired ? '' : hasArtwork ? 'rf-logo-plate' : 'border border-line bg-paper dark:border-white/15 dark:bg-white/10'
  const text = hasArtwork ? '' : 'text-slate-600 dark:text-white'
  return <span style={!paired && logo?.background ? { backgroundColor: logo.background } : undefined} className={`${plate} ${text} flex ${size} max-w-full shrink-0 items-center justify-center overflow-hidden rounded-xl p-0.5`} aria-label={hasArtwork ? undefined : `اسم ${brand}، لا يتوفر شعار مراجع`}>
    {hasArtwork
      ? paired
        ? <><img src={logo.srcLight} alt={`شعار ${brand}`} className="rf-brand-art max-h-full max-w-full object-contain dark:hidden" loading="lazy" decoding="async"/><img src={logo.srcDark} alt={`شعار ${brand}`} className="rf-brand-art hidden max-h-full max-w-full object-contain dark:block" loading="lazy" decoding="async"/></>
        : <img src={logo.src} alt={`شعار ${brand}`} className="rf-brand-art max-h-full max-w-full object-contain" loading="lazy" decoding="async"/>
      : <span className="text-center text-base font-extrabold" dir="auto" data-testid="brand-letter-mark">{brandInitials(brand)}</span>}
  </span>
}

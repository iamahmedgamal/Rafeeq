import { wt } from '../utils/worshipI18n.js'
// Shown when the device cannot report what kind of connection it is on, so nothing downloads by
// itself. It says what is missing and names the button that actually does the work — the card's one
// primary control, whose label it is given — so the sentence can never point at the weaker button
// below it and read as a contradiction of the card's own hierarchy.
export default function MushafLinkNote({ lang = 'ar', label = wt("حمّل وافتح"), show = false }) {
  if (!show) return null
  const en = lang === 'en'
  return <p role="status" className="mt-2 rounded-2xl border border-amber-300/70 bg-amber-50/60 px-3 py-2 text-start text-xs font-semibold leading-5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-100">
    {en ? `The mushaf is not on this phone yet. Tap «${label}» and you can read without a connection.` : wt("المصحف لسه مش متنزّل على الجهاز ده. دوس «{label}» وهتقرأ بعدها من غير نت.", {label: (label)})}
  </p>
}

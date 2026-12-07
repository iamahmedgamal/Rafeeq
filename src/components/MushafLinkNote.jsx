// Shown when the device cannot report what kind of connection it is on, so nothing downloads by
// itself. It says why in plain words and points at the download control, so the worst case is a
// sentence that explains itself instead of a screen that looks broken.
export default function MushafLinkNote({ lang = 'ar', show = false }) {
  if (!show) return null
  const en = lang === 'en'
  return <p role="status" className="mt-2 rounded-2xl border border-amber-300/70 bg-amber-50/60 px-3 py-2 text-xs font-semibold leading-5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-100">
    {en ? 'The mushaf will not download by itself on this phone. Use the download button above.' : 'المصحف مش بينزّل لوحده على الجهاز ده. نزّله من زرار التحميل اللي فوق.'}
    <span className="mt-0.5 block font-normal opacity-80">{en ? 'The phone does not say whether it is on Wi-Fi.' : 'السبب: الجهاز مش بيقول إحنا على واي فاي ولا نت موبايل.'}</span>
  </p>
}

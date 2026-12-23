import { useState } from 'react'
import { getSavedLang } from '../utils/i18nData'
import { Share2, Loader2 } from 'lucide-react'
import { generateInfoCardPng } from '../utils/shareCards'
import { specShareText } from '../utils/shareCardSpecs'
import { shareOrDownloadPngBlob } from '../utils/familyCard'

// `spec` is a card spec object or a function returning one (called on tap, so the card shows current data).
export default function ShareCardButton({
  spec, filename = 'rafeeq-card.png', title = 'بطاقة من تطبيق رفيق', label = 'شارك كارت', className = '', lang = getSavedLang()
}) {
  const en = lang === 'en'
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const run = async () => {
    if (busy) return
    setBusy(true); setErr('')
    try {
      const built = typeof spec === 'function' ? spec() : spec
      const blob = await generateInfoCardPng(built)
      if (!blob) throw new Error('empty')
      // The image and its words travel together, both carrying the download link.
      await shareOrDownloadPngBlob(blob, filename, title, { text: specShareText(built) })
    } catch {
      setErr(en ? 'The card could not be prepared. Try again.' : 'الكارت ما اتجهزش. جرّب تاني.')
    } finally { setBusy(false) }
  }
  return (
    <div className={className}>
      <button type="button" onClick={run} disabled={busy} aria-busy={busy}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:bg-brand/90">
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
        {busy ? (en ? 'Preparing the card…' : 'جاري تجهيز الكارت…') : label}
      </button>
      {err && <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">{err}</p>}
    </div>
  )
}

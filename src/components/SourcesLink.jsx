// One «المصادر» control per screen. A screen never prints a source line beside a price or a row: every citation
// lives on the single sources page inside «حسابي». The control asks the app for that page, so a screen deep in the
// tree does not have to carry a callback through five components to reach it.
import { trEn } from '../utils/i18nContent'

export default function SourcesLink({ label = 'المصادر', lang = 'ar', className = '' }) {
  return (
    <button
      type="button"
      data-testid="open-sources"
      onClick={() => { try { window.dispatchEvent(new Event('rfq:open-sources')) } catch {} }}
      className={'inline-flex min-h-11 items-center font-bold text-brand underline ' + className}
    >
      {trEn(label, lang)}
    </button>
  )
}

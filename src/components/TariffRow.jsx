import { englishUiText } from '../utils/englishUiText.js'
import { feeStateOf, feeSourceHref } from '../utils/feeState'

// One row of a service's published tariff. With no state this is exactly the row the app has always drawn:
// label on one side, amount on the other, one flex line, nothing else. With a state it grows a badge beside the
// amount and the sentence that says where the number came from, because an amount whose provenance is unknown
// reads the same as one that is verified.
export default function TariffRow({ row, showState = true }) {
  const state = feeStateOf(row)
  const href = state ? feeSourceHref(row) : null
  const label = <span className="min-w-0 font-bold text-slate-700 dark:text-slate-200">{row.label}</span>
  const fee = <span className="shrink-0 text-start font-bold text-brand rf-num dark:text-mint">{row.fee}{row.feeTag && <span className="ms-1 rounded-md bg-gold/20 px-1.5 text-amber-700 dark:text-gold">{row.feeTag}</span>}</span>
  if (!state || !showState) return <li className="flex items-start justify-between gap-3 py-2.5 text-xs">{label}{fee}</li>
  return (
    <li className="py-2.5 text-xs">
      <div className="flex items-start justify-between gap-3">
        {label}
        <span className="flex shrink-0 items-center gap-1.5">
          <span data-testid="fee-state-badge" className="rounded-md bg-slate-100 px-1.5 font-normal text-slate-600 dark:bg-night-line dark:text-slate-300">{state.badge}</span>
          {fee}
        </span>
      </div>
      <p data-testid="fee-state-line" className="mt-1 leading-5 text-slate-500 dark:text-slate-400">{state.line}{href && <>{' '}<a data-testid="fee-state-source" href={href} target="_blank" rel="noreferrer" className="font-bold underline">{englishUiText("صفحة المصدر")}</a></>}</p>
    </li>
  )
}

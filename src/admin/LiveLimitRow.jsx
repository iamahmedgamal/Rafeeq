import { liveFieldText, liveReadText } from './liveReadState'
import { adminText } from './adminI18n'
import { inputCls } from './ui'

// One limit row: the value the server holds, and the draft the reader would publish. Both sides carry the read
// state, because an unread limit and a limit nobody ever set are not the same thing and must not look alike.
export default function LiveLimitRow({ label, live, draftValue, min, max, readState, onChange, lang = 'ar' }) {
  const at = ar => adminText(lang, ar)
  const shownLive = at(liveFieldText({ readState, value: live }))
  const shownDraft = draftValue === '' || draftValue === null || draftValue === undefined ? at('فاضي فعلًا') : String(draftValue)
  const changed = readState === 'ready' && shownLive !== shownDraft
  return <tr className="border-t border-line align-top dark:border-night-line">
    <th scope="row" className="p-1 text-start font-bold">{label}</th>
    <td className="p-1"><bdi className="block text-slate-600 dark:text-slate-300">{shownLive}</bdi></td>
    <td className="p-1">
      {readState === 'ready'
        ? <label className="grid gap-1"><span className="sr-only">{label}</span><input className={inputCls + ' tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'} type="number" min={min} max={max} value={draftValue} onChange={e => onChange(Number(e.target.value))} /></label>
        : <bdi className="block text-xs text-slate-500 dark:text-slate-400">{at(liveReadText(readState))}</bdi>}
      {changed && <bdi className="mt-1 block text-xs font-bold text-amber-700 dark:text-amber-200">{`${shownLive} → ${shownDraft}`}</bdi>}
    </td>
  </tr>
}

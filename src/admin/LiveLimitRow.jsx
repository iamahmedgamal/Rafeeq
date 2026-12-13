import { liveFieldText, liveReadText } from './liveReadState'
import { inputCls } from './ui'

// One limit row: the value the server holds, and the draft the reader would publish. Both sides carry the read
// state, because an unread limit and a limit nobody ever set are not the same thing and must not look alike.
export default function LiveLimitRow({ label, live, draftValue, min, max, readState, onChange }) {
  const shownLive = liveFieldText({ readState, value: live })
  const shownDraft = draftValue === '' || draftValue === null || draftValue === undefined ? 'فاضي فعلًا' : String(draftValue)
  const changed = readState === 'ready' && shownLive !== shownDraft
  return <tr className="border-t border-line align-top dark:border-night-line max-[479px]:grid max-[479px]:gap-1 max-[479px]:py-2">
    <th scope="row" className="p-1 text-start font-bold max-[479px]:p-0">{label}</th>
    <td className="p-1 max-[479px]:p-0"><span className="hidden text-xs font-normal text-slate-500 dark:text-slate-400 max-[479px]:me-1 max-[479px]:inline">{"الحيّ:"}</span><bdi className="block text-slate-600 dark:text-slate-300 max-[479px]:inline">{shownLive}</bdi></td>
    <td className="p-1 max-[479px]:p-0">
      {readState === 'ready'
        ? <label className="grid gap-1"><span className="sr-only">{label}</span><input className={inputCls + ' tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'} type="number" min={min} max={max} value={draftValue} onChange={e => onChange(Number(e.target.value))} /></label>
        : <bdi className="block text-xs text-slate-500 dark:text-slate-400">{liveReadText(readState)}</bdi>}
      {changed && <bdi className="mt-1 block text-xs font-bold text-amber-700 dark:text-amber-200">{`${shownLive} → ${shownDraft}`}</bdi>}
    </td>
  </tr>
}

import { inputCls } from './ui'

// One search block for a screen that reads a directory in pages. It says what it searched (the loaded rows, not the
// whole collection) on the same line as the counts, so a match count can never be read as a total.
export default function LoadedDirectorySearch({ label, ariaLabel, value, onChange, loaded, shown, more }) {
  return (
    <div className="space-y-1">
      <label className="grid gap-1 text-sm">{label}
        <input aria-label={ariaLabel} className={inputCls} type="search" value={value} onChange={event => onChange(event.target.value)} />
      </label>
      <p role="status" className="text-xs">محمّل {loaded} سجل · مطابق {shown} · {more ? 'فيه سجلات تانية، حمّل الدفعة التالية للبحث فيها.' : 'تم الوصول لنهاية القراءة دي. التحديث يبدأ من الأول.'}</p>
    </div>
  )
}

import { useId } from 'react'
import { createPortal } from 'react-dom'
import { useModal } from '../../utils/useModal'
import { adminText, adminDir } from '../../admin/adminI18n.js'

export default function ConfirmModal({ open, title, message, confirmText, cancelText, danger = false, confirmDisabled = false, cancelDisabled = false, error = '', onConfirm, onCancel, dir, lang = 'ar' }) {
  const at = ar => adminText(lang, ar)
  title = title ?? at('تأكيد الإجراء'); confirmText = confirmText ?? at('تأكيد'); cancelText = cancelText ?? at('إلغاء'); dir = dir ?? adminDir(lang)
  const titleId = useId()
  const panelRef = useModal(open, onCancel)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm" dir={dir} onClick={onCancel}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="rf-dialog-panel flex max-h-[90dvh] w-full max-w-sm flex-col space-y-4 overflow-hidden rounded-3xl bg-white p-5 text-start shadow-2xl dark:bg-night-2" onClick={e => e.stopPropagation()}>
        <h3 id={titleId} className="text-base font-extrabold text-nile dark:text-white">{title}</h3>
        <p className="min-h-0 flex-1 overflow-y-auto pe-3 text-xs leading-6 text-slate-600 [scrollbar-gutter:stable] dark:text-slate-300">{message}</p>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-xs leading-6 text-rose-900 dark:bg-rose-950/40 dark:text-rose-100">{error}</p>}
        <div className="sticky bottom-0 flex shrink-0 flex-col gap-2 bg-white pt-2 min-[380px]:flex-row dark:bg-night-2">
          <button type="button" onClick={onConfirm} disabled={confirmDisabled} className={'min-w-0 flex-1 whitespace-normal break-words rounded-2xl px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50 ' + (danger ? 'bg-rose-600' : 'bg-brand')}>{confirmText}</button>
          <button type="button" disabled={cancelDisabled} data-modal-initial-focus={danger ? '' : undefined} onClick={onCancel} className="min-w-0 flex-1 whitespace-normal break-words rounded-2xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-50 dark:bg-night dark:text-slate-200">{cancelText}</button>
        </div>
      </div>
    </div>, document.body
  )
}

export default function ConfirmModal({ open, title = 'تأكيد الإجراء', message, confirmText = 'تأكيد', cancelText = 'إلغاء', danger = false, onConfirm, onCancel }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm" dir="rtl" onClick={onCancel}>
      <div className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 text-right shadow-2xl dark:bg-[#103238]" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-extrabold text-[#123F46] dark:text-white">{title}</h3>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{message}</p>
        <div className="flex gap-2">
          <button type="button" onClick={onConfirm} className={'flex-1 rounded-2xl py-2.5 text-xs font-bold text-white ' + (danger ? 'bg-rose-600' : 'bg-[#0F7566]')}>{confirmText}</button>
          <button type="button" onClick={onCancel} className="flex-1 rounded-2xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 dark:bg-[#0B2529] dark:text-slate-200">{cancelText}</button>
        </div>
      </div>
    </div>
  )
}

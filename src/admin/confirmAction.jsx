// One way for the dashboard to ask a person to confirm.
//
// The dashboard used window.confirm in 72 places while 35 files used the styled ConfirmModal. The sentence inside
// window.confirm is translated, but its two buttons are drawn by the browser: on a device whose browser is Arabic and
// a dashboard set to English, the dialog reads an English question between «موافق» and «إلغاء». It is also unstyled
// and it blocks the page, so the screen behind it cannot be captured (25 Dec 2026, Ahmed: that is the clearest thing
// that is not 100% English).
//
// confirmAction() returns a promise that resolves true only when the person pressed the confirm button, and false on
// cancel, Escape or a click outside - the same three ways window.confirm answers no. The host is mounted once by the
// admin shell; when it is not mounted (a screen rendered outside the shell) the call falls back to window.confirm, so
// a confirmation is never silently skipped.
import { useEffect, useState } from 'react'
import ConfirmModal from '../components/ui/ConfirmModal'
import { adminDir } from './adminI18n.js'
import { registerConfirmHost } from './confirmHost'

export { confirmAction } from './confirmHost'

export function ConfirmActionHost({ lang = 'ar' }) {
  const [pending, setPending] = useState(null)
  useEffect(() => registerConfirmHost(options => new Promise(resolve => setPending({ options, resolve }))), [])
  const settle = answer => {
    setPending(current => {
      if (current) current.resolve(answer)
      return null
    })
  }
  const options = pending?.options || {}
  return (
    <ConfirmModal
      open={!!pending}
      lang={lang}
      dir={adminDir(lang)}
      title={options.title}
      message={options.message || ''}
      confirmText={options.confirmText}
      cancelText={options.cancelText}
      danger={options.danger}
      onConfirm={() => settle(true)}
      onCancel={() => settle(false)}
    />
  )
}

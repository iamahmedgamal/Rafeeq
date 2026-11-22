import { useEffect } from 'react'
import { attachAdminDraftProtection } from './draftNavigation'
export function useAdminDraftProtection(dirty, busy) {
  useEffect(() => attachAdminDraftProtection(window, {
    dirty, busy,
    confirm: message => window.confirm(message),
    alert: message => window.alert(message)
  }), [dirty, busy])
}

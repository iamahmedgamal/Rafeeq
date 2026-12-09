import { useEffect } from 'react'
import { attachAdminDraftProtection } from './draftNavigation'
// Pass an unsaved edit and a save that is actually running. Do not pass a loading or fetching flag: a tab that is
// still reading its data is not saving, and the guard would refuse to leave it.
export function useAdminDraftProtection(dirty, saving) {
  useEffect(() => attachAdminDraftProtection(window, {
    dirty, saving,
    confirm: message => window.confirm(message),
    alert: message => window.alert(message)
  }), [dirty, saving])
}

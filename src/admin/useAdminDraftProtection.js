import { useEffect } from 'react'
import { attachAdminDraftProtection } from './draftNavigation'
import { getAdminLang } from './adminI18n'
// Pass an unsaved edit and a save that is actually running. Do not pass a loading or fetching flag: a tab that is
// still reading its data is not saving, and the guard would refuse to leave it.
export function useAdminDraftProtection(dirty, saving) {
  const lang = getAdminLang()
  useEffect(() => attachAdminDraftProtection(window, {
    dirty, saving, lang,
    confirm: message => window.confirm(message),
    alert: message => window.alert(message)
  }), [dirty, saving, lang])
}

// The family hub is gone from the app. Its medication and vaccine reminders were scheduled on the device through
// Capacitor Local Notifications, and a scheduled notification outlives the screen that created it: without this,
// a phone that had a dose reminder keeps ringing for a medicine it can no longer look up. The first launch after
// the update cancels them once, through the same call that used to replace them (syncGroup with an empty list
// cancels the ids it stored last time), and records that it ran so it never runs again.
//
// Nothing else is touched: the local family data stays where it is (the owner's decision, 11 Dec), and no key is
// deleted.
import { syncGroup } from './reminders.js'

const FLAG = 'rfq_family_reminders_retired_v1'

const ls = () => {
  try { return globalThis.localStorage } catch { return null }
}

export async function retireFamilyReminders(store = ls()) {
  try {
    if (!store || store.getItem(FLAG)) return false
  } catch { return false }
  try { await syncGroup('fam', []) } catch { /* nothing scheduled, or the platform refused: nothing to cancel */ }
  try { store.setItem(FLAG, '1') } catch { /* a private-mode store that refuses writes just runs it again */ }
  return true
}

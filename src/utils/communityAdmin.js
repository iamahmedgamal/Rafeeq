// Whether the community screen treats this account as an admin.
//
// The rules already answer this: isOwner() is the root list OR an active ownerGrants row, and a staff record with
// any permission. The screen used to ask only the root list and the staff record, so an owner granted through
// Firestore held owner authority on the server and was an ordinary member in the community UI. One decision, in
// one place, so the screen cannot drift from the rules again.
export function isCommunityAdmin({ email, ownerEmails = [], ownerEmail = '', grantActive = false, staffExists = false } = {}) {
  const value = String(email || '').trim().toLowerCase()
  if (!value) return false
  if (ownerEmail && value === String(ownerEmail).trim().toLowerCase()) return true
  if ((ownerEmails || []).some(item => String(item || '').trim().toLowerCase() === value)) return true
  return grantActive === true || staffExists === true
}

// The 360 header is one sentence, and a dash inside a sentence reads as a value that is nothing rather than as a
// state. Each of these names the state instead: no code stored, or a count nobody read.
export const NO_INVITE_CODE = 'مفيش كود دعوة'
export const INVITES_UNREAD = 'مش مقروء'

export function inviteCodeText(profile) {
  const code = String((profile && profile.referralCode) || '').trim()
  return code || NO_INVITE_CODE
}

// The invite count is computed from the loaded profiles list. When that list was not read the number does not exist,
// and saying so is the only honest option: zero would claim there are no matching invites.
export function matchedInvitesText(profilesLoaded, count) {
  return profilesLoaded ? String(Number.isFinite(count) ? count : 0) : INVITES_UNREAD
}

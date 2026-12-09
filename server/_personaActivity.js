// A write under the official رفيق persona is not the staff member's own activity. The uid stays the member, so the
// audit trail and the comment's author fields still say who actually wrote it; what is skipped is everything that
// counts as personal activity: the profile counter, the badges earned from it, and the point award.
//
// The decision lives here, in one place, and both persona-capable writes (a post and a comment) go through it, so a
// persona write added later inherits the rule instead of each call site remembering to exclude itself.
export function personalActivityWrites(official, { profileWrite, profileFields, ledger }) {
  if (official) return []
  return [profileWrite(profileFields), ledger].filter(Boolean)
}

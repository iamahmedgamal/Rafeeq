// Existing community_mod staff are an explicit audience, not every support-ticket holder.
// Preserve an explicit community restriction. This does not change stored staff grants.
export function canUseCommunityAdmin(session) {
  if (session?.role === 'owner' || session?.role === 'superadmin') return true
  const permissions = session?.perms || {}
  if (permissions.tickets !== true) return false
  if (permissions.community === true) return true
  return session?.role === 'community_mod' && !Object.hasOwn(permissions, 'community')
}

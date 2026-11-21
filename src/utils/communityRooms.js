// Legacy posts without a room stay visible under "all"; nothing is migrated or rewritten.
export function filterPostsByRoom(posts = [], roomFilter = 'all') {
  if (!roomFilter || roomFilter === 'all') return posts
  return posts.filter(post => post?.room === roomFilter)
}

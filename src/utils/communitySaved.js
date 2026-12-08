// Bounded, identity-ordered saved-post browsing. Missing or held posts are not exposed.
export const SAVED_PAGE_SIZE = 25
export function savedBookmarkPage(docs) {
  const selected = docs.slice(0, SAVED_PAGE_SIZE)
  return { checked: selected.length, entries: selected.map(d => ({ id: d.id, postId: d.data().postId })).filter(d => typeof d.postId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(d.postId)), cursor: selected.at(-1) || null, hasMore: docs.length > SAVED_PAGE_SIZE }
}
export function mergeSavedPosts(previous, next) {
  return [...new Map([...previous, ...next].map(p => [p.id, p])).values()]
}
export async function readSavedPostPage(readBookmarks, readActivePosts) {
  const page = savedBookmarkPage(await readBookmarks())
  const ids = [...new Set(page.entries.map(e => e.postId))]
  const posts = []
  for (let at = 0; at < ids.length; at += 10) posts.push(...await readActivePosts(ids.slice(at, at + 10)))
  const byId = new Map(posts.filter(p => p.status === 'active' && !p.deletedByUser).map(p => [p.id, p]))
  return { ...page, posts: ids.map(id => byId.get(id)).filter(Boolean) }
}

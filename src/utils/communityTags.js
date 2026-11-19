import { POST_TAGS } from './communityProfile.js'

// Remote config may arrive after the composer mounts. Keep IDs stable, reject
// malformed entries and never leave the composer pointing at a deleted tag.
export function normalizeCommunityTags(input) {
  const seen = new Set()
  const tags = (Array.isArray(input) ? input : []).flatMap(tag => {
    const id = String(tag?.id || '').trim()
    const label = String(tag?.label || '').trim().slice(0, 40)
    if (!/^[a-z0-9_-]{2,32}$/i.test(id) || !label || seen.has(id)) return []
    seen.add(id)
    return [{ id, label, color: tag.color || 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' }]
  }).slice(0, 30)
  return tags.length ? tags : POST_TAGS
}

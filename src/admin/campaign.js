export const CAMPAIGN_GROUP_LIMIT = 500

export function campaignPushBatches(all, uids) {
  if (all) return [{ all: true, uids: [] }]
  const group = [...new Set(uids)].slice(0, CAMPAIGN_GROUP_LIMIT)
  return Array.from({ length: Math.ceil(group.length / 100) }, (_, index) => ({
    all: false,
    uids: group.slice(index * 100, (index + 1) * 100)
  }))
}

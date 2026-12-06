export const BRAND_ALIASES = {
}
const aliasKey = value => String(value || '').normalize('NFKD').replace(/\+/g, 'plus').replace(/\p{M}/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
export const normalizeBrandAlias = aliasKey
// Build once. Classification runs for whole catalog pages; rescanning and normalizing
// every alias inside every reference comparison blocks the UI thread on entry.
// Built once from the shipped table. An alias more than one brand claims is not evidence for either one:
// resolving it to whichever brand happens to appear first in the table is an inference, so it resolves to
// nothing instead and the product shows no verdict, which is the rule the app already applies to any brand
// it cannot place. The set is built from the shipped table, never from a corpus file.
export function buildAliasIndex(entries) {
  const canonicalByAlias = new Map(), aliasesByCanonical = new Map(), owners = new Map()
  for (const [name, aliases] of Object.entries(entries)) {
    const canonical = aliasKey(name)
    if (!aliasesByCanonical.has(canonical)) aliasesByCanonical.set(canonical, [name, ...aliases])
    for (const value of [name, ...aliases]) {
      const key = aliasKey(value)
      if (!canonicalByAlias.has(key)) canonicalByAlias.set(key, canonical)
      if (!owners.has(key)) owners.set(key, new Set())
      owners.get(key).add(canonical)
    }
  }
  const ambiguous = new Set([...owners].filter(([, claimants]) => claimants.size > 1).map(([key]) => key))
  const resolve = value => {
    const key = aliasKey(value)
    return ambiguous.has(key) ? key : (canonicalByAlias.get(key) || key)
  }
  return { canonicalByAlias, aliasesByCanonical, ambiguous, resolve }
}
const aliasIndex = buildAliasIndex(BRAND_ALIASES)
export const ambiguousAliases = () => [...aliasIndex.ambiguous]
export function canonicalBrandKey(value) {
  return aliasIndex.resolve(value)
}
export function brandAliasesFor(searchText) {
  return [...(aliasIndex.aliasesByCanonical.get(canonicalBrandKey(searchText)) || [])]
}



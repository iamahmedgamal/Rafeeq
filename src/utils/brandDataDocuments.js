// The two big brand documents: the alias list (which names a brand answers to) and the logo map (which picture stands for
// it). They are data, not words, so they travel as a body plus a small version document: the device reads the version,
// compares the hash, and downloads the body only when it changed. The built files stay the floor when there is no document,
// when a read fails, or when a body does not match the version it was published with.
//
// The hash is computed here, from the same canonical form on the server and on the phone, so a body can always be checked
// against the version that claims to describe it.

export const BRAND_ALIAS_MAX_PER_BRAND = 40
export const BRAND_ALIAS_MAX_LENGTH = 80
export const BRAND_LOGO_MAX_LENGTH = 400
export const BRAND_DATA_MAX_ROWS = 4000

const clean = (value, max) => {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  if (!text || text.length > max) return ''
  if (/[<>\u0000-\u001f]/.test(text)) return ''
  return text
}
const brandKey = value => String(value || '').trim()

/** A stable string for a value: keys sorted, so the same data hashes the same on both sides. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']'
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}'
  }
  return JSON.stringify(value === undefined ? null : value)
}

/** FNV-1a over the canonical form, 64 bits as 16 hex characters. Small, synchronous, and the same in Node and the phone. */
export function brandDataHash(value) {
  const text = canonicalJson(value)
  let hash = 0xcbf29ce484222325n
  const prime = 0x100000001b3n
  const mask = 0xffffffffffffffffn
  for (let i = 0; i < text.length; i += 1) {
    hash ^= BigInt(text.charCodeAt(i))
    hash = (hash * prime) & mask
  }
  return hash.toString(16).padStart(16, '0')
}

/** {rows:[{brand, aliases:[]}]} when usable, null when not. Anything doubtful falls to the built files. */
export function normalizeBrandAliasesDocument(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const rows = Array.isArray(value.rows) ? value.rows : null
  if (!rows || !rows.length || rows.length > BRAND_DATA_MAX_ROWS) return null
  const out = [], seen = new Set()
  for (const row of rows) {
    if (!row || typeof row !== 'object') return null
    const brand = brandKey(row.brand)
    if (!brand || brand.length > BRAND_ALIAS_MAX_LENGTH) return null
    if (seen.has(brand)) return null
    seen.add(brand)
    if (!Array.isArray(row.aliases) || !row.aliases.length || row.aliases.length > BRAND_ALIAS_MAX_PER_BRAND) return null
    const aliases = []
    for (const alias of row.aliases) {
      const text = clean(alias, BRAND_ALIAS_MAX_LENGTH)
      if (!text) return null
      if (!aliases.includes(text)) aliases.push(text)
    }
    out.push({ brand, aliases })
  }
  return { rows: out }
}

/** {rows:[{brand, logo}]} when usable, null when not. */
export function normalizeBrandLogosDocument(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const rows = Array.isArray(value.rows) ? value.rows : null
  if (!rows || !rows.length || rows.length > BRAND_DATA_MAX_ROWS) return null
  const out = [], seen = new Set()
  for (const row of rows) {
    if (!row || typeof row !== 'object') return null
    const brand = brandKey(row.brand)
    if (!brand || brand.length > BRAND_ALIAS_MAX_LENGTH) return null
    if (seen.has(brand)) return null
    seen.add(brand)
    const logo = clean(row.logo, BRAND_LOGO_MAX_LENGTH)
    if (!logo) return null
    out.push({ brand, logo })
  }
  return { rows: out }
}

/** {aliases:<hash>, logos:<hash>, version, publishedAt} - the small document the device reads first. */
export function normalizeBrandDataVersion(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const hash = text => typeof text === 'string' && /^[0-9a-f]{16}$/.test(text) ? text : ''
  const aliases = hash(value.aliases), logos = hash(value.logos)
  if (!aliases && !logos) return null
  return { aliases, logos, version: typeof value.version === 'string' ? value.version : '', publishedAt: typeof value.publishedAt === 'string' ? value.publishedAt : '' }
}

/** Which of the two bodies this version still needs, and the hash it must match. */
export function brandDataWanted(versionDocument, kind) {
  const version = normalizeBrandDataVersion(versionDocument)
  if (!version) return null
  const hash = kind === 'brandAliases' ? version.aliases : kind === 'brandLogos' ? version.logos : ''
  return hash ? hash : null
}

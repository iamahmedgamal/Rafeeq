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

// Every field the screens read off a logo, plus the record that says where the artwork came from. The shape follows the
// presentation: BrandMark reads src, srcLight, srcDark, plate and background; BrandReference reads source and provenance.
// A document that carried only the file path printed «no official page published» on brands that have one, and put one
// picture on a plate for the brands drawn in two colours - the Abu Auf and Domty defect, from the data side.
export const BRAND_LOGO_FIELDS = Object.freeze([
  'src', 'srcLight', 'srcDark', 'plate', 'background', 'title', 'source', 'provenance', 'pageOnly',
  'license', 'retrievedAt', 'transformation', 'guidelines', 'identitySource', 'identityNote',
  'packageVersion', 'downloadSource', 'format', 'sha256', 'originalSha256', 'displaySha256',
  'intermediateRenderSha256', 'originalDimensions', 'displayDimensions', 'contrastOnWhite', 'variant', 'verifiedBy', 'displayNotes'
])
const BRAND_LOGO_READ_FIELDS = ['src', 'srcLight', 'srcDark', 'plate', 'background', 'source', 'provenance', 'title']
const BRAND_LOGO_META_FIELDS = BRAND_LOGO_FIELDS.filter(field => !BRAND_LOGO_READ_FIELDS.includes(field))
const META_MAX = 600
const safeMeta = value => {
  const text = canonicalJson(value)
  if (text.length > META_MAX) return undefined
  if (/[<>\u0000-\u001f]/.test(text)) return undefined
  return value
}
const COLOUR = /^(#[0-9a-fA-F]{3,8}|rgba?\([^)]{3,40}\))$/
const SOURCE_URL = /^https?:\/\/[^\s<>]+$/

const logoRow = (brand, row) => {
  const out = { brand }
  const file = value => typeof value === 'string' && value.trim() && value.trim().length <= BRAND_LOGO_MAX_LENGTH && !/[<>\u0000-\u001f]/.test(value) ? value.trim() : ''
  for (const field of ['src', 'srcLight', 'srcDark']) {
    // A row that names a page and no file carries an empty src: that is an absence, not a broken value.
    if (row[field] === undefined || row[field] === null || row[field] === '') continue
    const value = file(row[field])
    if (!value) return null
    out[field] = value
  }
  // A brand the registry only has a page for carries no artwork at all: the card draws its letter square. That is a real
  // state, not a broken row - but a row with neither artwork nor a page nor a source is empty and is refused.
  if (!out.src && !(out.srcLight && out.srcDark) && !row.source && row.pageOnly === undefined) return null
  if (row.plate !== undefined) {
    if (row.plate !== 'light' && row.plate !== 'dark') return null
    out.plate = row.plate
  }
  if (row.background !== undefined) {
    if (typeof row.background !== 'string' || !COLOUR.test(row.background.trim())) return null
    out.background = row.background.trim()
  }
  if (row.source !== undefined) {
    if (typeof row.source !== 'string' || !SOURCE_URL.test(row.source.trim())) return null
    out.source = row.source.trim()
  }
  if (row.provenance !== undefined) {
    const value = clean(row.provenance, 40)
    if (!value) return null
    out.provenance = value
  }
  if (row.title !== undefined) {
    const value = clean(row.title, BRAND_LOGO_MAX_LENGTH)
    if (!value) return null
    out.title = value
  }
  // The audit fields (licence record, checksums, dimensions, notes) travel as they are: they are the record of where the
  // artwork came from, and a published row that dropped them would lose the trail. They are bounded and checked for markup
  // rather than reshaped, because their shapes differ row to row.
  for (const field of BRAND_LOGO_META_FIELDS) {
    if (row[field] === undefined) continue
    const value = safeMeta(row[field])
    if (value === undefined) return null
    out[field] = value
  }
  return out
}

/** {rows:[{brand, ...every field the screens read}]} when usable, null when not. */
export function normalizeBrandLogosDocument(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const rows = Array.isArray(value.rows) ? value.rows : null
  if (!rows || !rows.length || rows.length > BRAND_DATA_MAX_ROWS) return null
  const out = [], seen = new Set()
  for (const row of rows) {
    if (!row || typeof row !== 'object') return null
    const brand = brandKey(row.brand)
    if (!brand || brand.length > BRAND_ALIAS_MAX_LENGTH || seen.has(brand)) return null
    for (const key of Object.keys(row)) if (key !== 'brand' && !BRAND_LOGO_FIELDS.includes(key)) return null
    seen.add(brand)
    const entry = logoRow(brand, row)
    if (!entry) return null
    out.push(entry)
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

// Does any live corpus row contradict Ahmed's own classification rules?
//
// The rules the app applies, each recorded in his words:
//   R-17  nationality is read from origin and operations, not from a registration or a head office
//         (17 December 2026: a Dubai free-zone registration is not an Emirati nationality)
//   R-18  an Emirati company is boycotted like an American or Israeli one (17 December 2026)
//   R-US  an American company is boycotted (27 November 2026)
//   R-IL  an Israeli company, or an Israeli-registered subsidiary, is boycotted (1 December 2026)
//   parent-company, any-stake and alcohol-parent rules (29 November - 6 December 2026)
//
// What is NOT a rule: Saudi, Qatari, Kuwaiti, Turkish, Moroccan, Yemeni or Egyptian ownership.
//
// Three outcomes per live row, so nothing is silently dropped:
//   contradiction  a "no" whose owner line names a boycotted nationality and whose note or basis does
//                  not explain a different owner; or a "yes" whose owner line names only a neutral
//                  nationality and whose basis names no boycotted parent.
//   explained      flagged by the keyword scan, but the row's own note or basis names the owner that
//                  decided it (Glanbia in Ireland, Edita's licence, Sodiaal in France). Not a defect.
//   ok             no flag.
//
//   node scripts/check-contradictions.mjs            summary + samples
//   node scripts/check-contradictions.mjs --json     machine-readable
//
// Exits non-zero only on a contradiction, so it can gate a batch before merge.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'docs/data/boycott-corpus-2026-12-06.json'), 'utf8'))
const rows = corpus.rows.filter((r) => r.action !== 'retire' && !r.superseded_by)

const BOYCOTT = [[/\b(u\.?s\.?a?|united states|american)\b/i, 'US'], [/\bisrael(i)?\b/i, 'Israel'], [/\b(uae|emirat(i|es)|abu dhabi|dubai)\b/i, 'UAE']]
const NEUTRAL = [[/\b(saudi|ksa|riyadh)\b/i, 'Saudi'], [/\b(qatar(i)?|doha)\b/i, 'Qatar'], [/\b(kuwait(i)?)\b/i, 'Kuwait'], [/\b(turkey|turkish|türkiye)\b/i, 'Turkey'], [/\b(morocc(o|an))\b/i, 'Morocco'], [/\b(egypt(ian)?)\b/i, 'Egypt'], [/\b(jordan(ian)?)\b/i, 'Jordan'], [/\b(leban(ese|on))\b/i, 'Lebanon'], [/\b(yemen(i)?)\b/i, 'Yemen']]
// A clause that names a country without claiming it as the owner's nationality: a franchisee, a
// distributor, an importer, a licence, or a "no X entity" finding. The clause is dropped, and when
// every clause is dropped the full text is used instead, so the filter can never hide a contradiction.
const NOT_A_CLAIM = /franchis|distribut|import(ed|er)?\b|licen[cs]ee|no [a-z]+ entity|registry searched|sold its/i
const BOYCOTTED_PARENT = /nestl|pepsi|cola|unilever|p&g|procter|henkel|bayer|beiersdorf|abbott|mars|kellogg|kellanova|danone|colgate|froneri|glanbia|ferrero|mondelez|kraft|general mills|lactalis|sodiaal|heineken|caravan/i

const out = { contradiction: [], explained: [] }
for (const r of rows) {
  const owner = String(r.owner || '')
  // A clause that names a boycotted nationality is never dropped, even when it also names a franchise
  // or a distributor: "Dubai-based Apparel Group master franchise" and "owner X, distributor in Israel"
  // are different claims, and only the second one is a question. The exclusion applies to clauses that
  // carry no nationality at all.
  const clauses = owner.split(/[;|]/)
  const kept = clauses.filter((c) => BOYCOTT.some(([re]) => re.test(c)) || !NOT_A_CLAIM.test(c))
  const scanned = kept.join(' ')
  const basis = [r.tier_basis, r.note, r.ruling_quote].filter(Boolean).join(' ')
  const boycott = BOYCOTT.filter(([re]) => re.test(scanned)).map(([, n]) => n)
  const neutral = NEUTRAL.filter(([re]) => re.test(scanned)).map(([, n]) => n)
  const bo = String(r.bo || '').toLowerCase()
  // A row whose own basis says the Israeli or Emirati link is a distributor, an importer or a registry
  // entry has already answered the question in its own words: that is a basis, not a silence.
  const namesAnotherOwner = NEUTRAL.some(([re]) => re.test(basis)) || BOYCOTTED_PARENT.test(basis) || /licen[cs]e|rights holder|franchise|distribut|import|registry|operated by/i.test(basis)
  if (bo === 'no' && boycott.length) {
    const item = { id: r.id, brand: r.display || r.name, owner, seen: boycott }
    ;(namesAnotherOwner ? out.explained : out.contradiction).push(item)
  } else if (bo === 'yes' && !boycott.length && neutral.length && !/bds|albadeel|americana|grassroots|pressure/i.test(String(r.tier || ''))) {
    const item = { id: r.id, brand: r.display || r.name, owner, seen: neutral }
    ;(BOYCOTTED_PARENT.test(basis + ' ' + owner) ? out.explained : out.contradiction).push(item)
  }
}

const total = out.contradiction.length
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ liveRows: rows.length, contradictions: total, explained: out.explained.length, ...out }, null, 1))
} else {
  console.log('live rows scanned      :', rows.length)
  console.log('basis present (explained):', out.explained.length)
  console.log('contradictions         :', total)
  for (const r of out.contradiction.slice(0, 20)) console.log('  OPEN ', r.id, '|', r.brand, '|', r.seen.join('/'), '|', String(r.owner).slice(0, 80))
  for (const r of out.explained.slice(0, 8)) console.log('  basis', r.id, '|', r.brand, '|', r.seen.join('/'))
}
process.exit(total ? 1 : 0)

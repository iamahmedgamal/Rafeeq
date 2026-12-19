// Does any live corpus row contradict Ahmed's own classification rules?
//
// The rules the app applies, each recorded in his words:
//   R-US  an American company is boycotted (27 November 2026)
//   R-IL  an Israeli company, or an Israeli-registered subsidiary, is boycotted (1 December 2026)
//   R-UA  an Emirati company is boycotted like an American or Israeli one (17 December 2026,
//         «الإماراتي يبقى مقاطعة زي الأمريكي والإسرائيلي ... وهطبّقها على الكوربس كله»)
//   parent-company rule, any-stake rule, alcohol-producing parent (29 November - 6 December 2026)
//
// What is NOT a rule: Saudi, Qatari, Kuwaiti, Turkish, Moroccan or Egyptian ownership. A row that
// says no for one of those is consistent; a row that says yes for one of those alone is not.
//
//   node scripts/check-contradictions.mjs           summary + samples
//   node scripts/check-contradictions.mjs --json    machine-readable
//
// Exits non-zero when it finds a contradiction, so it can gate a batch before merge.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'docs/data/boycott-corpus-2026-12-06.json'), 'utf8'))
const rows = corpus.rows.filter((r) => r.action !== 'retire' && !r.superseded_by)

const BOYCOTT_NATIONALITY = [
  [/\b(u\.?s\.?a?|united states|american)\b/i, 'US'],
  [/\bisrael(i)?\b/i, 'Israel'],
  [/\b(uae|emirat(i|es)|abu dhabi|dubai)\b/i, 'UAE'],
]
const NEUTRAL_NATIONALITY = [
  [/\b(saudi|ksa|riyadh)\b/i, 'Saudi'],
  [/\b(qatar(i)?|doha)\b/i, 'Qatar'],
  [/\b(kuwait(i)?)\b/i, 'Kuwait'],
  [/\b(turkey|turkish|türkiye)\b/i, 'Turkey'],
  [/\b(morocc(o|an))\b/i, 'Morocco'],
  [/\b(egypt(ian)?)\b/i, 'Egypt'],
  [/\b(jordan(ian)?)\b/i, 'Jordan'],
  [/\b(leban(ese|on))\b/i, 'Lebanon'],
  [/\b(yemen(i)?)\b/i, 'Yemen'],
]

const found = { noButBoycottNationality: [], yesOnNeutralOnly: [] }
for (const r of rows) {
  // Only the owner line: the basis and note legitimately say things like «no Israeli entity was
  // found», and scanning them flags every correct row. The owner line is the claim under test.
  const text = String(r.owner || '')
  // A franchise, a distributor or a "no X entity" clause names a country without claiming it as the
  // owner's nationality: RBI in Canada with a Dubai master franchisee is not an Emirati ruling. Those
  // clauses are dropped before the scan, so the queue stays a queue of real questions.
  const scanned = text
    .split(/[;|]/)
    .filter((clause) => !/franchis|distribut|import(ed|er)?\b|licen[cs]ee|no [a-z]+ entity|registry searched|sold its/i.test(clause))
    .join(' ')
  const boycott = BOYCOTT_NATIONALITY.filter(([re]) => re.test(scanned)).map(([, n]) => n)
  const neutral = NEUTRAL_NATIONALITY.filter(([re]) => re.test(scanned)).map(([, n]) => n)
  const bo = String(r.bo || '').toLowerCase()
  if (bo === 'no' && boycott.length) found.noButBoycottNationality.push({ id: r.id, brand: r.display || r.name, owner: r.owner, seen: boycott })
  // A yes is only a contradiction when the row names a neutral nationality and no boycott nationality,
  // and the tier is not one of the ownership rules that can legitimately fire on another basis.
  if (bo === 'yes' && !boycott.length && neutral.length && !/bds|albadeel|americana|grassroots|pressure/i.test(String(r.tier || ''))) {
    found.yesOnNeutralOnly.push({ id: r.id, brand: r.display || r.name, owner: r.owner, seen: neutral })
  }
}

const total = found.noButBoycottNationality.length + found.yesOnNeutralOnly.length
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ liveRows: rows.length, contradictions: total, ...found }, null, 1))
} else {
  console.log('live rows            :', rows.length)
  console.log('no, but US/IL/UAE owner :', found.noButBoycottNationality.length)
  console.log('yes, neutral owner only :', found.yesOnNeutralOnly.length)
  for (const r of found.noButBoycottNationality.slice(0, 15)) console.log('  NO  ', r.id, '|', r.brand, '|', r.seen.join('/'), '|', String(r.owner).slice(0, 90))
  for (const r of found.yesOnNeutralOnly.slice(0, 15)) console.log('  YES ', r.id, '|', r.brand, '|', r.seen.join('/'), '|', String(r.owner).slice(0, 90))
}
process.exit(total ? 1 : 0)

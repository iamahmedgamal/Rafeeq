import fs from 'fs'
const R = '/tmp/main-check'
const c = JSON.parse(fs.readFileSync(R + '/docs/data/boycott-corpus-2026-12-06.json', 'utf8'))
const rows = c.rows.filter((r) => String(r.action || '').toLowerCase() !== 'retire')
const uae = /(emirat|united arab emirates|\bUAE\b|dubai|abu dhabi|sharjah|ajman|الإمارات|الامارات|دبي|أبوظبي|ابوظبي|الشارقة|عجمان)/i
const usIl = /(american|united states|\bUS\b|\bU\.S\.|israel|delaware|new york|SEC CIK|إسرائيل|أمريك)/i
const hits = []
for (const r of rows) {
  const ownerText = String(r.owner || '')
  const basisText = String(r.tier_basis || '')
  const ownerUae = uae.test(ownerText)
  const basisUae = uae.test(basisText)
  if (!ownerUae && !basisUae) continue
  const factorIsNationality = /nationality|جنسية|origin and operations|المنشأ/.test(basisText)
  hits.push({
    id: r.id, name: r.name, bo: r.bo, tier: r.tier,
    ownerUae, basisUae, factorIsNationality,
    alsoUsIl: usIl.test(ownerText) || usIl.test(basisText),
    owner: ownerText.slice(0, 90),
    basis: basisText.slice(0, 170),
  })
}
const no = hits.filter((h) => h.bo === 'no')
const yes = hits.filter((h) => h.bo === 'yes')
console.log('rows naming the UAE at all:', hits.length, '| bo=no:', no.length, '| bo=yes:', yes.length)
const ownerNo = no.filter((h) => h.ownerUae)
console.log('bo=no with the UAE in the owner field (company is Emirati):', ownerNo.length)
console.log('bo=no with the UAE only in the basis (market/distribution):', no.length - ownerNo.length)
console.log('of the owner-Emirati ones, also carrying a US/Israeli marker:', ownerNo.filter((h) => h.alsoUsIl).length)
console.log('--- the owner-Emirati, bo=no rows:')
for (const h of ownerNo) console.log([h.id, h.name.slice(0, 40), h.tier, h.alsoUsIl ? 'also-US/IL' : 'UAE-only', h.owner].join(' | '))
console.log('--- bo=no rows where the UAE appears only in the basis:')
for (const h of no.filter((x) => !x.ownerUae)) console.log([h.id, h.name.slice(0, 40), h.tier, h.basis.slice(0, 100)].join(' | '))
fs.writeFileSync('/tmp/uae-audit.json', JSON.stringify({ counts: { all: hits.length, no: no.length, ownerNo: ownerNo.length }, ownerNo, basisOnly: no.filter((x) => !x.ownerUae) }, null, 1))

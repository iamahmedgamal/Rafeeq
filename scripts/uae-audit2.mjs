import fs from 'fs'
const R = '/tmp/main-check'
const c = JSON.parse(fs.readFileSync(R + '/docs/data/boycott-corpus-2026-12-06.json', 'utf8'))
const rows = c.rows.filter((r) => String(r.action || '').toLowerCase() !== 'retire')
const uaeOwner = /(emirat|united arab emirates|\bUAE\b|dubai|abu dhabi|sharjah|ajman|الإمارات|الامارات|دبي|أبوظبي|ابوظبي|الشارقة|عجمان)/i
const uaeAny = uaeOwner
const decided = rows.filter((r) => r.bo === 'no' && uaeOwner.test(String(r.owner || '')))
const uaeBasisOnly = rows.filter((r) => r.bo === 'no' && !uaeOwner.test(String(r.owner || '')) && uaeAny.test(String(r.tier_basis || '')))
const yesRows = rows.filter((r) => r.bo === 'yes' && uaeAny.test(String(r.owner || '') + ' ' + String(r.tier_basis || '')))
const hunter = rows.find((r) => r.id === 'BX701-012')
console.log('A. bo=no with an Emirati owner :', decided.length)
console.log('B. bo=no where the UAE appears only in the basis :', uaeBasisOnly.length)
console.log('C. bo=yes rows that mention the UAE (already yes) :', yesRows.length)
console.log('hunter row BX701-012 present in A?', decided.some((r) => r.id === 'BX701-012'), '| owner:', hunter ? hunter.owner : 'row missing')
console.log('hunter row matched by the owner test?', hunter ? uaeOwner.test(hunter.owner) : false)
const lines = decided.map((r) => `| ${r.id} | ${r.name.replace(/\|/g, '/')} | ${r.tier} | ${r.owner.replace(/\|/g, '/')} |`)
fs.writeFileSync('/tmp/uae-flip-list.md', `# Rows that become YES when Emirati nationality is boycotted\n\n${decided.length} rows: bo=no today, and the company that owns the brand is Emirati.\n\n| id | brand | tier today | owner |\n|---|---|---|---|\n${lines.join('\n')}\n`)
console.log('list written to /tmp/uae-flip-list.md')
console.log('--- B rows (basis only):')
for (const r of uaeBasisOnly) console.log(' ', r.id, '|', r.name.slice(0, 40), '|', String(r.tier_basis).slice(0, 120))

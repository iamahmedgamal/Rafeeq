import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const r = c.rows.find((x) => x.id === 'BX156-001')
if (!r) throw new Error('BX156-001 not found')
const day = '2026-12-17'
const prior = String(r.tier_basis || '')

r.bo = 'yes'
r.tier = 'owner-ruling'
r.tierSource = 'transcript'
r.tier_basis =
  'YES. factor that decided it: an Emirati ownership stake — any Emirati share in the brand\'s owner is a boycott reason whether or not it controls (R-19), the same any-stake reading the American and Israeli rule has used since 2 December 2026 (R-03). Noon AD Holdings is held by Saudi Arabia\'s Public Investment Fund, whose own portfolio page lists the Noon investment, and by Mohamed Alabbar of the UAE. The Saudi fund is the larger holder; under R-19 that is not a test, and the Emirati stake alone decides the row. The Israeli register was searched for Noon and every candidate read live is a name collision (Noon Aesthetics 514720192, Mem.Shin.Noon 5154195 and similar), so no Noon entity exists there.'
r.note =
  'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out. ' +
  `${day} (BX712): verdict moved NO -> YES on R-19 — any Emirati ownership share is a boycott reason, controlling or not (Muse, 17 December 2026, on Ahmed's own any-stake rule of 2 December 2026). Owner and sources unchanged; the earlier note read the mixed Saudi and Emirati ownership as "the Emirati leg alone does not decide it", which was waiting on a rule that is now settled.`
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('BX156-001 ->', r.bo, r.tier, '| prior basis started:', prior.slice(0, 40))

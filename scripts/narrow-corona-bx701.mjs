import fs from 'fs'
const dir = '/tmp/snap/src/data/'
const files = ['productsOffEgypt.json', 'productsOffEgypt622.json', 'productsOpenFoodFacts.json']
let total = 0
for (const f of files) {
  const d = JSON.parse(fs.readFileSync(dir + f, 'utf8'))
  let n = 0
  for (const p of d) {
    if (String(p.brand || '').trim() === 'Corona') { p.brand = 'Corona Chocolate'; n++ }
  }
  if (n) { fs.writeFileSync(dir + f, JSON.stringify(d)); console.log('corona narrowed', n, 'in', f); total += n }
}
console.log('total', total)

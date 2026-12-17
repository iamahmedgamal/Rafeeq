// Publishes the transport price index as a static file the app can refresh at runtime.
//
// The same JSON also ships in the bundle (src/utils/transportPriceIndex.js imports it as the fallback), so a
// phone with no network keeps the prices it was built with. This file is the copy the app asks for when it
// opens the prices section: publishing a new index here changes what every installed app sees, without an
// APK. No network, no clock — check-generated re-runs it and diffs public/, so a moving value would fail.
import fs from 'node:fs'
import path from 'node:path'

// Paths: the source is read next to this script (check-generated runs generators from a temp cwd), and the
// output is written into that cwd's public/ because that is what the check compares.
const SRC = new URL('../src/data/transportPrices.index.json', import.meta.url)
const OUT = 'public/transport-prices.index.json'

const data = JSON.parse(fs.readFileSync(SRC, 'utf8'))
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(data))
console.log('wrote', OUT, fs.statSync(OUT).size, 'bytes')

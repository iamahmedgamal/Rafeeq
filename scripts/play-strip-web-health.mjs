// Play flavour: drops static health/family pages from the built web bundle before it is copied into
// the Android project. The strings themselves are gated at source (src/utils/uiText.js), so this only
// has to remove files that Vite copies from public/. Usage: node scripts/play-strip-web-health.mjs dist
import fs from 'node:fs'
import path from 'node:path'
const out = process.argv[2] || 'dist'
const pages = ['preview']
let removed = 0
for (const rel of pages) {
  const p = path.join(out, rel)
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true })
    removed++
    console.log(`play-strip-web-health: removed ${rel}/ from ${out}`)
  }
}
if (!removed) console.log(`play-strip-web-health: nothing to remove in ${out}`)

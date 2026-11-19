// Single source of truth for release assertions: public/version.json.
// Release tests compare every other place (package.json, lockfile, updater, service worker) against it,
// so a version bump never needs to edit test files.
import fs from 'node:fs'
export const REL = JSON.parse(fs.readFileSync(new URL('../public/version.json', import.meta.url), 'utf8'))
export const SW_CACHE = `rafeeq-v${REL.version.split('.')[0]}_${REL.build}-app`

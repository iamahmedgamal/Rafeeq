import { readFileSync } from 'node:fs'

const { version, build } = JSON.parse(readFileSync(new URL('../public/version.json', import.meta.url), 'utf8'))
if (!/^\d+\.\d+\.\d+$/.test(version) || !Number.isInteger(build) || build < 1 || build > 2_100_000_000) {
  throw new Error('Invalid Android release version or build in public/version.json')
}
console.log(`Rafeeq v${version} (Build ${build}) — Android Release`)

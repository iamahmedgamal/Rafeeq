// The source map is data, but the app has to bundle it, and the bundler's JSON import attributes are not
// something the lint parser reads. So the module is generated from the JSON, which stays the one place a
// line's source is written; tests/serviceDocsSourceMap.test.mjs fails if the module drifts from it.
import fs from 'node:fs'
const json = fs.readFileSync(new URL('../src/data/serviceSourceMap.json', import.meta.url), 'utf8')
const data = JSON.parse(json)
const body = '// Generated from serviceSourceMap.json by scripts/gen-source-map-module.mjs - do not edit by hand.\nexport default ' + JSON.stringify(data, null, 1) + '\n'
const out = new URL('../src/data/serviceSourceMap.js', import.meta.url)
const prev = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : ''
if (prev !== body) fs.writeFileSync(out, body)
console.log('source map module: ' + (prev === body ? 'unchanged' : 'written'))

// Writes src/shell/sections/tellmetoo/places.js from Controls.jsx, so the dashboard search finds every setting.
// Run: node scripts/tellmetoo-places.mjs > src/shell/sections/tellmetoo/places.js
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

export function places(src) {
const lists = {}
for (const m of src.matchAll(/^const ([A-Z_]+) = \[([\s\S]*?)\n?\]$/gm)) lists[m[1]] = [...m[2].matchAll(/\['([a-zA-Z]+)', '([^']*)'(?:, '([^']*)')?/g)].map(x => [x[1], x[2], x[3] || ''])
const start = src.indexOf("const PAGES = [['features'")
const body = src.slice(start)
const tabs = [...body.matchAll(/at === '([a-z]+)'/g)].map(m => [m[1], m.index])
const tabAt = i => { let t = null; for (const [name, at] of tabs) if (at <= i) t = name; return t }
const out = [], seen = new Set()
const add = (kind, key, label, about, tab) => { if (!tab || seen.has(kind + key + label)) return; seen.add(kind + key + label); out.push([key, label, about, tab]) }
for (const m of body.matchAll(/switches\(([A-Z_]+)\)/g)) for (const [k, l, a] of lists[m[1]] || []) add('s', k, l, a, tabAt(m.index))
for (const m of body.matchAll(/amount\('([a-zA-Z]+)', '([^']*)', '([^']*)'/g)) add('a', m[1], m[2], m[3], tabAt(m.index))
// A panel inside its own component belongs to the tab that shows that component.
for (const m of src.matchAll(/<Panel[^>]*title="([^"]*)"/g)) {
  const name = [...src.slice(0, m.index).matchAll(/^(?:export default )?function (\w+)/gm)].at(-1)?.[1], used = name ? body.search(new RegExp('<' + name + '[\\s/>]')) : -1
  add('p', '', m[1], '', used >= 0 ? tabAt(used) : m.index >= start ? tabAt(m.index - start) : null)
}
const pages = [...src.matchAll(/^const PAGES = (\[.*\])$/gm)][0][1]
return `// Every setting in التحكم, so the search box can find it. Made from Controls.jsx; a test keeps the two in step.
// [key, label, what it does, tab]. A panel title has no key.
export const CONTROL_TABS = ${pages}
export const SETTINGS = [
${out.map(r => '  ' + JSON.stringify(r)).join(',\n')},
]`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.stdout.write(places(fs.readFileSync(new URL('../src/shell/sections/tellmetoo/Controls.jsx', import.meta.url), 'utf8')) + '\n')

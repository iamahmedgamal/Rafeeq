import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
function files(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir,e.name)) : [path.join(dir,e.name)]) }
function ambiguousImports(base) {
  const sourceFiles = files(path.join(base,'src')).filter(f => /\.(?:js|jsx|mjs|ts|tsx)$/.test(f))
  const stems = new Map()
  for (const f of sourceFiles) { const k=f.slice(0,-path.extname(f).length).toLowerCase(); stems.set(k,[...(stems.get(k)||[]),f]) }
  const errors=[]
  for (const f of sourceFiles) for (const m of fs.readFileSync(f,'utf8').matchAll(/(?:from\s*|import\s*\(|import\s*)['"]([^'"]+)['"]/g)) {
    if (!m[1].startsWith('.')) continue
    const target=path.resolve(path.dirname(f),m[1])
    const choices=stems.get(target.toLowerCase())||[]
    if (choices.length>1) errors.push(path.relative(base,f)+': '+m[1])
    if (/\.(?:js|jsx|mjs|ts|tsx)$/.test(m[1])) assert.ok(sourceFiles.includes(target),'Explicit import must name an exact existing source file: '+target)
  }
  return errors
}
test('case-insensitive file systems cannot confuse same-stem JS helpers and JSX components', () => {
  assert.deepEqual(ambiguousImports(root),[])
})
test('Windows collision guard detects extensionless same-stem imports rather than passing vacuously', t => {
  const fixture=fs.mkdtempSync(path.join(root,'tests','.case-import-fixture-'))
  t.after(()=>fs.rmSync(fixture,{recursive:true,force:true}))
  fs.mkdirSync(path.join(fixture,'src'))
  fs.writeFileSync(path.join(fixture,'src','Panel.jsx'),'export default function Panel() {}')
  fs.writeFileSync(path.join(fixture,'src','panel.js'),'export const helper = 1')
  fs.writeFileSync(path.join(fixture,'src','Entry.jsx'),"import Panel from './Panel'\nimport { helper } from './panel'")
  assert.equal(ambiguousImports(fixture).length,2)
  fs.writeFileSync(path.join(fixture,'src','Entry.jsx'),"import Panel from './Panel.jsx'\nimport { helper } from './panel.js'")
  assert.deepEqual(ambiguousImports(fixture),[])
})

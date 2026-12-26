import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// 26 Dec 2026 (main): «build:site لازم يبقى هو هو اللي بيبني على Pages... أي فحص بيشتغل في مكان واحد بس معناه إن
// اللي بيشتغل محليًا بيتطمّن على غير الحقيقة». The site was pushed three times and stayed on an old bundle because
// `npm run build` (what Cloudflare runs) checks the data audit report and `build:site` (what we run locally) checked
// nothing. This test holds the two paths to the same gate.

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const scripts = pkg.scripts

const GATES = ['check:audit', 'check:generated', 'licences:check']

test('both build commands run the same gate before they build', () => {
  assert.ok(scripts.prebuild, 'npm run build has no pre-build gate')
  assert.ok(scripts['prebuild:site'], 'npm run build:site has no pre-build gate, so it checks nothing')
  // Both hooks run the same checks. The site hook leaves out build:check:if-present, which inspects the APP's dist -
  // a different artefact from the site this command builds.
  for (const gate of GATES) {
    assert.ok(scripts.prebuild.includes(gate), 'npm run build does not run ' + gate)
    assert.ok(scripts['prebuild:site'].includes(gate), 'npm run build:site does not run ' + gate + ', so a local build passes what the real one refuses')
  }
})

test('the audit report is regenerated before it is checked, so a data change cannot block its own deploy', () => {
  for (const hook of ['prebuild', 'prebuild:site']) {
    const order = scripts[hook].split('&&').map(part => part.trim())
    const regenerate = order.findIndex(part => part === 'npm run audit:data')
    const check = order.findIndex(part => part === 'npm run check:audit')
    assert.ok(regenerate >= 0, hook + ' does not regenerate the data audit report')
    assert.ok(check >= 0, hook + ' does not check the data audit report')
    assert.ok(regenerate < check, hook + ' checks the report before it regenerates it, so a data change fails its own build')
  }
})

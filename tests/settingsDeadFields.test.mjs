import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const RETIRED = ['adsEnabled', 'tariffsUpdatedAt', 'landingShowPlans', 'proPriceMonthly', 'proPriceYearly']
// A mention inside a comment explains the removal; only code counts as a use.
const codeLines = text => text.split('\n').filter(line => {
  const t = line.trim()
  return !(t.startsWith('//') || t.startsWith('*') || t.startsWith('/*'))
})

test('the dashboard writes no retired settings field: they live only in the retirement list', () => {
  const admin = read('src/Admin.jsx')
  assert.match(admin, /const RETIRED_SETTINGS_FIELDS=\['adsEnabled','tariffsUpdatedAt','landingShowPlans','proPriceMonthly','proPriceYearly'\]/)
  const code = codeLines(admin).join('\n')
  for (const key of RETIRED) assert.equal((code.match(new RegExp(key, 'g')) || []).length, 1, key)
  for (const setter of ['setAdsOn', 'setTariffsUpdatedAt', 'setLandingShowPlans', 'setProPriceMonthly', 'setProPriceYearly']) assert.ok(!code.includes(setter), setter)
  // the save carries them to the transaction so the document is cleaned, not just the form
  assert.match(admin, /retire:Object\.fromEntries\(RETIRED_SETTINGS_FIELDS\.map\(key=>\[key,deleteField\(\)\]\)\)/)
})

test('nothing outside the retirement list reads the retired fields', () => {
  const hits = []
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) { walk(path); continue }
      if (!/\.(jsx?|mjs)$/.test(name)) continue
      if (path.replaceAll('\\', '/').endsWith('src/Admin.jsx')) continue
      const code = codeLines(readFileSync(path, 'utf8')).join('\n')
      for (const key of RETIRED) if (code.includes(key)) hits.push(`${path}: ${key}`)
    }
  }
  walk(nativeFilePath(new URL('../src', import.meta.url)))
  assert.deepEqual(hits, [])
})

test('the website price fields are gone and retired, not merely hidden (Ahmed 2026-12-17)', () => {
  const admin = read('src/Admin.jsx')
  const code = codeLines(admin).join('\n')
  for (const key of ['landingShowPlans', 'proPriceMonthly', 'proPriceYearly'])
    assert.equal((code.match(new RegExp(key, 'g')) || []).length, 1, key)
  assert.ok(!admin.includes('شهري احتياطي') && !admin.includes('سنوي احتياطي'))
  assert.ok(!admin.includes("'الباقات'"), 'no plans toggle in website settings')
  const site = read('src/site/settings.js') + read('src/site/SiteLanding.jsx')
  for (const key of ['proPriceMonthly', 'proPriceYearly', 'landingShowPlans', 'PLAN_PRICES', 'getProPlans'])
    assert.ok(!site.includes(key), key)
})

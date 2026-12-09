// Every key the sync carries has to answer one question: when the owner removes a record from it,
// does the account hear about it?
//
// A list that answers "no" comes back on the next restore, which is exactly how an errand he deleted
// reappeared on his phone: the row was gone from the device, the account still held it, and the sync
// read it back. The basket is fixed; this file makes sure the same defect cannot sit quietly in
// another synced list, by requiring an answer per key and a real call site behind the answer.
//
// A new key in LOCAL_SOURCES fails the first test until someone writes its line in COVERAGE. That is
// the point: adding a list to the account is a decision, and "no delete path" has to be a decision
// someone made, not an oversight.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LOCAL_SOURCES } from '../src/utils/userSync.js'

const root = fileURLToPath(new URL('../src/', import.meta.url))
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

// file → text, for every source file, so the scan below is one pass.
const sources = (() => {
  const out = {}
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (name.endsWith('.js') || name.endsWith('.jsx')) out[path] = readFileSync(path, 'utf8')
    }
  }
  walk(root)
  return out
})()

const relative = (path) => path.slice(path.indexOf('/src/') + 1)

// The answer per key. `deletable: false` is an answer too, with the reason written down.
const COVERAGE = {
  rfq_expenses_v1: { collection: 'expenses', sites: [
    { file: 'src/components/Expenses.jsx', call: "m.tombstoneNow('expenses',gone)" },
    // The budget panel removes a transaction through the store's persister rather than a setter, so
    // the scan below cannot see it. It is declared here so that it cannot quietly lose its tombstone.
    { file: 'src/components/BudgetPanel.jsx', call: "m.tombstoneNow('expenses',[ex])" },
  ] },
  rfq_household_budget_history: { collection: 'expenses', sites: [
    { file: 'src/components/BudgetPanel.jsx', call: "m.tombstoneNow('expenses',dropped,'rfq_household_budget_history')" },
  ] },
  rfq_transit_expense_log: { collection: 'expenses', sites: [
    { file: 'src/components/Transit.jsx', call: "m.tombstoneNow('expenses',dropped,'rfq_transit_expense_log')" },
    { file: 'src/components/Transit.jsx', call: "m.tombstoneNow('expenses',[lg],'rfq_transit_expense_log')" },
  ] },
  rfq_trips: { collection: 'expenses', sites: [
    { file: 'src/App.jsx', call: "m.tombstoneNow('expenses',[row],'rfq_trips')" },
    { file: 'src/App.jsx', call: "m.tombstoneNow('expenses',[t],'rfq_trips')" },
  ] },
  rfq_khatmah_done: { collection: 'khatma', sites: [
    { file: 'src/components/Worship.jsx', call: "m.tombstoneNow('khatma', [{ date: khatmaDay }], 'rfq_khatmah_done')" },
    { file: 'src/components/Worship.jsx', call: "m.tombstoneNow('khatma', dropped, 'rfq_khatmah_done')" },
  ] },
  rfq_fam_members: { collection: 'family', sites: [
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',goneMember?[goneMember]:[],'rfq_fam_members')" },
  ] },
  rfq_fam_growth: { collection: 'family', sites: [
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',dropGrowth,'rfq_fam_growth')" },
  ] },
  rfq_fam_labs: { collection: 'family', sites: [
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',dropLabs,'rfq_fam_labs')" },
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',[l],'rfq_fam_labs')" },
  ] },
  rfq_fam_fevers: { collection: 'family', sites: [
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',dropFevers,'rfq_fam_fevers')" },
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',goneF,'rfq_fam_fevers')" },
  ] },
  rfq_fam_vitals: { collection: 'family', sites: [
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',dropVitals,'rfq_fam_vitals')" },
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('family',goneV,'rfq_fam_vitals')" },
    // The vitals log removes a reading through a setVitals prop, and a prop is not a useState binding
    // in that file, so the scan below is blind to it. Declared here for the same reason.
    { file: 'src/components/VitalsLog.jsx', call: "m.tombstoneNow('family', [r], 'rfq_fam_vitals')" },
  ] },
  rfq_fam_meds: { collection: 'meds', sites: [
    { file: 'src/components/Family.jsx', call: "m.tombstoneNow('meds',dropMeds,'rfq_fam_meds')" },
    { file: 'src/components/Family.jsx', call: "s.tombstoneNow('meds',[m],'rfq_fam_meds')" },
  ] },
  // Settings and single values. The app never removes a record from these: it overwrites the value,
  // and the sync's last-write-wins rule covers that. Nothing here can come back as a stray row.
  rfq_expenses_settings_v1: { collection: 'budgets', deletable: false, why: 'one settings value, overwritten in place' },
  rfq_budget_categories: { collection: 'budgets', deletable: false, why: 'categories are only added; there is no remove control' },
  rfq_monthly_budget_limit: { collection: 'budgets', deletable: false, why: 'one number, overwritten in place' },
  rfq_net_bill: { collection: 'budgets', deletable: false, why: 'one number, overwritten in place' },
  rfq_mob_bill: { collection: 'budgets', deletable: false, why: 'one number, overwritten in place' },
  rfq_khatmah_days: { collection: 'khatma', deletable: false, why: 'the plan length is one number, chosen from a list' },
  rfq_fam_self_role: { collection: 'family', deletable: false, why: 'one label, overwritten in place' },
  rfq_med_grace_end: { collection: 'meds', deletable: false, why: 'one timestamp, overwritten in place' },
  rfq_adhan_sound_v1: { collection: 'budgets', deletable: false, why: 'one sound choice, overwritten in place' },
  rfq_trip_logs: { collection: 'expenses', deletable: false, why: 'legacy read-only fallback: nothing writes this key any more' },
}

test('every synced key declares what happens when a record is deleted from it', () => {
  for (const source of LOCAL_SOURCES) {
    const declared = COVERAGE[source.key]
    assert.ok(declared, `${source.key} is on the account and nothing here says how a delete from it travels`)
    assert.equal(declared.collection, source.collection, `${source.key} is declared against the wrong collection`)
    if (declared.deletable === false) {
      assert.ok(String(declared.why || '').length > 10, `${source.key} is declared undeletable without a reason`)
    } else {
      assert.ok(Array.isArray(declared.sites) && declared.sites.length > 0, `${source.key} is deletable but names no tombstone call site`)
    }
  }
  const known = new Set(LOCAL_SOURCES.map((source) => source.key))
  for (const key of Object.keys(COVERAGE)) {
    assert.ok(known.has(key), `${key} is declared here but is not in LOCAL_SOURCES any more`)
  }
})

test('every delete path it declares is still in the code, with the right collection', () => {
  for (const [key, declared] of Object.entries(COVERAGE)) {
    for (const site of declared.sites || []) {
      const text = sources[join(root, site.file.replace(/^src\//, ''))]
      assert.ok(text, `${key}: ${site.file} is not a source file`)
      assert.ok(text.includes(site.call), `${key}: the tombstone for ${site.file} is gone: ${site.call}`)
      assert.ok(site.call.includes(`'${declared.collection}'`), `${key}: ${site.call} does not tombstone into ${declared.collection}`)
    }
  }
})

test('no removal from a synced list happens without a tombstone', () => {
  const removal = /\.filter\(|\.splice\(|\bdelete\s/
  const offenders = []
  for (const [path, text] of Object.entries(sources)) {
    const lines = text.split('\n')
    // Which state variable holds which synced key, learned from the useState that reads the key. A
    // screen removes records through the setter, and the setter's line usually never says the key.
    const bound = []
    for (const match of text.matchAll(/\[(\w+)\s*,\s*(set\w+)\]\s*=\s*useState\(\s*\(\)\s*=>[^\n]{0,240}?['"](rfq_[A-Za-z0-9_]+)['"]/g)) {
      bound.push({ state: match[1], setter: match[2], key: match[3] })
    }
    lines.forEach((line, index) => {
      // The tombstone may be written on the following lines of the same handler, which is how the
      // longer ones are written, so the statement is the unit rather than the line.
      const statement = lines.slice(index, index + 6).join('\n')
      if (statement.includes('tombstoneNow')) return
      for (const source of LOCAL_SOURCES) {
        if (line.includes(source.key) && removal.test(line)) {
          offenders.push(`${relative(path)} removes records from ${source.key}: ${line.trim().slice(0, 130)}`)
        }
      }
      for (const binding of bound) {
        const setterRemoves = new RegExp(`${binding.setter}\\([^;]*\\.(filter|splice)\\(`).test(line)
        const capTrims = new RegExp(`\\b${binding.state}\\.slice\\((0,|-)\\d`).test(line)
        if (setterRemoves || capTrims) {
          offenders.push(`${relative(path)} removes or caps ${binding.key}: ${line.trim().slice(0, 130)}`)
        }
      }
    })
  }
  assert.deepEqual(offenders, [], `removals that never reach the account:\n  ${offenders.join('\n  ')}`)
})

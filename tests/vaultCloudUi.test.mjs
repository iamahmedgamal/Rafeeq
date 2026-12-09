// The switch that puts the vault in the cloud. This is the one place where a tap decides that a
// person's documents leave the phone, so the screen is held to what the plan promised: off until the
// person turns it on, a warning that names the real cost before it turns on, a way back onto a new
// phone, and nothing silent.
//
// The repo has no DOM test runner, so these are assertions about the screen's own source, the same way
// the vault's other UI promises are checked.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cloudEnabled } from '../src/utils/vaultCloud.js'

const source = readFileSync('src/components/Vault.jsx', 'utf8')
const handler = name => {
  const start = source.indexOf(`const ${name}=`)
  assert.ok(start > -1, `${name} exists`)
  // To the next handler, not a fixed window: a handler that grows past an arbitrary length would
  // otherwise stop being checked without anyone noticing.
  const rest = source.slice(start + 1)
  const end = rest.indexOf('\n  const ')
  return end > -1 ? rest.slice(0, end) : rest
}

test('the cloud copy is off until it is turned on, and the screen starts from that answer', () => {
  globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
  assert.equal(cloudEnabled('uid-a'), false, 'the module answers off when nothing was chosen')
  assert.match(source, /useState\(\(\)=>cloudEnabled\(scope\)\)/, 'the switch starts from the stored choice')
})

test('turning it on warns what it costs, in words that name the PIN and the loss', () => {
  const enable = handler('enableCloudCopy')
  assert.match(enable, /window\.confirm/, 'a confirmation comes first')
  assert.match(enable, /الرقم السري بتاعك بس/, 'it says the PIN is the only key')
  assert.match(enable, /بتضيع للأبد ومحدش يقدر يرجعها/, 'and that losing it loses the copy for good')
  assert.ok(enable.indexOf('window.confirm') < enable.indexOf('setCloudEnabled(scope,true)'),
    'the switch is set only after the person agrees')
})

test('turning it on uploads what is already in the vault, and the lock, so a new phone can open it', () => {
  const enable = handler('enableCloudCopy')
  // The loop counts a refused upload instead of ignoring it, so the shape is asserted by what it does:
  // every row already in the vault goes up, and the lock follows the rows.
  assert.ok(/for\(const row of await dbGetAll\(\)\)/.test(enable) && enable.includes('pushVaultDoc'), 'every row already in the vault goes up')
  assert.ok(enable.indexOf('dbGetAll()') < enable.indexOf('pushVaultLock('), 'the rows first, the lock after')
  assert.ok(enable.includes("reason==='conflict'"), 'and a refused row is counted, not swallowed')
  assert.match(enable, /pushVaultLock\(\{uid:cloudUidFor\(scope\),meta:m,scope\}\)/)
})

test('turning it off stops the uploads and says the copy already there stays', () => {
  const disable = handler('disableCloudCopy')
  assert.match(disable, /setCloudEnabled\(scope,false\)/)
  assert.match(disable, /هتفضل لحد ما تتمسح/, 'the copy in the cloud is not silently deleted')
})

test('a new phone can pull the lock back, and only when it has no vault of its own', () => {
  const restore = handler('restoreLockFromCloud')
  assert.match(restore, /pullCloudLock\(\{uid:cloudUidFor\(scope\),scope\}\)/)
  assert.match(restore, /if\(meta\|\|rows\.length\)/, 'a phone that already has a vault is refused')
  assert.match(restore, /localStorage\.setItem\(VK\.meta/, 'the pulled lock is installed so the PIN can derive the key')
  assert.match(source, /\{!meta&&!!cloudUidFor\(scope\)&&<button[^>]*onClick=\{restoreLockFromCloud\}/,
    'the button appears on the lock screen only when there is no local lock')
  assert.match(source, /استعيد القفل من السحابة/, 'and it says what it does')
})

test('a document changed on another device is shown, never overwritten in silence', () => {
  assert.match(source, /setCloudConflicts\(r\.conflicts\)/, 'the merge count reaches the screen')
  assert.match(source, /محتفظ بنسخته، ومفيش حاجة اتكتب عليها/, 'and says this phone kept its copy')
})

test('the switch sits with the backup controls, not in the everyday row', () => {
  assert.ok(source.indexOf('نسخة احتياطية') < source.indexOf('فعّل النسخة السحابية'),
    'the cloud switch comes after the folded backup row')
  assert.ok(source.indexOf('استيراد نسخة') < source.indexOf('فعّل النسخة السحابية'),
    'and beside import, not above it')
})

test('nothing turns the cloud copy on except the two screens a person presses', () => {
  const turns = source.split('setCloudEnabled(scope,true)').length - 1
  assert.equal(turns, 2, 'enable and restore are the only two places')
  const module = readFileSync('src/utils/vaultCloud.js', 'utf8')
  const ownBody = module.split('export function setCloudEnabled')[1].split('export function')[0]
  assert.equal(/setCloudEnabled\(/.test(ownBody), false, 'the module never turns itself on')
  globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
  assert.equal(cloudEnabled('uid-b'), false)
})

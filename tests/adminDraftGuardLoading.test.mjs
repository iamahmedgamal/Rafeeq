// A tab that is still reading its data is not saving anything. The guard used to be armed with `busy || loading`, so
// clicking a second tab inside the first second of a load raised «في عملية حفظ شغالة» over a save that never existed,
// and refused the navigation. Loading stays out of this boundary; a real save and a real unsaved edit stay in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ADMIN_DRAFT_NAVIGATION, attachAdminDraftProtection } from '../src/admin/draftNavigation.js'

const fire = target => {
  const event = new Event(ADMIN_DRAFT_NAVIGATION, { cancelable: true })
  target.dispatchEvent(event)
  return event
}

test('a navigation while the tab is only loading neither blocks nor alerts', () => {
  const target = new EventTarget()
  const calls = { confirm: 0, alert: 0 }
  const detach = attachAdminDraftProtection(target, {
    dirty: false, saving: false,
    confirm: () => { calls.confirm++; return true },
    alert: () => { calls.alert++ }
  })
  assert.equal(fire(target).defaultPrevented, false, 'a load refused the navigation')
  assert.deepEqual(calls, { confirm: 0, alert: 0 }, 'a load asked or alerted')
  detach()
})

test('unsaved edits still block the navigation', () => {
  const target = new EventTarget()
  let asked = 0
  attachAdminDraftProtection(target, {
    dirty: true, saving: false,
    confirm: () => { asked++; return false },
    alert: () => { throw new Error('an unsaved edit must not use the save alert') }
  })
  assert.equal(fire(target).defaultPrevented, true, 'an unsaved edit was dropped without asking')
  assert.equal(asked, 1)
})

test('a real save in flight still blocks with its own sentence', () => {
  const target = new EventTarget()
  let told = ''
  attachAdminDraftProtection(target, {
    dirty: false, saving: true,
    confirm: () => { throw new Error('a running save must not ask about a draft') },
    alert: message => { told = message }
  })
  assert.equal(fire(target).defaultPrevented, true)
  assert.match(told, /حفظ شغالة/)
})

// The rule has to hold for screens added later too, so no screen may hand the guard a loading or fetching flag.
test('no admin screen arms the draft guard with a loading flag', () => {
  const files = []
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (/\.jsx?$/.test(name)) files.push(path)
    }
  }
  walk('src')
  const offenders = []
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/useAdminDraftProtection\(([^)]*)\)/g)) {
      const args = match[1].split(',').slice(1).join(',')
      if (/loading|state\s*===\s*'loading'|Loading/.test(args)) offenders.push(`${file}: ${match[0]}`)
    }
  }
  assert.deepEqual(offenders, [], 'a screen arms the leave guard while it is only loading')
  const hook = readFileSync('src/admin/useAdminDraftProtection.js', 'utf8')
  assert.match(hook, /useAdminDraftProtection\(dirty, saving\)/, 'the hook names the second condition as a save')
  assert.match(hook, /dirty, saving,/, 'and passes it to the boundary under that name')
})

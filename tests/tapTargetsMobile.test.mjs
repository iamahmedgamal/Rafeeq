// 20 Dec 2026: a 21px <summary> on a desktop is a 21px target, and 48dp is a touch rule, not a layout choice.
// The disclosures keep their exact height and their sm:min-h-0 reset; the target is extended by a transparent
// before: layer (-inset-y-3.5), so the row height and the 4/8/12/16/24 spacing are untouched.
// Touch targets are a phone problem. The panel's own convention is 44px on a phone and the denser desktop size from
// `sm` up (see Button and Segmented in src/admin/ui.jsx), so every control that had no mobile minimum gets one and the
// desktop layout stays exactly as it was. The sidebar is deliberately out of scope: it changes the shape of the whole
// page, and that decision is still open.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

// The table header is not in this patch on purpose: below `md` the table renders as cards (DataTable's cardRender),
// so the sort buttons never appear at a phone width, and above `md` the pointer is a mouse. A min-h there would be a
// class that never takes effect, which is worse than no class.
test('the table sort header is left alone, and the reason is recorded', () => {
  const ui = read('src/admin/ui.jsx')
  assert.match(ui, /className="inline-flex items-center gap-1 hover:text-nile dark:hover:text-white"/)
  assert.ok(!/min-h-11 items-center gap-1 hover:text-nile/.test(ui))
})

test('the users disclosures and links get a phone target', () => {
  const users = read('src/admin/AdminUsers.jsx')
  assert.equal((users.match(/<summary className="relative inline-flex min-h-11 cursor-pointer items-center font-bold before:absolute before:-inset-y-3\.5 before:inset-x-0 before:content-\[''\] sm:min-h-0">/g) || []).length, 3)
  // 2026-12-09: «المزيد» was demoted from a bordered button to a quiet text link by decision; the phone target it
  // must keep is the 44px one, and the desktop size stays as it was.
  // 18 Dec: Muse's v3 made «المزيد» a bordered control again; the guarantee this test owns is the 44px phone target.
  const more = users.split('\n').find(l => l.includes("at('المزيد')"))
  assert.ok(more, 'the «المزيد» control is still drawn')
  assert.match(more, /min-h-11/, 'it keeps its 44px phone target')
})

test('the invitations text buttons get a phone target', () => {
  const growth = read('src/admin/AdminGrowth.jsx')
  assert.equal((growth.match(/inline-flex min-h-11 items-center font-semibold text-brand hover:underline sm:min-h-0/g) || []).length, 2)
  assert.match(growth, /inline-flex min-h-11 items-center hover:underline sm:min-h-0/)
})

test('the community disclosures and colour inputs get a phone target', () => {
  const community = read('src/AdminCommunity.jsx')
  assert.equal((community.match(/<summary className="relative inline-flex min-h-11 cursor-pointer items-center font-bold before:absolute before:-inset-y-3\.5 before:inset-x-0 before:content-\[''\] sm:min-h-0">/g) || []).length, 2)
  assert.equal((community.match(/className="h-11 w-full rounded-xl sm:h-9"/g) || []).length, 2)
})

test('the health scan button and the services disclosure get a phone target', () => {
  const health = read('src/AdminHealth.jsx')
  assert.match(health, /min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:min-h-9/)
  assert.match(health, /className="flex min-h-11 w-full items-center justify-between font-bold text-right sm:min-h-0"/)
})

// Nothing added here may raise the desktop height: each of the touched elements carries its own sm: reset, and the
// shared table header is the one that must not leave a 44px band above every table on a desktop.
test('no touched control is left without a desktop reset', () => {
  const touched = [
    ['src/admin/AdminUsers.jsx', /<summary className="relative inline-flex min-h-11 cursor-pointer items-center font-bold before:absolute before:-inset-y-3\.5 before:inset-x-0 before:content-\[''\] sm:min-h-0">/],
    ['src/admin/AdminGrowth.jsx', /inline-flex min-h-11 items-center font-semibold text-brand hover:underline sm:min-h-0/],
    ['src/AdminCommunity.jsx', /<summary className="relative inline-flex min-h-11 cursor-pointer items-center font-bold before:absolute before:-inset-y-3\.5 before:inset-x-0 before:content-\[''\] sm:min-h-0">/],
    ['src/AdminHealth.jsx', /className="flex min-h-11 w-full items-center justify-between font-bold text-right sm:min-h-0"/]
  ]
  for (const [path, pattern] of touched) {
    const source = read(path)
    assert.match(source, pattern, `${path}: the touched control lost its desktop reset`)
  }
  // 18 Dec 2026 (Muse, 400536ea): the sidebar is inside the 44px sweep now, so the old
  // "no min-h-11 anywhere in the nav" assertion measured a decision that had changed, not a
  // regression. The rule that survives is the one this test exists for: a touched control keeps its
  // desktop reset. The sign-out control is the nav's touched control and it must still carry one.
  const nav = read('src/admin/AdminNavigation.jsx')
  const signOut = nav.split('\n').find(l => l.includes('onClick={onSignOut}'))
  assert.ok(signOut, 'the nav still has its sign-out control')
  assert.match(signOut, /min-h-11/, 'the sign-out control is in the touch sweep')
  assert.match(signOut, /sm:min-h-9/, 'the sign-out control keeps its desktop reset')
})

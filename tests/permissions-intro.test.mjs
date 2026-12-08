// Three ways out of the first-run permissions sheet, and only one of them is a decision about
// notifications. «يلا نبدأ» sends the user on to the system prompt, so nothing is silenced.
// «تخطي دلوقتي، افتح التطبيق» is a decision, so the push prompt is silenced. Hardware back is a reflex: it closes
// the sheet and leaves the prompt pending, neither shown nor silenced. The bug this covers is back
// being read as a skip, which silently cost the user a prompt they never declined.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(p, 'utf8')

// The real closePermsIntro, lifted out of src/App.jsx and run against stub state, so this fails
// when the shipped condition changes rather than when a copy of it does.
function closePermsIntro() {
  const line = read('src/App.jsx').split('\n').find(l => l.includes('const closePermsIntro='))
  assert.ok(line, 'closePermsIntro is not in src/App.jsx any more')
  const m = line.match(/const closePermsIntro\s*=\s*(?:\(\s*([A-Za-z_$][\w$]*)\s*\)|([A-Za-z_$][\w$]*))\s*=>\s*(\{.*\})\s*$/)
  assert.ok(m, `could not read closePermsIntro out of: ${line.trim()}`)
  const param = m[1] || m[2]
  const body = m[3]
  return reason => {
    const written = {}
    const localStorage = { setItem: (k, v) => { written[k] = v }, getItem: k => written[k] ?? null }
    const ls = { set: (k, v) => { written[k] = v }, get: k => written[k] ?? null }
    let promptUp = true // the banner is up when the sheet is dismissed
    let introOpen = true
    const close = new Function(param, 'localStorage', 'ls', 'setPushPrompt', 'setPermsIntro', body)
    close(reason, localStorage, ls, v => { promptUp = v }, v => { introOpen = v })
    return { written, promptUp, introOpen }
  }
}

test('«يلا نبدأ» closes the sheet and does not silence the push prompt', () => {
  const r = closePermsIntro()('start')
  assert.equal(r.introOpen, false)
  assert.equal(r.promptUp, true, 'start must not hide the push prompt')
  assert.equal(r.written.push_prompt_shown, undefined, 'start must not mark the prompt as shown')
})

test('«تخطي دلوقتي، افتح التطبيق» closes the sheet and silences the push prompt', () => {
  const r = closePermsIntro()('skip')
  assert.equal(r.introOpen, false)
  assert.equal(r.promptUp, false, 'skip must hide the push prompt')
  assert.equal(r.written.push_prompt_shown, '1', 'skip must mark the prompt as shown')
})

test('hardware back closes the sheet and leaves the prompt pending', () => {
  const r = closePermsIntro()('back')
  assert.equal(r.introOpen, false, 'back must still close the sheet')
  assert.equal(r.promptUp, true, 'back must not hide the push prompt')
  assert.equal(r.written.push_prompt_shown, undefined, 'back must not mark the prompt as shown')
  assert.equal(r.written.push_prompt_snooze, undefined, 'back must not snooze the prompt')
  assert.equal(r.written.push_prompt_dismissed, undefined, 'back must not dismiss the prompt')
})

test('a close with no reason is not a decision either', () => {
  const r = closePermsIntro()(undefined)
  assert.equal(r.introOpen, false)
  assert.equal(r.promptUp, true)
  assert.equal(r.written.push_prompt_shown, undefined)
})

test('every exit passes its own reason', () => {
  const backLine = read('src/App.jsx').split('\n').find(l => l.includes('if(m.permsIntro') && l.includes('closePermsIntro('))
  assert.ok(backLine, 'the Android back handler no longer closes the permissions sheet')
  assert.ok(backLine.includes("closePermsIntro('back')"), `the Android back handler must close the sheet as back, got: ${backLine.trim()}`)
  const lines = read('src/components/FirstRunPermissions.jsx').split('\n')
  const skip = lines.find(l => l.includes('تخطي دلوقتي'))
  const start = lines.find(l => l.includes('يلا نبدأ'))
  assert.ok(skip && skip.includes("onClose('skip')"), '«تخطي دلوقتي، افتح التطبيق» must close as skip')
  assert.ok(start && start.includes("onClose('start')"), '«يلا نبدأ» must close as start')
})

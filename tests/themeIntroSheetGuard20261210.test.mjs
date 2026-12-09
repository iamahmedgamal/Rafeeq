import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// 10 Dec (main, from the video review): the section guide was the one sheet in the app shell without the
// theme-intro guard its siblings carry. A pending «مظهر التطبيق» sheet plus a first-visit section guide put two
// dialogs on screen at once - reproduced with a persisted section tab and an unfinished theme intro, where the
// guide's steps showed above the theme sheet. The guard keeps one sheet on screen; the guide is not lost, because
// it reads its first-visit state when it mounts again after the theme sheet closes.
test('the section guide waits for the theme intro sheet like its siblings', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const line = app.split('\n').find(l => l.includes('<SectionTutorial tab={tab}'))
  assert.ok(line, 'the guide is still rendered from the app shell')
  assert.match(line, /&&!themeIntro&&<SectionTutorial tab=\{tab\}/, 'the guide carries the same !themeIntro guard as the sheets beside it')
})

test('every other auto-opening sheet in the shell keeps its own guard', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  for (const marker of ['permsIntro&&tab===\'home\'', 'popup&&!themeIntro', 'pushPrompt&&pushAllowed&&!themeIntro']) {
    assert.ok(app.includes(marker), `guard missing: ${marker}`)
  }
})
